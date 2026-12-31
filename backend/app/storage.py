import json
from datetime import datetime
from typing import Any

from fastapi import HTTPException
from sqlalchemy import text

from app.database import engine


async def save_event(
    *,
    actor_id: str,
    nonce: int,
    domain: str,
    actor_type: str,
    observed_at: datetime,
    reward: int,
    certified: bool,
    freshness_seconds: float,
    quality_score: float,
    record: dict[str, Any],
) -> dict[str, Any]:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                INSERT INTO actor_nonces (actor_id, nonce)
                VALUES (:actor_id, 0)
                ON CONFLICT (actor_id) DO NOTHING
                """
            ),
            {"actor_id": actor_id},
        )
        await connection.execute(
            text("SELECT nonce FROM actor_nonces WHERE actor_id = :actor_id FOR UPDATE"),
            {"actor_id": actor_id},
        )
        already_used = await connection.scalar(
            text(
                "SELECT EXISTS ("
                "SELECT 1 FROM urban_events WHERE actor_id = :actor_id AND record->>'nonce' = :nonce "
                "UNION ALL "
                "SELECT 1 FROM urban_alerts WHERE record->>'source_actor' = :actor_id "
                "AND record->>'nonce' = :nonce)"
            ),
            {"actor_id": actor_id, "nonce": str(nonce)},
        )
        if already_used:
            raise HTTPException(status_code=409, detail="Nonce dupliqué : rejeu détecté.")
        await connection.execute(
            text("UPDATE actor_nonces SET nonce = GREATEST(nonce, :nonce) WHERE actor_id = :actor_id"),
            {"actor_id": actor_id, "nonce": nonce},
        )

        event_id = await _increment_counter(connection, "events")
        await _increment_counter(connection, f"domain:{domain}")
        if reward:
            await _increment_counter(connection, "rewards", reward)

        activity_result = await connection.execute(
            text(
                """
                INSERT INTO urban_actor_activity (
                    actor_address, actor_id, actor_type, certified,
                    accepted_count, freshness_total, quality_total, last_seen
                ) VALUES (
                    :actor_address, :actor_id, :actor_type, :certified,
                    1, :freshness, :quality, now()
                )
                ON CONFLICT (actor_address) DO UPDATE SET
                    accepted_count = urban_actor_activity.accepted_count + 1,
                    freshness_total = urban_actor_activity.freshness_total + EXCLUDED.freshness_total,
                    quality_total = urban_actor_activity.quality_total + EXCLUDED.quality_total,
                    last_seen = now(),
                    certified = EXCLUDED.certified
                RETURNING accepted_count, freshness_total, quality_total
                """
            ),
            {
                "actor_address": record["actor_address"].lower(),
                "actor_id": actor_id,
                "actor_type": actor_type,
                "certified": certified,
                "freshness": freshness_seconds,
                "quality": quality_score,
            },
        )
        activity = activity_result.one()
        average_freshness = activity.freshness_total / activity.accepted_count
        reliability = round(max(0, 100 - average_freshness / 300 * 25), 1)
        history = round(min(100, activity.accepted_count * 10), 1)
        record["reputation"] = {
            "reliability": reliability,
            "availability": 100.0,
            "history": history,
            "certification": 100.0 if certified else 0.0,
            "data_quality": round(activity.quality_total / activity.accepted_count, 1),
            "accepted_contributions": activity.accepted_count,
        }

        record["id"] = event_id
        record["nonce"] = nonce
        record["hash"] = record["decision_hash"]
        await connection.execute(
            text(
                """
                INSERT INTO urban_events
                    (id, domain, actor_id, actor_type, observed_at, accepted_at, record)
                VALUES
                    (:id, :domain, :actor_id, :actor_type, :observed_at, :accepted_at,
                     CAST(:record AS JSONB))
                """
            ),
            {
                "id": event_id,
                "domain": domain,
                "actor_id": actor_id,
                "actor_type": actor_type,
                "observed_at": observed_at,
                "accepted_at": datetime.fromisoformat(record["accepted_at"]),
                "record": json.dumps(record, ensure_ascii=False),
            },
        )
    return record


async def _increment_counter(connection, name: str, amount: int = 1) -> int:
    result = await connection.execute(
        text(
            """
            INSERT INTO app_counters (name, value)
            VALUES (:name, :amount)
            ON CONFLICT (name) DO UPDATE
            SET value = app_counters.value + EXCLUDED.value
            RETURNING value
            """
        ),
        {"name": name, "amount": amount},
    )
    return result.scalar_one()


async def get_counters() -> dict[str, int]:
    async with engine.connect() as connection:
        result = await connection.execute(text("SELECT name, value FROM app_counters"))
        return {row.name: row.value for row in result}


async def get_reputation_summary() -> dict:
    async with engine.connect() as connection:
        rows = await connection.execute(
            text(
                """
                SELECT actor_type, certified, accepted_count, freshness_total, quality_total,
                       EXTRACT(EPOCH FROM (now() - last_seen)) AS idle_seconds
                FROM urban_actor_activity
                """
            )
        )
        actors = list(rows)

    summary = {}
    for actor_type in ("sensor", "operator", "citizen"):
        group = [item for item in actors if item.actor_type == actor_type]
        if not group:
            summary[actor_type] = {"facets": {}, "score": 0, "actors": 0}
            continue
        facets = {
            "reliability": round(
                sum(
                    max(0, 100 - (float(item.freshness_total) / item.accepted_count) / 300 * 25)
                    for item in group
                )
                / len(group),
                1,
            ),
            "availability": round(
                sum(max(0, 100 - float(item.idle_seconds) / 86400 * 100) for item in group)
                / len(group),
                1,
            ),
            "history": round(sum(min(100, item.accepted_count * 10) for item in group) / len(group), 1),
            "certification": round(sum(100 if item.certified else 0 for item in group) / len(group), 1),
            "data_quality": round(
                sum(float(item.quality_total) / item.accepted_count for item in group) / len(group),
                1,
            ),
        }
        score = round(
            facets["reliability"] * 0.3
            + facets["availability"] * 0.2
            + facets["history"] * 0.2
            + facets["certification"] * 0.1
            + facets["data_quality"] * 0.2,
            1,
        )
        summary[actor_type] = {"facets": facets, "score": score, "actors": len(group)}
    return summary


async def get_actor_reputation(actor_address: str) -> dict[str, float | int]:
    """Return the persisted reputation facets for one actor wallet."""
    async with engine.connect() as connection:
        row = (
            await connection.execute(
                text(
                    """
                    SELECT certified, accepted_count, freshness_total, quality_total,
                           EXTRACT(EPOCH FROM (now() - last_seen)) AS idle_seconds,
                           last_seen
                    FROM urban_actor_activity WHERE actor_address = :address
                    """
                ),
                {"address": actor_address.lower()},
            )
        ).one_or_none()
    if row is None:
        return {"score": 70.0, "accepted_count": 0, "last_seen": None}

    count = max(int(row.accepted_count), 1)
    facets = {
        "reliability": max(0.0, 100 - (float(row.freshness_total) / count) / 300 * 25),
        "availability": max(0.0, 100 - float(row.idle_seconds) / 86400 * 100),
        "history": min(100.0, count * 10),
        "certification": 100.0 if row.certified else 0.0,
        "data_quality": float(row.quality_total) / count,
    }
    score = (
        facets["reliability"] * 0.3
        + facets["availability"] * 0.2
        + facets["history"] * 0.2
        + facets["certification"] * 0.1
        + facets["data_quality"] * 0.2
    )
    return {
        "score": round(score, 1),
        "accepted_count": int(row.accepted_count),
        "last_seen": row.last_seen.isoformat() if row.last_seen else None,
    }


async def get_recent_energy_readings(asset_id: str, limit: int = 20) -> list[float]:
    """Read accepted consumption history used to establish an asset baseline."""
    async with engine.connect() as connection:
        rows = await connection.execute(
            text(
                """
                SELECT (record->'payload'->>'consumption_kwh')::double precision AS value
                FROM urban_events
                WHERE domain = 'energie' AND record->>'asset_id' = :asset_id
                  AND record->'payload' ? 'consumption_kwh'
                ORDER BY id DESC LIMIT :limit
                """
            ),
            {"asset_id": asset_id, "limit": limit},
        )
        return [float(row.value) for row in rows if row.value is not None]


async def get_energy_sensor_last_seen(actor_id: str, asset_id: str) -> datetime | None:
    async with engine.connect() as connection:
        return await connection.scalar(
            text(
                "SELECT MAX(accepted_at) FROM urban_events "
                "WHERE domain = 'energie' AND actor_id = :actor_id AND record->>'asset_id' = :asset_id"
            ),
            {"actor_id": actor_id, "asset_id": asset_id},
        )


async def get_sensor_runtime(actor_id: str, asset_id: str) -> dict[str, Any]:
    async with engine.connect() as connection:
        row = (
            await connection.execute(
                text(
                    "SELECT enabled, last_seen FROM urban_sensor_runtime "
                    "WHERE actor_id = :actor_id AND asset_id = :asset_id"
                ),
                {"actor_id": actor_id, "asset_id": asset_id},
            )
        ).one_or_none()
    if row is None:
        return {"enabled": True, "last_seen": await get_energy_sensor_last_seen(actor_id, asset_id)}
    return {"enabled": bool(row.enabled), "last_seen": row.last_seen}


async def set_sensor_enabled(actor_id: str, asset_id: str, enabled: bool) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                INSERT INTO urban_sensor_runtime (actor_id, asset_id, enabled, last_seen, updated_at)
                VALUES (:actor_id, :asset_id, :enabled, NULL, now())
                ON CONFLICT (actor_id, asset_id) DO UPDATE
                SET enabled = EXCLUDED.enabled, updated_at = now()
                """
            ),
            {"actor_id": actor_id, "asset_id": asset_id, "enabled": enabled},
        )


