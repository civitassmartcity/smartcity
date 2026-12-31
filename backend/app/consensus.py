"""Small EIP-191 approval checker for the city's application-layer consensus."""

import json
import os
from dataclasses import dataclass

from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

from app.schemas import SensorEvent

RPC_URL = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")


@dataclass(frozen=True)
class Decision:
    policy: str
    required: tuple[str, ...]
    digest: str
    approved: tuple[str, ...]
    actor_certified: bool


def event_digest(event: SensorEvent) -> str:
    body = event.model_dump(mode="json", exclude={"signature", "approvals"})
    canonical = json.dumps(body, sort_keys=True, separators=(",", ":"))
    return Web3.keccak(text=f"CIVITAS-EVENT-V1:{canonical}").hex()


def validator_weights() -> dict[str, int]:
    web3 = Web3(Web3.HTTPProvider(RPC_URL, request_kwargs={"timeout": 3}))
    response = web3.provider.make_request("qbft_getValidatorsByBlockNumber", ["latest"])
    if response.get("error") or not response.get("result"):
        raise RuntimeError("Besu did not return the active QBFT validator set.")
    active = {Web3.to_checksum_address(item) for item in response["result"]}

    raw = os.getenv("VALIDATOR_WEIGHTS_JSON")
    if raw:
        values = json.loads(raw)
        configured = {
            Web3.to_checksum_address(address): int(weight)
            for address, weight in values.items()
            if int(weight) > 0
        }
        if set(configured) != active:
            raise RuntimeError("Configured weights must match the active Besu validator set.")
        return configured
    return {address: 1 for address in active}


def registered_actor(address: str) -> tuple[str, int, bool, bool]:
    registry_address = os.getenv("ACTOR_REGISTRY_ADDRESS")
    if not registry_address:
        raise RuntimeError("ACTOR_REGISTRY_ADDRESS is not configured.")
    web3 = Web3(Web3.HTTPProvider(RPC_URL, request_kwargs={"timeout": 3}))
    contract = web3.eth.contract(
        address=Web3.to_checksum_address(registry_address),
        abi=[
            {
                "inputs": [{"name": "account", "type": "address"}],
                "name": "actors",
                "outputs": [
                    {"name": "idHash", "type": "bytes32"},
                    {"name": "role", "type": "uint8"},
                    {"name": "certified", "type": "bool"},
                    {"name": "active", "type": "bool"},
                ],
                "stateMutability": "view",
                "type": "function",
            }
        ],
    )
    actor_id_hash, role, certified, active = contract.functions.actors(
        Web3.to_checksum_address(address)
    ).call()
    return actor_id_hash.hex(), role, certified, active


def recover(digest: str, signature: str) -> str:
    return Web3.to_checksum_address(
        Account.recover_message(encode_defunct(hexstr=digest), signature=signature)
    )


def consensus_plan(event: SensorEvent) -> tuple[str, tuple[str, ...], str]:
    validators = validator_weights()
    digest = event_digest(event)
    actor = Web3.to_checksum_address(event.actor_address)
    actor_id_hash, role, certified, active = registered_actor(actor)
    expected_role = {"sensor": 0, "operator": 1, "citizen": 2}[event.actor_type]
    expected_id_hash = Web3.keccak(text=event.actor_id).hex().removeprefix("0x")
    if not active or role != expected_role or actor_id_hash.lower() != expected_id_hash.lower():
        raise ValueError("Actor is not registered with this identity and role.")

    if event.domain.lower() == "securite" or event.criticality == "critique":
        return "BFT critical quorum 2f+1", tuple(sorted(validators)), digest
    if event.criticality == "sensible":
        return "BFT sensitive quorum f+1", tuple(sorted(validators)), digest

    if event.actor_type == "operator" and certified:
        # The actor's EIP-191 signature is already mandatory for every event.
        # PoA requires no additional validator approval for a certified operator.
        return "PoA certified operator", (), digest

    wheel = [address for address, weight in sorted(validators.items()) for _ in range(weight)]
    required = (wheel[event.nonce % len(wheel)],)
    return "Weighted round-robin", required, digest


def validate_approvals(event: SensorEvent) -> Decision:
    policy, required, digest = consensus_plan(event)
    try:
        actor = recover(digest, event.signature)
    except Exception as error:
        raise ValueError("Invalid actor signature.") from error
    if actor != Web3.to_checksum_address(event.actor_address):
        raise ValueError("Actor signature does not match actor_address.")

    validators = validator_weights()
    approved = set()
    for item in event.approvals:
        try:
            signer = recover(digest, item.signature)
        except Exception as error:
            raise ValueError("Invalid validator signature.") from error
        declared = Web3.to_checksum_address(item.validator)
        if signer != declared or signer not in validators:
            raise ValueError("Approval is not signed by an active Besu validator.")
        approved.add(signer)

    faults = (len(validators) - 1) // 3
    if policy == "BFT critical quorum 2f+1":
        quorum = 2 * faults + 1
        if len(approved) < quorum:
            raise ValueError(f"Missing validator quorum: need {quorum} distinct approvals.")
    elif policy == "BFT sensitive quorum f+1":
        quorum = faults + 1
        if len(approved) < quorum:
            raise ValueError(f"Missing validator quorum: need {quorum} distinct approvals.")
    elif policy != "PoA certified operator" and not set(required).issubset(approved):
        raise ValueError(f"Missing required validator approvals: {', '.join(required)}")

    certified = registered_actor(event.actor_address)[2]
    return Decision(policy, required, digest, tuple(sorted(approved)), certified)
