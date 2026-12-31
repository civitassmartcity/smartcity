"""Local demo sensor endpoints. The API signs sensor events automatically."""

import os
from statistics import median
from datetime import datetime, timezone

from eth_account import Account
from eth_account.messages import encode_defunct
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from app.consensus import consensus_plan, event_digest
from app.routes.events import submit_event_for_validation
from app.schemas import SensorEvent
from app.storage import (
    get_actor_reputation,
    get_energy_sensor_last_seen,
    get_recent_energy_readings,
    get_sensor_runtime,
    mark_sensor_seen,
    next_actor_nonce,
    set_sensor_enabled,
)

router = APIRouter(prefix="/api/sensors", tags=["sensors"])


class TrafficReading(BaseModel):
    vehicles_per_hour: int = Field(ge=0, le=20_000)


class EnergyReading(BaseModel):
    consumption_kwh: float = Field(ge=0, le=10_000_000)
    usual_consumption_kwh: float | None = Field(default=120, gt=0, le=10_000_000)
    voltage: float = Field(default=220, ge=0, le=500)
    peer_consumptions_kwh: list[float] = Field(default_factory=lambda: [118, 122, 121], min_length=1, max_length=10)


class EnergyAvailability(BaseModel):
    enabled: bool


@router.post("/traffic/proposal", status_code=202)
async def create_traffic_proposal(reading: TrafficReading):
    """Create a fresh traffic event without asking the user to connect MetaMask."""
    private_key = os.getenv("DEMO_SENSOR_PRIVATE_KEY")
    actor_id = os.getenv("DEMO_SENSOR_ID", "sensor-rbt-demo-001")
    configured_address = os.getenv("DEMO_SENSOR_ADDRESS")
    if not private_key or not configured_address:
        raise HTTPException(status_code=503, detail="Le compte de démonstration du capteur n’est pas configuré dans l’API.")

    try:
        sensor = Account.from_key(private_key)
    except Exception as error:
        raise HTTPException(status_code=503, detail="La clé du compte capteur configurée dans l’API est invalide.") from error
    if sensor.address.lower() != configured_address.lower():
        raise HTTPException(status_code=503, detail="L’adresse configurée ne correspond pas à la clé du capteur.")

    event = SensorEvent(
        domain="mobilite",
        actor_id=actor_id,
        actor_type="sensor",
        asset_id="MOB-008",
        payload={"vehicles_per_hour": reading.vehicles_per_hour},
        observed_at=datetime.now(timezone.utc),
        nonce=await next_actor_nonce(actor_id),
        actor_address=sensor.address,
        signature="0x" + "00" * 65,
        approvals=[],
        criticality="routine",
    )

    try:
        _, _, digest = consensus_plan(event)
        event.signature = Account.sign_message(
            encode_defunct(hexstr=digest), private_key=private_key
        ).signature.hex()
        if not event.signature.startswith("0x"):
            event.signature = f"0x{event.signature}"
        if event_digest(event) != digest:
            raise HTTPException(status_code=500, detail="Empreinte de l’événement incohérente.")
    except (RuntimeError, ValueError) as error:
        raise HTTPException(status_code=503, detail=str(error)) from error

    return await submit_event_for_validation(event)


