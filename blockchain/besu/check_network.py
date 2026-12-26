"""Check the local QBFT configuration and shared API health."""

import json
from pathlib import Path
from urllib.request import urlopen


HERE = Path(__file__).resolve().parent
CONFIG = json.loads((HERE / "network-config.json").read_text(encoding="utf-8"))
GENESIS = json.loads((HERE / CONFIG["genesis_file"]).read_text(encoding="utf-8"))


def check_genesis() -> None:
    actual_chain = GENESIS["config"]["chainId"]
    if actual_chain != CONFIG["chain_id"]:
        raise ValueError(f"Chain ID mismatch: config={CONFIG['chain_id']} genesis={actual_chain}")
    if "qbft" not in GENESIS["config"]:
        raise ValueError("Genesis does not enable QBFT.")
    print(f"QBFT genesis valid · chain {actual_chain} · {len(CONFIG['validators'])} validators")


def check_api() -> None:
    with urlopen("http://127.0.0.1:8000/health", timeout=3) as response:
        health = json.load(response)
    chain = health.get("blockchain", {})
    print(f"API: {health.get('api', 'unknown')}")
    print(f"Besu connected: {chain.get('connected', False)}")
    print(f"Chain ID: {chain.get('chain_id', 'unknown')}")


if __name__ == "__main__":
    check_genesis()
    check_api()
