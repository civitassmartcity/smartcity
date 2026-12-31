import asyncio
import os
import time

from fastapi import APIRouter, HTTPException
from web3 import Web3

from app.chain import read_governance, read_token_balance, read_token_metrics, read_urban_assets
from app.consensus import validator_weights
from app.domain import DOMAINS
from app.storage import count_alerts, get_counters, get_reputation_summary, get_runtime_metrics

router = APIRouter(prefix="/api")


def _read_node_status(name: str, rpc_url: str) -> dict:
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 2}))
    try:
        if not web3.is_connected():
            raise RuntimeError("RPC unavailable")
        peers = web3.provider.make_request("net_peerCount", [])
        return {
            "name": name,
            "rpc_url": rpc_url,
            "connected": True,
            "chain_id": web3.eth.chain_id,
            "latest_block": web3.eth.block_number,
            "peers": int(peers.get("result", "0x0"), 16),
        }
    except Exception:
        return {"name": name, "rpc_url": rpc_url, "connected": False, "latest_block": None, "peers": 0}


async def _node_statuses() -> list[dict]:
    endpoints = os.getenv("BESU_NODE_RPCS", "http://besu1:8545")
    nodes = [url.strip() for url in endpoints.split(",") if url.strip()]
    return await asyncio.gather(
        *(asyncio.to_thread(_read_node_status, f"besu{index + 1}", url) for index, url in enumerate(nodes))
    )


@router.get("/metrics")
async def metrics():
    runtime = await get_runtime_metrics()
    alert_count = await count_alerts()
    reputation = await get_reputation_summary()
    active_scores = [item["score"] for item in reputation.values() if item["actors"]]
    reputation_actors = sum(item["actors"] for item in reputation.values())
    try:
        token_metrics = await asyncio.to_thread(read_token_metrics)
    except Exception:
        token_metrics = None

    return {
        "tps": runtime["tps"],
        "events": runtime["events"],
        "reputation": round(sum(active_scores) / len(active_scores), 1) if active_scores else 0,
        "reputation_actors": reputation_actors,
        "tokens": token_metrics["total_supply"] if token_metrics else 0,
        "max_tokens": token_metrics["max_supply"] if token_metrics else 0,
        "token_connected": token_metrics is not None,
        "reward_requests": runtime["rewards"],
        "rewarded_events": runtime["rewarded_events"],
        "citizen_events": runtime["citizen_events"],
        "events_last_minute": runtime["events_last_minute"],
        "submitted_events": runtime["events"],
        "alerts": alert_count,
        "simulated_baseline": False,
    }


@router.get("/economy")
async def economy():
    try:
        token_metrics = await asyncio.to_thread(read_token_metrics)
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Lecture ERC-20 impossible : {error}") from error
    if token_metrics is None:
        raise HTTPException(status_code=503, detail="CIVITAS_TOKEN_ADDRESS is not configured.")
    return token_metrics


@router.get("/economy/balance")
async def economy_balance(address: str):
    try:
        return await asyncio.to_thread(read_token_balance, address)
    except Exception as error:
        raise HTTPException(status_code=422, detail=f"Lecture du solde CIV impossible : {error}") from error


@router.get("/governance")
async def governance():
    try:
        return await asyncio.to_thread(read_governance)
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Lecture de la gouvernance impossible : {error}") from error


@router.get("/networks")
async def list_networks():
    counters = await get_counters()
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    started = time.perf_counter()
    try:
        validators, nodes = await asyncio.gather(
            asyncio.to_thread(validator_weights), _node_statuses()
        )
        latency_ms = round((time.perf_counter() - started) * 1000, 1)
        online_nodes = sum(node["connected"] for node in nodes)
        connected = online_nodes > 0
    except Exception:
        validators = {}
        latency_ms = None
        connected = False
        online_nodes = 0
    return [
        {
            "id": domain,
            **config,
            "policy": "QBFT partagé · politique applicative",
            "events": counters.get(f"domain:{domain}", 0),
            "validators": len(validators),
            "online_validators": online_nodes,
            "connected": connected,
            "latency_ms": latency_ms,
        }
        for domain, config in DOMAINS.items()
    ]


@router.get("/reputation")
async def list_reputation():
    return await get_reputation_summary()


@router.get("/assets")
async def list_assets():
    names = {
        "CIV-001": "Hôtel de ville",
        "SEC-003": "Hôpital central",
        "EDU-004": "École Moulay Youssef",
        "MOB-008": "Pôle de mobilité Agdal",
        "MOB-009": "Gare Rabat Ville",
        "ENE-014": "Centrale solaire Hay Riad",
        "ENE-022": "Batterie urbaine",
        "ENV-006": "Centre de traitement des déchets",
        "ENV-011": "Serre municipale",
        "SEC-012": "Poste central de sécurité",
        "CIV-034": "Marché couvert",
        "MOB-019": "Station fluviale",
    }
    categories = {
        "CIV": "civic",
        "SEC": "safety",
        "EDU": "education",
        "MOB": "mobility",
        "ENE": "energy",
        "ENV": "environment",
    }
    try:
        assets = await asyncio.to_thread(read_urban_assets)
    except Exception as error:
        raise HTTPException(status_code=503, detail=f"Lecture ERC-721 impossible : {error}") from error
    for asset in assets:
        asset_id = asset["asset_id"]
        asset["name"] = names.get(asset_id, asset_id)
        asset["category"] = categories.get(asset_id.split("-", 1)[0], "urban")
        asset["zone"] = "District Central"
    return assets
