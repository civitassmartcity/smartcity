from typing import Literal

from pydantic import BaseModel, Field


class UrbanEvent(BaseModel):
    actor_id: str = Field(min_length=3)
    domain: Literal["mobilite", "energie", "securite", "environnement"]
    asset_id: str = Field(min_length=3)
    criticality: Literal["routine", "sensible", "critique"] = "routine"
    payload: dict[str, object]
    observed_at: str
    nonce: int = 0
