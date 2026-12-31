import math
import asyncio
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from web3 import Web3

from app.consensus import consensus_plan, recover, validate_approvals, validator_weights
from app.chain import write_event
from app.domain import DOMAINS
from app.routes.alerts import create_alert
from app.schemas import AlertInput, SensorEvent, ValidatorApproval
from app.storage import (
    append_pending_approval,
    create_pending_event,
    get_event_page,
    get_pending_event_record,
    list_pending_events,
    next_actor_nonce,
    save_event,
    set_event_chain_status,
    set_pending_event_status,
)

router = APIRouter(prefix="/api")
FRESHNESS_WINDOW_SECONDS = 300
MAX_FUTURE_CLOCK_SKEW_SECONDS = 30
GENERAL_SENSOR_VALUE_LIMIT = 1_000_000_000
SENSOR_FIELD_LIMITS = {
    "vehicles_per_hour": 20_000,
    "pollution_index": 500,
    "production_kwh": 10_000_000,
    "consumption_kwh": 10_000_000,
    "usual_consumption_kwh": 10_000_000,
    "voltage": 500,
    "peer_consumptions_kwh": 100_000_000,
}
DOMAIN_QUALITY_FIELDS = {
    "mobilite": {"vehicles_per_hour", "average_speed_kmh", "congestion_level"},
    "energie": {"production_kwh", "consumption_kwh", "battery_percent"},
    "environnement": {"pollution_index", "pm25_ugm3", "temperature_c"},
    "securite": {"severity", "report_type", "incident_count"},
}


