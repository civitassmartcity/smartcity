"""Application validation choices layered above Besu QBFT."""

import json
from dataclasses import dataclass

from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

from app.domain import POLICIES
from app.schemas import SensorEvent


@dataclass(frozen=True)
class Decision:
    policy: str
    approvals_required: int


def select_policy(event: SensorEvent, certified_operator: bool = False) -> Decision:
    if event.domain == "securite" or event.criticality == "critique":
        return Decision(POLICIES["critique"], 3)
    if event.criticality == "sensible":
        return Decision(POLICIES["sensible"], 2)
    if event.actor_type == "operator" and certified_operator:
        return Decision("PoA certified operator", 0)
    return Decision(POLICIES["routine"], 1)


def event_digest(event: SensorEvent) -> str:
    body = event.model_dump(mode="json", exclude={"signature", "approvals"})
    canonical = json.dumps(body, sort_keys=True, separators=(",", ":"))
    return Web3.keccak(text=f"CIVITAS-EVENT-V1:{canonical}").hex()


def recover_signer(digest: str, signature: str) -> str:
    signer = Account.recover_message(encode_defunct(hexstr=digest), signature=signature)
    return Web3.to_checksum_address(signer)


def verify_actor_signature(event: SensorEvent) -> bool:
    return recover_signer(event_digest(event), event.signature) == Web3.to_checksum_address(
        event.actor_address
    )