async def mark_sensor_seen(actor_id: str, asset_id: str) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                INSERT INTO urban_sensor_runtime (actor_id, asset_id, enabled, last_seen, updated_at)
                VALUES (:actor_id, :asset_id, TRUE, now(), now())
                ON CONFLICT (actor_id, asset_id) DO UPDATE
                SET last_seen = now(), updated_at = now()
                """
            ),
            {"actor_id": actor_id, "asset_id": asset_id},
        )


async def set_event_chain_status(event_id: int, status: str, tx_hash: str | None) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                UPDATE urban_events
                SET record = record || jsonb_build_object(
                    'chain_status', CAST(:status AS TEXT),
                    'chain_tx_hash', CAST(:tx_hash AS TEXT)
                )
                WHERE id = :event_id
                """
            ),
            {"event_id": event_id, "status": status, "tx_hash": tx_hash},
        )


async def get_pending_chain_events(limit: int = 100) -> list[dict[str, Any]]:
    """Return sensor events and alerts whose Besu write can be retried."""
    async with engine.connect() as connection:
        event_rows = await connection.execute(
            text(
                """
                SELECT id, record FROM urban_events
                WHERE record->>'chain_status' IN (
                    'pending', 'pending_retry', 'pending_rpc', 'reward_pending_configuration'
                )
                ORDER BY id ASC LIMIT :limit
                """
            ),
            {"limit": limit},
        )
        alert_rows = await connection.execute(
            text(
                """
                SELECT id, record FROM urban_alerts
                WHERE record->>'chain_status' IN (
                    'pending', 'pending_retry', 'pending_rpc', 'reward_pending_configuration'
                )
                ORDER BY created_at ASC LIMIT :limit
                """
            ),
            {"limit": limit},
        )
        pending = [
            {"record_kind": "event", **row.record, "id": row.id}
            for row in event_rows
        ]
        pending.extend(
            {"record_kind": "alert", **row.record, "id": row.id}
            for row in alert_rows
        )
        return pending[:limit]


