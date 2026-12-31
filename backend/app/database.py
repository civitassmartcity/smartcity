import os

from sqlalchemy import text
from sqlalchemy.ext.asyncio import AsyncEngine, create_async_engine

DATABASE_URL = os.getenv(
    "DATABASE_URL",
    "postgresql+asyncpg://civitas:civitas_local_dev@127.0.0.1:5433/civitas",
)

engine: AsyncEngine = create_async_engine(
    DATABASE_URL,
    pool_pre_ping=True,
    pool_size=10,
    max_overflow=20,
)


async def initialize_database() -> None:
    statements = [
        """
        CREATE TABLE IF NOT EXISTS app_counters (
            name TEXT PRIMARY KEY,
            value BIGINT NOT NULL DEFAULT 0
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS actor_nonces (
            actor_id TEXT PRIMARY KEY,
            nonce BIGINT NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS urban_events (
            id BIGINT PRIMARY KEY,
            domain TEXT NOT NULL,
            actor_id TEXT NOT NULL,
            actor_type TEXT NOT NULL,
            observed_at TIMESTAMPTZ NOT NULL,
            accepted_at TIMESTAMPTZ NOT NULL,
            record JSONB NOT NULL
        )
        """,
        "CREATE INDEX IF NOT EXISTS urban_events_domain_time_idx ON urban_events (domain, accepted_at DESC)",
        "CREATE INDEX IF NOT EXISTS urban_events_actor_time_idx ON urban_events (actor_id, accepted_at DESC)",
        """
        CREATE TABLE IF NOT EXISTS urban_sensor_runtime (
            actor_id TEXT NOT NULL,
            asset_id TEXT NOT NULL,
            enabled BOOLEAN NOT NULL DEFAULT TRUE,
            last_seen TIMESTAMPTZ,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
            PRIMARY KEY (actor_id, asset_id)
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS urban_actor_activity (
            actor_address TEXT PRIMARY KEY,
            actor_id TEXT NOT NULL,
            actor_type TEXT NOT NULL,
            certified BOOLEAN NOT NULL,
            accepted_count BIGINT NOT NULL DEFAULT 0,
            freshness_total DOUBLE PRECISION NOT NULL DEFAULT 0,
            quality_total DOUBLE PRECISION NOT NULL DEFAULT 0,
            last_seen TIMESTAMPTZ NOT NULL
        )
        """,
        "ALTER TABLE urban_actor_activity ADD COLUMN IF NOT EXISTS quality_total DOUBLE PRECISION NOT NULL DEFAULT 0",
        "UPDATE urban_actor_activity SET quality_total = accepted_count * 75.0 WHERE quality_total = 0 AND accepted_count > 0",
        """
        CREATE TABLE IF NOT EXISTS urban_alerts (
            id TEXT PRIMARY KEY,
            created_at TIMESTAMPTZ NOT NULL,
            record JSONB NOT NULL
        )
        """,
        """
        CREATE TABLE IF NOT EXISTS urban_pending_events (
            id TEXT PRIMARY KEY,
            actor_id TEXT NOT NULL,
            nonce BIGINT NOT NULL,
            created_at TIMESTAMPTZ NOT NULL,
            status TEXT NOT NULL,
            record JSONB NOT NULL
        )
        """,
        "CREATE INDEX IF NOT EXISTS urban_pending_events_status_time_idx ON urban_pending_events (status, created_at DESC)",
        "CREATE UNIQUE INDEX IF NOT EXISTS urban_pending_actor_nonce_active_idx ON urban_pending_events (actor_id, nonce) WHERE status IN ('awaiting_approval', 'submitting')",
    ]
    async with engine.begin() as connection:
        for statement in statements:
            await connection.execute(text(statement))


async def database_is_ready() -> bool:
    async with engine.connect() as connection:
        await connection.execute(text("SELECT 1"))
    return True


async def close_database() -> None:
    await engine.dispose()
