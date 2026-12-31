import asyncio
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.routes import alerts, events, health, metrics, sensors
from app.chain import write_event
from app.database import close_database, initialize_database
from app.storage import (
    get_pending_chain_events,
    set_alert_chain_status,
    set_event_chain_status,
)

logger = logging.getLogger(__name__)


async def retry_pending_chain_writes() -> None:
    """Recover database-accepted events whose blockchain write was interrupted."""
    while True:
        try:
            pending = await get_pending_chain_events()
            for record in pending:
                try:
                    result = await asyncio.to_thread(write_event, record)
                    update_status = (
                        set_alert_chain_status
                        if record.get("record_kind") == "alert"
                        else set_event_chain_status
                    )
                    await update_status(record["id"], result["status"], result["tx_hash"])
                except Exception:
                    logger.exception("Besu retry failed for event %s", record["id"])
        except asyncio.CancelledError:
            raise
        except Exception:
            logger.exception("Could not scan pending Besu writes")
        await asyncio.sleep(10)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    await initialize_database()
    retry_task = asyncio.create_task(retry_pending_chain_writes())
    try:
        yield
    finally:
        retry_task.cancel()
        try:
            await retry_task
        except asyncio.CancelledError:
            pass
        await close_database()

app = FastAPI(
    title="Civitas Urban Chain API",
    version="1.0.0",
    lifespan=lifespan,
    description=(
        "API de démonstration du consensus applicatif urbain, de l’ingestion "
        "des capteurs et de la réputation multi-acteurs."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(metrics.router)
app.include_router(events.router)
app.include_router(alerts.router)
app.include_router(sensors.router)
