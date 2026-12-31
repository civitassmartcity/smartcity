"""Check that the Civitas contracts are present on the configured Besu chain."""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from urllib.error import URLError
from urllib.request import Request, urlopen


PROJECT_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_MANIFEST = PROJECT_ROOT / "contracts" / "deployments" / "besu-1337.json"
REQUIRED_CONTRACTS = {
    "urbanAsset",
    "civitasToken",
    "governance",
    "decisionLog",
    "actorRegistry",
}


class JsonRpc:
    def __init__(self, url: str, timeout: float) -> None:
        self.url = url
        self.timeout = timeout
        self.request_id = 0

    def call(self, method: str, params: list[object] | None = None) -> object:
        self.request_id += 1
        body = json.dumps(
            {
                "jsonrpc": "2.0",
                "id": self.request_id,
                "method": method,
                "params": params or [],
            }
        ).encode("utf-8")
        request = Request(
            self.url,
            data=body,
            headers={"Content-Type": "application/json"},
            method="POST",
        )
        with urlopen(request, timeout=self.timeout) as response:
            result = json.load(response)
        if "error" in result:
            raise RuntimeError(f"{method}: {result['error'].get('message', result['error'])}")
        return result.get("result")


def load_manifest(path: Path) -> dict:
    if not path.is_file():
        raise FileNotFoundError(
            f"Deployment manifest not found: {path}. Deploy the contracts first."
        )
    manifest = json.loads(path.read_text(encoding="utf-8"))
    contracts = manifest.get("contracts", {})
    missing = REQUIRED_CONTRACTS.difference(contracts)
    if missing:
        raise ValueError(f"Manifest is missing contract addresses: {', '.join(sorted(missing))}")
    return manifest


def check_contracts(rpc: JsonRpc, manifest: dict) -> list[str]:
    chain_id = int(str(rpc.call("eth_chainId")), 16)
    if chain_id != 1337:
        raise RuntimeError(f"Expected local chain 1337, received {chain_id}.")
    block_number = int(str(rpc.call("eth_blockNumber")), 16)
    addresses = manifest["contracts"]
    results = []
    for name in sorted(REQUIRED_CONTRACTS):
        address = addresses[name]
        code = str(rpc.call("eth_getCode", [address, "latest"]))
        if code in {"0x", "0x0", "0x"}:
            raise RuntimeError(f"{name} has no bytecode at {address}.")
        results.append(f"{name}: deployed at {address}")
    print(f"Besu chain {chain_id} · latest block {block_number}")
    for result in results:
        print(f"OK · {result}")
    try:
        validators = rpc.call("qbft_getValidatorsByBlockNumber", ["latest"])
        print(f"QBFT validators: {len(validators)} online-set member(s)")
    except (RuntimeError, TypeError):
        print("QBFT validator details are not available on this RPC endpoint.")
    return results


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--rpc", default="http://127.0.0.1:8545")
    parser.add_argument("--manifest", type=Path, default=DEFAULT_MANIFEST)
    parser.add_argument("--timeout", type=float, default=4.0)
    args = parser.parse_args()
    try:
        manifest = load_manifest(args.manifest)
        check_contracts(JsonRpc(args.rpc, args.timeout), manifest)
    except (FileNotFoundError, ValueError, RuntimeError, URLError, TimeoutError) as error:
        parser.exit(1, f"Contract deployment check failed: {error}\n")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
