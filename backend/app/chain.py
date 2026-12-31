"""Optional Besu writer. It never reads validator node keys."""

import os
from threading import Lock

from eth_account import Account
from web3 import Web3

DECISION_ABI = [
    {
        "inputs": [
            {"name": "eventHash", "type": "bytes32"},
            {"name": "domain", "type": "bytes32"},
            {"name": "policy", "type": "bytes32"},
            {"name": "actor", "type": "address"},
            {"name": "criticality", "type": "uint8"},
        ],
        "name": "recordDecision",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"name": "eventHash", "type": "bytes32"}],
        "name": "decisions",
        "outputs": [
            {"name": "domain", "type": "bytes32"},
            {"name": "policy", "type": "bytes32"},
            {"name": "actor", "type": "address"},
            {"name": "recordedAt", "type": "uint64"},
            {"name": "criticality", "type": "uint8"},
        ],
        "stateMutability": "view",
        "type": "function",
    },
]
TOKEN_ABI = [
    {
        "inputs": [
            {"name": "citizen", "type": "address"},
            {"name": "amount", "type": "uint256"},
            {"name": "evidence", "type": "bytes32"},
        ],
        "name": "reward",
        "outputs": [],
        "stateMutability": "nonpayable",
        "type": "function",
    },
    {
        "inputs": [{"name": "evidence", "type": "bytes32"}],
        "name": "rewardedEvidence",
        "outputs": [{"name": "", "type": "bool"}],
        "stateMutability": "view",
        "type": "function",
    },
]
ASSET_ABI = [
    {
        "inputs": [],
        "name": "nextTokenId",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"name": "tokenId", "type": "uint256"}],
        "name": "ownerOf",
        "outputs": [{"name": "", "type": "address"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"name": "tokenId", "type": "uint256"}],
        "name": "assetReference",
        "outputs": [{"name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [{"name": "tokenId", "type": "uint256"}],
        "name": "twinState",
        "outputs": [{"name": "", "type": "bytes32"}],
        "stateMutability": "view",
        "type": "function",
    },
]
TOKEN_STATUS_ABI = [
    {
        "inputs": [{"name": "account", "type": "address"}],
        "name": "balanceOf",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "totalSupply",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "maxSupply",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "decimals",
        "outputs": [{"name": "", "type": "uint8"}],
        "stateMutability": "view",
        "type": "function",
    },
    {
        "inputs": [],
        "name": "symbol",
        "outputs": [{"name": "", "type": "string"}],
        "stateMutability": "view",
        "type": "function",
    },
]
GOVERNANCE_ABI = [
    {
        "inputs": [], "name": "proposalCount",
        "outputs": [{"name": "", "type": "uint256"}],
        "stateMutability": "view", "type": "function",
    },
    {
        "inputs": [], "name": "quorumWeight",
        "outputs": [{"name": "", "type": "uint32"}],
        "stateMutability": "view", "type": "function",
    },
    {
        "inputs": [{"name": "id", "type": "uint256"}], "name": "proposals",
        "outputs": [
            {"name": "decisionHash", "type": "bytes32"},
            {"name": "deadline", "type": "uint64"},
            {"name": "yesWeight", "type": "uint32"},
            {"name": "noWeight", "type": "uint32"},
            {"name": "finalized", "type": "bool"},
            {"name": "approved", "type": "bool"},
        ],
        "stateMutability": "view", "type": "function",
    },
]
_transaction_lock = Lock()


def _send(web3, account, function):
    with _transaction_lock:
        transaction = function.build_transaction(
            {
                "from": account.address,
                "nonce": web3.eth.get_transaction_count(account.address),
                "chainId": web3.eth.chain_id,
                "gas": 250_000,
                "gasPrice": web3.eth.gas_price,
            }
        )
        signed = Account.sign_transaction(transaction, account.key)
        transaction_hash = web3.eth.send_raw_transaction(signed.raw_transaction)
        receipt = web3.eth.wait_for_transaction_receipt(transaction_hash, timeout=60)
        if receipt.status != 1:
            raise RuntimeError(f"Besu transaction failed: {transaction_hash.hex()}")
        return transaction_hash.hex()


