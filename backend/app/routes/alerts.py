import asyncio
from datetime import datetime, timezone
from uuid import uuid4

from fastapi import APIRouter, HTTPException
from web3 import Web3

from app.chain import write_event
from app.consensus import consensus_plan, recover, validate_approvals
from app.schemas import AlertInput, SensorEvent
from app.storage import (
    create_pending_event,
    get_alerts,
    save_alert,
    set_alert_chain_status,
)

router = APIRouter(prefix="/api")


def alert_event(alert: AlertInput) -> SensorEvent:
    criticality = "critique" if alert.severity in {"high", "critical"} else "sensible"
    if alert.severity == "low":
        criticality = "routine"
    return SensorEvent(
        domain="securite",
        actor_id=alert.source_actor,
        actor_type=alert.actor_type,
        asset_id=alert.zone,
        payload={"severity": alert.severity, "message": alert.message},
        observed_at=alert.observed_at,
        nonce=alert.nonce,
        actor_address=alert.actor_address,
        signature=alert.signature,
        approvals=alert.approvals,
        criticality=criticality,
    )


def quorum_size(policy: str, validator_count: int) -> int:
    if policy == "BFT critical quorum 2f+1":
        return 2 * ((validator_count - 1) // 3) + 1
    if policy == "BFT sensitive quorum f+1":
        return ((validator_count - 1) // 3) + 1
    return validator_count if policy != "PoA certified operator" else 0


@router.post("/alerts/submit", status_code=202)
async def submit_alert_for_validation(alert: AlertInput):
    event = alert_event(alert)
    try:
        policy, required, digest = consensus_plan(event)
        signer = recover(digest, event.signature)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    if signer != Web3.to_checksum_address(event.actor_address):
        raise HTTPException(status_code=403, detail="Signature de l’acteur invalide.")

    threshold = quorum_size(policy, len(required))
    if threshold == 0:
        return {"status": "accepted", "alert": await create_alert(alert), "approval_threshold": 0}

    record = {
        "id": f"ALT-{uuid4().hex[:12].upper()}",
        "kind": "alert",
        "event": event.model_dump(mode="json"),
        "status": "awaiting_approval",
        "consensus": policy,
        "decision_hash": digest,
        "required_signers": list(required),
        "approval_threshold": threshold,
        "approvals": [],
        "created_at": datetime.now(timezone.utc).isoformat(),
        "summary": {"zone": alert.zone, "severity": alert.severity, "message": alert.message},
    }
    await create_pending_event(record)
    return {**record, "approval_count": 0}


@router.post("/alerts", status_code=202)
async def create_alert(alert: AlertInput):
    event = alert_event(alert)
    criticality = event.criticality
    try:
        decision = validate_approvals(event)
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except ValueError as error:
        raise HTTPException(status_code=403, detail=str(error)) from error

    created_at = datetime.now(timezone.utc).isoformat()
    record = {
        "id": f"ALT-{uuid4().hex[:12].upper()}",
        "zone": alert.zone,
        "domain": "securite",
        "severity": alert.severity,
        "message": alert.message,
        "source_actor": alert.source_actor,
        "actor_address": alert.actor_address,
        "actor_type": alert.actor_type,
        "nonce": alert.nonce,
        "criticality": criticality,
        "reward_civ": 5 if alert.actor_type == "citizen" else 0,
        "decision_hash": decision.digest,
        "consensus": decision.policy,
        "validator_approvals": list(decision.approved),
        "actor_signature": alert.signature,
        "validator_signatures": [
            {"validator": approval.validator, "signature": approval.signature}
            for approval in alert.approvals
        ],
        "escalation": "quorum critical 2f+1" if criticality == "critique" else "quorum securite",
        "status": "escalated" if criticality == "critique" else "active",
        "created_at": created_at,
        "chain_status": "pending",
    }
    try:
        await save_alert(record, alert.source_actor, alert.nonce)
    except HTTPException:
        raise

    chain_record = record
    try:
        chain_result = await asyncio.to_thread(write_event, chain_record)
        record["chain_status"] = chain_result["status"]
        record["chain_tx_hash"] = chain_result["tx_hash"]
    except Exception:
        record["chain_status"] = "pending_retry"
    await set_alert_chain_status(record["id"], record["chain_status"], record.get("chain_tx_hash"))
    return record


@router.get("/alerts")
async def list_alerts():
    rows, total = await get_alerts()
    return {"items": rows, "total": total}