async def get_event_page(domain: str | None, limit: int) -> tuple[list[dict], int]:
    async with engine.connect() as connection:
        if domain:
            total = await connection.scalar(
                text("SELECT COUNT(*) FROM urban_events WHERE domain = :domain"),
                {"domain": domain},
            )
            rows = await connection.execute(
                text(
                    """
                    SELECT record FROM urban_events
                    WHERE domain = :domain ORDER BY id DESC LIMIT :limit
                    """
                ),
                {"domain": domain, "limit": limit},
            )
        else:
            total = await connection.scalar(text("SELECT COUNT(*) FROM urban_events"))
            rows = await connection.execute(
                text("SELECT record FROM urban_events ORDER BY id DESC LIMIT :limit"),
                {"limit": limit},
            )
        return [row.record for row in rows], total or 0


async def create_pending_event(record: dict[str, Any]) -> dict[str, Any]:
    async with engine.begin() as connection:
        duplicate = await connection.scalar(
            text(
                "SELECT id FROM urban_pending_events "
                "WHERE actor_id = :actor_id AND nonce = :pending_nonce "
                "AND status IN ('awaiting_approval', 'submitting') "
                "UNION ALL "
                "SELECT id::text FROM urban_events WHERE actor_id = :actor_id AND record->>'nonce' = :nonce_text "
                "UNION ALL "
                "SELECT id FROM urban_alerts WHERE record->>'source_actor' = :actor_id "
                "AND record->>'nonce' = :nonce_text LIMIT 1"
            ),
            {
                "actor_id": record["event"]["actor_id"],
                "pending_nonce": record["event"]["nonce"],
                "nonce_text": str(record["event"]["nonce"]),
            },
        )
        if duplicate:
            raise HTTPException(status_code=409, detail="Cet événement est déjà en attente de signatures.")
        await connection.execute(
            text(
                "INSERT INTO urban_pending_events (id, actor_id, nonce, created_at, status, record) "
                "VALUES (:id, :actor_id, :nonce, :created_at, :status, CAST(:record AS JSONB))"
            ),
            {
                "id": record["id"],
                "actor_id": record["event"]["actor_id"],
                "nonce": record["event"]["nonce"],
                "created_at": datetime.fromisoformat(record["created_at"]),
                "status": record["status"],
                "record": json.dumps(record, ensure_ascii=False),
            },
        )
    return record


