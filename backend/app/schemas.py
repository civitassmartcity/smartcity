from datetime import datetime
from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ValidatorApproval(BaseModel):
    validator: str = Field(pattern=r"^0x[a-fA-F0-9]{40}$")
    signature: str = Field(min_length=132, max_length=132)

    @field_validator("signature", mode="before")
    @classmethod
    def normalize_signature_prefix(cls, value):
        if isinstance(value, str) and not value.startswith("0x"):
            return f"0x{value}"
        return value


class SensorEvent(BaseModel):
    domain: str
    actor_id: str = Field(min_length=3, max_length=96)
    actor_type: Literal["sensor", "operator", "citizen"]
    asset_id: str = Field(min_length=3, max_length=96)
    payload: dict
    observed_at: datetime
    nonce: int = Field(ge=0)
    actor_address: str = Field(pattern=r"^0x[a-fA-F0-9]{40}$")
    signature: str = Field(min_length=132, max_length=132)
    approvals: list[ValidatorApproval] = Field(default_factory=list, max_length=4)
    criticality: Literal["routine", "sensible", "critique"] = "routine"

    @field_validator("signature", mode="before")
    @classmethod
    def normalize_signature_prefix(cls, value):
        if isinstance(value, str) and not value.startswith("0x"):
            return f"0x{value}"
        return value


class AlertInput(BaseModel):
    zone: str = Field(min_length=2, max_length=128)
    severity: Literal["low", "medium", "high", "critical"]
    message: str = Field(min_length=3, max_length=500)
    source_actor: str = Field(min_length=3, max_length=96)
    actor_type: Literal["sensor", "operator", "citizen"]
    actor_address: str = Field(pattern=r"^0x[a-fA-F0-9]{40}$")
    observed_at: datetime
    nonce: int = Field(ge=0)
    signature: str = Field(min_length=132, max_length=132)
    approvals: list[ValidatorApproval] = Field(default_factory=list, max_length=4)
