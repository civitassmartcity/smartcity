"""Read the shared Civitas API health endpoint."""

import json
from urllib.request import urlopen


def main() -> None:
    with urlopen("http://127.0.0.1:8000/health", timeout=3) as response:
        health = json.load(response)
    chain = health.get("blockchain", {})
    print(f"API: {health.get('api', 'unknown')}")
    print(f"Besu connected: {chain.get('connected', False)}")
    print(f"Chain ID: {chain.get('chain_id', 'unknown')}")


if __name__ == "__main__":
    main()