async def list_pending_events() -> list[dict[str, Any]]:
    await reconcile_pending_event_status()
    async with engine.connect() as connection:
        rows = await connection.execute(
            text(
                "SELECT record FROM urban_pending_events "
                "WHERE status = 'awaiting_approval' ORDER BY created_at DESC LIMIT 100"
            )
        )
        return [row.record for row in rows]


async def get_pending_event_record(event_id: str) -> dict[str, Any] | None:
    await reconcile_pending_event_status(event_id)
    async with engine.connect() as connection:
        row = await connection.execute(
            text("SELECT record FROM urban_pending_events WHERE id = :id"), {"id": event_id}
        )
        record = row.scalar_one_or_none()
        return dict(record) if record else None


async def reconcile_pending_event_status(event_id: str | None = None) -> None:
    """Mark events accepted if the chain/off-chain event was stored but status update failed."""
    id_clause = "AND pending.id = :event_id" if event_id else ""
    statement = text(
        """
        UPDATE urban_pending_events AS pending
        SET status = 'accepted',
            record = pending.record || jsonb_build_object(
                'status', 'accepted', 'accepted_event_id', events.id::text
            )
        FROM urban_events AS events
        WHERE pending.status = 'submitting'
          AND pending.actor_id = events.actor_id
          AND pending.record->>'decision_hash' = events.record->>'decision_hash'
        """ + id_clause
    )
    async with engine.begin() as connection:
        await connection.execute(statement, {"event_id": event_id} if event_id else {})


async def append_pending_approval(
    event_id: str, approval: dict[str, str], threshold: int
) -> tuple[dict[str, Any], bool]:
    async with engine.begin() as connection:
        result = await connection.execute(
            text(
                "SELECT record FROM urban_pending_events "
                "WHERE id = :id AND status = 'awaiting_approval' FOR UPDATE"
            ),
            {"id": event_id},
        )
        record = result.scalar_one_or_none()
        if record is None:
            raise HTTPException(status_code=409, detail="Événement déjà validé, expiré ou indisponible.")
        record = dict(record)
        approvals = record.get("approvals", [])
        address = approval["validator"].lower()
        if any(item["validator"].lower() == address for item in approvals):
            raise HTTPException(status_code=409, detail="Ce validateur a déjà signé cet événement.")
        approvals.append(approval)
        ready = len(approvals) >= threshold
        record["approvals"] = approvals
        record["status"] = "submitting" if ready else "awaiting_approval"
        await connection.execute(
            text(
                "UPDATE urban_pending_events SET status = :status, record = CAST(:record AS JSONB) "
                "WHERE id = :id"
            ),
            {"id": event_id, "status": record["status"], "record": json.dumps(record, ensure_ascii=False)},
        )
    return record, ready


async def set_pending_event_status(
    event_id: str, status: str, *, accepted_event_id: int | str | None = None, error: str | None = None
) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                "UPDATE urban_pending_events SET status = CAST(:status AS TEXT), "
                "record = record || jsonb_strip_nulls(jsonb_build_object(" 
                "'status', CAST(:status AS TEXT), "
                "'accepted_event_id', CAST(:accepted_event_id AS TEXT), "
                "'error', CAST(:error AS TEXT))) "
                "WHERE id = :id"
            ),
            {
                "id": event_id,
                "status": status,
                "accepted_event_id": str(accepted_event_id) if accepted_event_id is not None else None,
                "error": error,
            },
        )