def approval_threshold(policy: str, signer_count: int) -> int:
    if policy == "BFT critical quorum 2f+1":
        return 2 * ((signer_count - 1) // 3) + 1
    if policy == "BFT sensitive quorum f+1":
        return ((signer_count - 1) // 3) + 1
    return signer_count if policy != "PoA certified operator" else 0


def validate_sensor_payload(payload: dict) -> None:
    for field_name, value in payload.items():
        if isinstance(value, bool) or not isinstance(value, (int, float)):
            continue
        if not math.isfinite(value) or abs(value) > GENERAL_SENSOR_VALUE_LIMIT:
            raise HTTPException(
                status_code=422,
                detail=f"Valeur aberrante detectee dans {field_name}.",
            )

    for field_name, limit in SENSOR_FIELD_LIMITS.items():
        value = payload.get(field_name)
        if isinstance(value, bool):
            raise HTTPException(
                status_code=422,
                detail=f"Valeur de capteur non numérique pour {field_name}.",
            )
        if isinstance(value, (int, float)) and (value < 0 or value > limit):
            raise HTTPException(
                status_code=422,
                detail=f"Valeur de capteur hors plage pour {field_name}.",
            )


def validate_freshness(observed_at: datetime) -> float:
    if observed_at.tzinfo is None:
        observed_at = observed_at.replace(tzinfo=timezone.utc)

    age_seconds = (
        datetime.now(timezone.utc) - observed_at.astimezone(timezone.utc)
    ).total_seconds()

    if age_seconds > FRESHNESS_WINDOW_SECONDS:
        raise HTTPException(
            status_code=422,
            detail="Donnee trop ancienne : fenetre de fraicheur depassee (300 s).",
        )
    if age_seconds < -MAX_FUTURE_CLOCK_SKEW_SECONDS:
        raise HTTPException(status_code=422, detail="Horodatage futur non accepte.")

    return max(age_seconds, 0)


def data_quality_score(domain: str, payload: dict, freshness_seconds: float) -> float:
    freshness = 40 if freshness_seconds <= 60 else 25 if freshness_seconds <= 180 else 10
    coverage = 30 if DOMAIN_QUALITY_FIELDS[domain].intersection(payload) else 0
    completeness = 15 if 1 <= len(payload) <= 10 else 5 if payload else 0
    return float(freshness + coverage + completeness + 15)


def citizen_reward(actor_type: str, quality_score: float) -> int:
    """Return the CIV amount approved by the API quality gate."""
    return 5 if actor_type == "citizen" and quality_score >= 80 else 0


@router.post("/events", status_code=202)
async def ingest_event(event: SensorEvent):
    domain = event.domain.lower().strip()
    if domain not in DOMAINS:
        raise HTTPException(status_code=422, detail="Domaine urbain non reconnu.")

    age_seconds = validate_freshness(event.observed_at)
    validate_sensor_payload(event.payload)
    quality_score = data_quality_score(domain, event.payload, age_seconds)

    try:
        decision = validate_approvals(event)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error

    reward = citizen_reward(event.actor_type, quality_score)
    observed_at = event.observed_at
    if observed_at.tzinfo is None:
        observed_at = observed_at.replace(tzinfo=timezone.utc)

    record = {
        "domain": domain,
        "actor_id": event.actor_id,
        "actor_type": event.actor_type,
        "nonce": event.nonce,
        "actor_address": event.actor_address,
        "asset_id": event.asset_id,
        "criticality": event.criticality,
        "consensus": decision.policy,
        "decision_hash": decision.digest,
        "validator_approvals": list(decision.approved),
        "actor_signature": event.signature,
        "validator_signatures": [
            {"validator": approval.validator, "signature": approval.signature}
            for approval in event.approvals
        ],
        "chain_id": DOMAINS[domain]["chain"],
        "freshness_seconds": round(age_seconds, 2),
        "quality_score": quality_score,
        "reward_civ": reward,
        "accepted_at": datetime.now(timezone.utc).isoformat(),
        "title": (
            "Anomalie de consommation détectée"
            if domain == "energie" and event.payload.get("anomaly")
            else f"Evenement {DOMAINS[domain]['label'].lower()} accepte"
        ),
        "detail": (
            f"{event.payload.get('consumption_kwh')} kWh · "
            f"{event.payload.get('change_percent')}% vs référence · "
            f"réputation capteur {event.payload.get('sensor_reputation')}/100"
            if domain == "energie" and "consumption_kwh" in event.payload
            else f"{event.actor_id} - {event.criticality} - {age_seconds:.1f} s"
        ),
        "payload": event.payload,
        "chain_status": "pending",
    }
    saved = await save_event(
        actor_id=event.actor_id,
        nonce=event.nonce,
        domain=domain,
        actor_type=event.actor_type,
        observed_at=observed_at,
        reward=reward,
        certified=decision.actor_certified,
        freshness_seconds=age_seconds,
        quality_score=quality_score,
        record=record,
    )
    try:
        chain_result = await asyncio.to_thread(write_event, saved)
    except Exception:
        chain_result = {"status": "pending_retry", "tx_hash": None}
    saved["chain_status"] = chain_result["status"]
    saved["chain_tx_hash"] = chain_result["tx_hash"]
    await set_event_chain_status(saved["id"], saved["chain_status"], saved["chain_tx_hash"])
    return saved


@router.post("/events/submit", status_code=202)
async def submit_event_for_validation(event: SensorEvent):
    """Store an actor-signed event before its application-consensus quorum arrives."""
    domain = event.domain.lower().strip()
    if domain not in DOMAINS:
        raise HTTPException(status_code=422, detail="Domaine urbain non reconnu.")
    validate_freshness(event.observed_at)
    validate_sensor_payload(event.payload)
    try:
        policy, required, digest = consensus_plan(event)
        signer = recover(digest, event.signature)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    if signer != Web3.to_checksum_address(event.actor_address):
        raise HTTPException(status_code=403, detail="Signature de l’acteur invalide.")

    threshold = approval_threshold(policy, len(required))
    if threshold == 0:
        return {"status": "accepted", "event": await ingest_event(event), "approval_threshold": 0}

    record = {
        "id": f"EVT-{uuid4().hex[:12].upper()}",
        "event": event.model_dump(mode="json"),
        "status": "awaiting_approval",
        "consensus": policy,
        "decision_hash": digest,
        "required_signers": list(required),
        "approval_threshold": threshold,
        "approvals": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    try:
        await create_pending_event(record)
    except HTTPException:
        raise
    return {**record, "approval_count": 0}


@router.get("/events/pending")
async def pending_events():
    records = await list_pending_events()
    result = []
    for record in records:
        approvals = record.get("approvals", [])
        result.append(
            {
                **record,
                "approval_count": len(approvals),
                "approved_validators": [item["validator"] for item in approvals],
            }
        )
        result[-1].pop("approvals", None)
    return {"items": result, "total": len(result)}


@router.post("/events/pending/{event_id}/approvals")
async def approve_pending_event(event_id: str, approval: ValidatorApproval):
    record = await get_pending_event_record(event_id)
    if not record or record.get("status") != "awaiting_approval":
        raise HTTPException(status_code=404, detail="Événement en attente introuvable.")
    event = SensorEvent.model_validate(record["event"])
    try:
        validate_freshness(event.observed_at)
    except HTTPException:
        await set_pending_event_status(event_id, "expired", error="Fenêtre de fraîcheur dépassée.")
        raise

    signer = Web3.to_checksum_address(approval.validator)
    active_validators = validator_weights()
    if signer not in active_validators or signer not in {
        Web3.to_checksum_address(address) for address in record["required_signers"]
    }:
        raise HTTPException(status_code=403, detail="Ce portefeuille ne fait pas partie des validateurs requis.")
    try:
        recovered = recover(record["decision_hash"], approval.signature)
    except ValueError as error:
        raise HTTPException(status_code=403, detail="Signature de validateur invalide.") from error
    if recovered != signer:
        raise HTTPException(status_code=403, detail="La signature ne correspond pas au validateur.")

    updated, ready = await append_pending_approval(
        event_id,
        {"validator": signer, "signature": approval.signature},
        int(record["approval_threshold"]),
    )
    progress = {
        "id": event_id,
        "status": updated["status"],
        "approval_count": len(updated["approvals"]),
        "approval_threshold": updated["approval_threshold"],
        "approved_validators": [item["validator"] for item in updated["approvals"]],
    }
    if not ready:
        return progress

    event.approvals = [ValidatorApproval.model_validate(item) for item in updated["approvals"]]
    try:
        if updated.get("kind") == "alert":
            accepted = await create_alert(
                AlertInput(
                    zone=event.asset_id,
                    severity=event.payload["severity"],
                    message=event.payload["message"],
                    source_actor=event.actor_id,
                    actor_type=event.actor_type,
                    actor_address=event.actor_address,
                    observed_at=event.observed_at,
                    nonce=event.nonce,
                    signature=event.signature,
                    approvals=event.approvals,
                )
            )
        else:
            accepted = await ingest_event(event)
    except Exception as error:
        await set_pending_event_status(event_id, "awaiting_approval", error=str(error))
        if isinstance(error, HTTPException):
            raise
        raise HTTPException(status_code=500, detail="Enregistrement final de l’événement impossible.") from error
    await set_pending_event_status(event_id, "accepted", accepted_event_id=accepted["id"])
    result_id_key = "accepted_alert_id" if updated.get("kind") == "alert" else "accepted_event_id"
    return {**progress, "status": "accepted", result_id_key: accepted["id"], "chain_status": accepted["chain_status"]}


@router.post("/consensus/preview")
async def preview_consensus(event: SensorEvent):
    try:
        policy, required, digest = consensus_plan(event)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    approval_threshold = 0
    if policy == "BFT critical quorum 2f+1":
        approval_threshold = 2 * ((len(required) - 1) // 3) + 1
    elif policy == "BFT sensitive quorum f+1":
        approval_threshold = ((len(required) - 1) // 3) + 1
    elif policy != "PoA certified operator":
        approval_threshold = len(required)
    return {
        "policy": policy,
        "decision_hash": digest,
        "required_signers": list(required),
        "approval_threshold": approval_threshold,
        "message": "Sign CIVITAS-EVENT-V1 digest with an EIP-191 personal signature.",
    }


@router.get("/events")
async def list_events(domain: str | None = None, limit: int = 50):
    safe_limit = max(1, min(limit, 200))
    rows, total = await get_event_page(domain.lower() if domain else None, safe_limit)
    return {"items": rows, "total": total}


@router.get("/actors/{actor_id}/next-nonce")
async def read_next_nonce(actor_id: str):
    return {"actor_id": actor_id, "next_nonce": await next_actor_nonce(actor_id)}