def write_event(record: dict) -> dict:
    private_key = os.getenv("BESU_SIGNER_PRIVATE_KEY")
    log_address = os.getenv("DECISION_LOG_ADDRESS")
    if not private_key or not log_address:
        return {"status": "pending_configuration", "tx_hash": None}

    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 10}))
    if not web3.is_connected():
        return {"status": "pending_rpc", "tx_hash": None}

    account = Account.from_key(private_key)
    contract = web3.eth.contract(address=Web3.to_checksum_address(log_address), abi=DECISION_ABI)
    event_hash = bytes.fromhex(record["decision_hash"].removeprefix("0x"))
    existing = contract.functions.decisions(event_hash).call()
    if existing[3] == 0:
        transaction_hash = _send(
            web3,
            account,
            contract.functions.recordDecision(
                event_hash,
                Web3.keccak(text=record["domain"]),
                Web3.keccak(text=record["consensus"]),
                Web3.to_checksum_address(record["actor_address"]),
                {"routine": 0, "sensible": 1, "critique": 2}[record["criticality"]],
            ),
        )
    else:
        transaction_hash = None

    reward = int(record.get("reward_civ", 0))
    token_address = os.getenv("CIVITAS_TOKEN_ADDRESS")
    if reward and token_address:
        token = web3.eth.contract(address=Web3.to_checksum_address(token_address), abi=TOKEN_ABI)
        try:
            already_rewarded = token.functions.rewardedEvidence(event_hash).call()
        except Exception as error:
            raise RuntimeError(
                "CivitasToken must be redeployed with rewardedEvidence before automatic reward retries."
            ) from error
        reward_hash = None
        if not already_rewarded:
            reward_hash = _send(
                web3,
                account,
                token.functions.reward(
                    Web3.to_checksum_address(record["actor_address"]),
                    reward * 10**18,
                    event_hash,
                ),
            )
        return {"status": "confirmed", "tx_hash": transaction_hash or reward_hash}
    if reward:
        return {"status": "reward_pending_configuration", "tx_hash": transaction_hash}
    return {"status": "confirmed", "tx_hash": transaction_hash}


def read_urban_assets() -> list[dict]:
    """Read minted ERC-721 assets and twin-state hashes from Besu."""
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    asset_address = os.getenv("URBAN_ASSET_ADDRESS")
    if not asset_address:
        return []
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 5}))
    if not web3.is_connected():
        raise RuntimeError("Besu RPC is unavailable.")
    contract = web3.eth.contract(
        address=Web3.to_checksum_address(asset_address), abi=ASSET_ABI
    )
    next_token_id = contract.functions.nextTokenId().call()
    assets = []
    for token_id in range(1, next_token_id):
        reference = contract.functions.assetReference(token_id).call()
        assets.append(
            {
                "token_id": token_id,
                "asset_id": reference.rsplit("/", 1)[-1],
                "reference_uri": reference,
                "twin_state_hash": contract.functions.twinState(token_id).call().hex(),
                "owner": contract.functions.ownerOf(token_id).call(),
                "token_standard": "ERC-721",
                "status": "on-chain",
            }
        )
    return assets


def read_token_metrics() -> dict | None:
    token_address = os.getenv("CIVITAS_TOKEN_ADDRESS")
    if not token_address:
        return None
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 5}))
    if not web3.is_connected():
        raise RuntimeError("Besu RPC is unavailable.")
    token = web3.eth.contract(address=Web3.to_checksum_address(token_address), abi=TOKEN_STATUS_ABI)
    decimals = token.functions.decimals().call()
    scale = 10**decimals
    return {
        "symbol": token.functions.symbol().call(),
        "decimals": decimals,
        "total_supply": token.functions.totalSupply().call() / scale,
        "max_supply": token.functions.maxSupply().call() / scale,
    }


def read_token_balance(address: str) -> dict:
    token_address = os.getenv("CIVITAS_TOKEN_ADDRESS")
    if not token_address:
        raise RuntimeError("CIVITAS_TOKEN_ADDRESS is not configured.")
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 5}))
    if not web3.is_connected():
        raise RuntimeError("Besu RPC is unavailable.")
    account = Web3.to_checksum_address(address)
    token = web3.eth.contract(address=Web3.to_checksum_address(token_address), abi=TOKEN_STATUS_ABI)
    decimals = token.functions.decimals().call()
    return {
        "address": account,
        "symbol": token.functions.symbol().call(),
        "decimals": decimals,
        "balance": token.functions.balanceOf(account).call() / 10**decimals,
    }


def read_governance() -> dict:
    governance_address = os.getenv("GOVERNANCE_ADDRESS")
    if not governance_address:
        raise RuntimeError("GOVERNANCE_ADDRESS is not configured.")
    rpc_url = os.getenv("BESU_RPC_URL", "http://127.0.0.1:8545")
    web3 = Web3(Web3.HTTPProvider(rpc_url, request_kwargs={"timeout": 5}))
    if not web3.is_connected():
        raise RuntimeError("Besu RPC is unavailable.")
    contract = web3.eth.contract(
        address=Web3.to_checksum_address(governance_address), abi=GOVERNANCE_ABI
    )
    count = contract.functions.proposalCount().call()
    quorum = contract.functions.quorumWeight().call()
    proposals = []
    for proposal_id in range(1, count + 1):
        decision, deadline, yes, no, finalized, approved = contract.functions.proposals(proposal_id).call()
        proposals.append(
            {
                "id": proposal_id,
                "decision_hash": decision.hex(),
                "deadline": deadline,
                "yes_weight": yes,
                "no_weight": no,
                "quorum_weight": quorum,
                "finalized": finalized,
                "approved": approved,
            }
        )
    return {
        "contract_address": Web3.to_checksum_address(governance_address),
        "quorum_weight": quorum,
        "proposal_count": count,
        "proposals": proposals,
    }