async def next_actor_nonce(actor_id: str) -> int:
    async with engine.connect() as connection:
        current = await connection.scalar(
            text(
                "SELECT GREATEST(" 
                "COALESCE((SELECT nonce FROM actor_nonces WHERE actor_id = :actor_id), 0), "
                "COALESCE((SELECT MAX(nonce) FROM urban_pending_events WHERE actor_id = :actor_id "
                "AND status IN ('awaiting_approval', 'submitting')), 0))"
            ),
            {"actor_id": actor_id},
        )
    return (current or 0) + 1


async def save_alert(record: dict[str, Any], actor_id: str, nonce: int) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                INSERT INTO actor_nonces (actor_id, nonce)
                VALUES (:actor_id, 0)
                ON CONFLICT (actor_id) DO NOTHING
                """
            ),
            {"actor_id": actor_id},
        )
        await connection.execute(
            text("SELECT nonce FROM actor_nonces WHERE actor_id = :actor_id FOR UPDATE"),
            {"actor_id": actor_id},
        )
        already_used = await connection.scalar(
            text(
                "SELECT EXISTS ("
                "SELECT 1 FROM urban_events WHERE actor_id = :actor_id AND record->>'nonce' = :nonce "
                "UNION ALL "
                "SELECT 1 FROM urban_alerts WHERE record->>'source_actor' = :actor_id "
                "AND record->>'nonce' = :nonce)"
            ),
            {"actor_id": actor_id, "nonce": str(nonce)},
        )
        if already_used:
            raise HTTPException(status_code=409, detail="Duplicate actor nonce: replay detected.")
        await connection.execute(
            text("UPDATE actor_nonces SET nonce = GREATEST(nonce, :nonce) WHERE actor_id = :actor_id"),
            {"actor_id": actor_id, "nonce": nonce},
        )
        await connection.execute(
            text(
                """
                INSERT INTO urban_alerts (id, created_at, record)
                VALUES (:id, :created_at, CAST(:record AS JSONB))
                """
            ),
            {
                "id": record["id"],
                "created_at": datetime.fromisoformat(record["created_at"]),
                "record": json.dumps(record, ensure_ascii=False),
            },
        )


async def set_alert_chain_status(alert_id: str, status: str, tx_hash: str | None) -> None:
    async with engine.begin() as connection:
        await connection.execute(
            text(
                """
                UPDATE urban_alerts
                SET record = record || jsonb_build_object(
                    'chain_status', CAST(:status AS TEXT),
                    'chain_tx_hash', CAST(:tx_hash AS TEXT)
                )
                WHERE id = :alert_id
                """
            ),
            {"alert_id": alert_id, "status": status, "tx_hash": tx_hash},
        )


async def get_alerts() -> tuple[list[dict], int]:
    async with engine.connect() as connection:
        total = await connection.scalar(text("SELECT COUNT(*) FROM urban_alerts"))
        rows = await connection.execute(
            text("SELECT record FROM urban_alerts ORDER BY created_at DESC LIMIT 100")
        )
        return [row.record for row in rows], total or 0


async def count_alerts() -> int:
    async with engine.connect() as connection:
        return await connection.scalar(text("SELECT COUNT(*) FROM urban_alerts")) or 0


async def get_runtime_metrics() -> dict[str, int | float]:
    async with engine.connect() as connection:
        event_count = await connection.scalar(text("SELECT COUNT(*) FROM urban_events"))
        recent_count = await connection.scalar(
            text("SELECT COUNT(*) FROM urban_events WHERE accepted_at > now() - interval '60 seconds'")
        )
        citizen_events = await connection.scalar(
            text("SELECT COUNT(*) FROM urban_events WHERE actor_type = 'citizen'")
        )
        rewarded_events = await connection.scalar(
            text("SELECT COUNT(*) FROM urban_events WHERE COALESCE((record->>'reward_civ')::numeric, 0) > 0")
        )
        counters_result = await connection.execute(
            text("SELECT name, value FROM app_counters WHERE name = 'rewards'")
        )
        reward_counter = counters_result.one_or_none()
        rewards = reward_counter.value if reward_counter else 0
    return {
        "events": event_count or 0,
        "events_last_minute": recent_count or 0,
        "tps": round((recent_count or 0) / 60, 2),
        "citizen_events": citizen_events or 0,
        "rewarded_events": rewarded_events or 0,
        "rewards": rewards,
    }
