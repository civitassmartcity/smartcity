import os
import time

from fastapi import APIRouter
from sqlalchemy.exc import SQLAlchemyError
from web3 import Web3

from app.database import database_is_ready
from app.domain import DOMAINS

router = APIRouter()
started_at = time.time()


@router.get("/")
async def root():
    return {
        "service": "Civitas Urban Chain",
        "version": "1.0.0",
        "docs": "/docs",
        "domains": list(DOMAINS),
    }


@router.get("/health")
async def health():
    try:
        database_connected = await database_is_ready()
    except SQLAlchemyError:
        database_connected = False
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 2}))
    connected = web3.is_connected()

    blockchain = {"connected": connected, "rpc_url": rpc_url}
    if connected:
        blockchain.update(
            {
                "chain_id": web3.eth.chain_id,
                "latest_block": web3.eth.block_number,
                "client_version": web3.client_version,
            }
        )

    networks = {
        domain: {
            "label": config["label"],
            "chain_id": blockchain.get("chain_id", 1337),
            "mode": "QBFT partagé" if connected else "indisponible",
            "connected": connected,
        }
        for domain, config in DOMAINS.items()
    }

    return {
        "status": "ok" if database_connected and connected else "degraded",
        "uptime_seconds": int(time.time() - started_at),
        "blockchain": blockchain,
        "networks": networks,
        "api": "healthy",
        "database": {"connected": database_connected, "engine": "PostgreSQL"},
    }
