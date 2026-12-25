from dataclasses import dataclass

from app.domain import POLICIES
from app.schemas import UrbanEvent


@dataclass(frozen=True)
class Decision:
    policy: str
    approvals_required: int


def select_policy(event: UrbanEvent, certified_operator: bool = False) -> Decision:
    """Select an application policy; Besu validators still run QBFT."""
    if event.criticality == "critique":
        return Decision(POLICIES["critique"], 3)
    if event.criticality == "sensible":
        return Decision(POLICIES["sensible"], 2)
    if certified_operator:
        return Decision("proof-of-authority", 0)
    return Decision(POLICIES["routine"], 1)