@router.post("/energy/proposal", status_code=202)
async def create_energy_proposal(reading: EnergyReading):
    """Analyze, sign and submit an energy-meter reading with adaptive criticality."""
    private_key = os.getenv("DEMO_SENSOR_PRIVATE_KEY")
    actor_id = os.getenv("DEMO_SENSOR_ID", "sensor-rbt-demo-001")
    configured_address = os.getenv("DEMO_SENSOR_ADDRESS")
    if not private_key or not configured_address:
        raise HTTPException(status_code=503, detail="Le compte de démonstration du compteur n’est pas configuré dans l’API.")
    try:
        sensor = Account.from_key(private_key)
    except Exception as error:
        raise HTTPException(status_code=503, detail="La clé du compte capteur configurée dans l’API est invalide.") from error
    if sensor.address.lower() != configured_address.lower():
        raise HTTPException(status_code=503, detail="L’adresse configurée ne correspond pas à la clé du capteur.")

    runtime = await get_sensor_runtime(actor_id, "ENE-004")
    if not runtime["enabled"]:
        raise HTTPException(status_code=409, detail="Le compteur ENE-004 est désactivé. Rétablis-le avant d’envoyer une mesure.")
    await mark_sensor_seen(actor_id, "ENE-004")

    history = await get_recent_energy_readings("ENE-004")
    if len(history) >= 3:
        baseline = median(history)
        baseline_source = "historique médian des mesures acceptées"
    else:
        baseline = reading.usual_consumption_kwh or 120.0
        baseline_source = "référence initiale fournie pour l’étude de cas"
    if baseline <= 0:
        raise HTTPException(status_code=422, detail="La référence de consommation doit être supérieure à zéro.")

    change_percent = round((reading.consumption_kwh - baseline) / baseline * 100, 1)
    reputation = await get_actor_reputation(sensor.address)
    last_energy_seen = runtime["last_seen"] or await get_energy_sensor_last_seen(actor_id, "ENE-004")
    outage_seconds = (
        max(0, (datetime.now(timezone.utc) - last_energy_seen).total_seconds())
        if last_energy_seen
        else None
    )
    score = float(reputation["score"])
    if outage_seconds is not None and outage_seconds > 300:
        score = min(score, 40.0)
    peer_baseline = median(reading.peer_consumptions_kwh)
    peer_deviation_percent = round((reading.consumption_kwh - peer_baseline) / max(peer_baseline, 0.01) * 100, 1)
    poisoning_suspected = reading.consumption_kwh > max(baseline * 20, 10_000)
    if poisoning_suspected or change_percent >= 200 or peer_deviation_percent >= 200 or score < 35:
        criticality = "critique"
    elif change_percent >= 50 or score < 55:
        criticality = "sensible"
    else:
        criticality = "routine"

    payload = {
        "consumption_kwh": reading.consumption_kwh,
        "usual_consumption_kwh": round(baseline, 2),
        "voltage": reading.voltage,
        "change_percent": change_percent,
        "anomaly": criticality != "routine",
        "anomaly_class": criticality,
        "baseline_source": baseline_source,
        "sensor_reputation": score,
        "sensor_accepted_readings": int(reputation["accepted_count"]),
        "sensor_outage_seconds_before_reading": round(outage_seconds, 1) if outage_seconds is not None else None,
        "peer_consumption_median_kwh": round(peer_baseline, 2),
        "peer_deviation_percent": peer_deviation_percent,
        "peer_comparison_source": "compteurs de référence simulés pour l’étude de cas",
        "poisoning_suspected": poisoning_suspected,
    }
    event = SensorEvent(
        domain="energie",
        actor_id=actor_id,
        actor_type="sensor",
        asset_id="ENE-004",
        payload=payload,
        observed_at=datetime.now(timezone.utc),
        nonce=await next_actor_nonce(actor_id),
        actor_address=sensor.address,
        signature="0x" + "00" * 65,
        approvals=[],
        criticality=criticality,
    )
    try:
        _, _, digest = consensus_plan(event)
        event.signature = Account.sign_message(
            encode_defunct(hexstr=digest), private_key=private_key
        ).signature.hex()
        if not event.signature.startswith("0x"):
            event.signature = f"0x{event.signature}"
        if event_digest(event) != digest:
            raise HTTPException(status_code=500, detail="Empreinte de l’événement incohérente.")
    except (RuntimeError, ValueError) as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    return await submit_event_for_validation(event)


@router.get("/energy/status")
async def energy_sensor_status():
    """Expose last accepted meter activity and its current availability estimate."""
    address = os.getenv("DEMO_SENSOR_ADDRESS")
    if not address:
        raise HTTPException(status_code=503, detail="Adresse du capteur non configurée.")
    reputation = await get_actor_reputation(address)
    actor_id = os.getenv("DEMO_SENSOR_ID", "sensor-rbt-demo-001")
    runtime = await get_sensor_runtime(actor_id, "ENE-004")
    last_seen = runtime["last_seen"]
    last_seen = last_seen.isoformat() if last_seen else None
    history = await get_recent_energy_readings("ENE-004", limit=10)
    age_seconds = None
    if last_seen:
        age_seconds = max(0, (datetime.now(timezone.utc) - datetime.fromisoformat(str(last_seen))).total_seconds())
    offline = not runtime["enabled"] or (age_seconds is not None and age_seconds > 300)
    return {
        "asset_id": "ENE-004",
        "actor_id": actor_id,
        "status": "offline" if offline else "unknown" if age_seconds is None else "online",
        "enabled": runtime["enabled"],
        "last_seen": last_seen,
        "seconds_since_last_reading": round(age_seconds, 1) if age_seconds is not None else None,
        "reputation": min(float(reputation["score"]), 40.0) if offline else reputation["score"],
        "accepted_readings": reputation["accepted_count"],
        "recent_consumption_kwh": history,
        "historical_baseline_kwh": round(median(history), 2) if len(history) >= 3 else None,
        "offline_after_seconds": 300,
    }


@router.post("/energy/availability")
async def set_energy_sensor_availability(state: EnergyAvailability):
    actor_id = os.getenv("DEMO_SENSOR_ID", "sensor-rbt-demo-001")
    await set_sensor_enabled(actor_id, "ENE-004", state.enabled)
    status = await energy_sensor_status()
    return {**status, "message": "Compteur désactivé pour le test." if not state.enabled else "Compteur rétabli ; envoie une nouvelle mesure pour confirmer sa disponibilité."}
