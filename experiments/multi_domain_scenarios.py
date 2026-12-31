"""Small, deterministic study cases for the four Civitas urban domains.

These examples classify data locally for discussion. They do not sign events,
write to the API, or submit transactions to Besu.
"""

from __future__ import annotations

import json
from dataclasses import asdict, dataclass


@dataclass(frozen=True)
class Scenario:
    domain: str
    asset_id: str
    payload: dict[str, float | int | str]
    expected_criticality: str
    reason: str


SCENARIOS = (
    Scenario("mobilite", "MOB-008", {"vehicles_per_hour": 650, "average_speed_kmh": 22}, "sensible", "volume dense et vitesse réduite"),
    Scenario("energie", "ENE-004", {"consumption_kwh": 450, "usual_consumption_kwh": 120, "voltage": 220}, "critique", "hausse de consommation supérieure à 200 %"),
    Scenario("environnement", "ENV-006", {"pollution_index": 42, "pm25_ugm3": 8.4, "temperature_c": 24}, "routine", "mesure dans la plage de référence"),
    Scenario("securite", "SEC-012", {"severity": "critical", "report_type": "incident", "incident_count": 1}, "critique", "incident de sécurité déclaré critique"),
)


def classify(scenario: Scenario) -> str:
    """Return a simple study-case label, not the backend consensus decision."""
    payload = scenario.payload
    if scenario.domain == "mobilite":
        volume = float(payload.get("vehicles_per_hour", 0))
        speed = float(payload.get("average_speed_kmh", 100))
        if volume >= 900 or (volume >= 600 and speed < 25):
            return "critique" if volume >= 900 else "sensible"
        return "routine"
    if scenario.domain == "energie":
        baseline = max(float(payload.get("usual_consumption_kwh", 0)), 0.01)
        change = (float(payload.get("consumption_kwh", 0)) - baseline) / baseline * 100
        return "critique" if change >= 200 else "sensible" if change >= 50 else "routine"
    if scenario.domain == "environnement":
        pm25 = float(payload.get("pm25_ugm3", 0))
        index = float(payload.get("pollution_index", 0))
        return "critique" if pm25 >= 100 or index >= 200 else "sensible" if pm25 >= 35 or index >= 100 else "routine"
    if scenario.domain == "securite":
        severity = str(payload.get("severity", "normal")).lower()
        return "critique" if severity in {"critical", "critique"} else "sensible" if severity in {"high", "élevée"} else "routine"
    raise ValueError(f"Domaine inconnu : {scenario.domain}")


def main() -> None:
    results = []
    for scenario in SCENARIOS:
        actual = classify(scenario)
        results.append({**asdict(scenario), "classified_criticality": actual, "matches_expected": actual == scenario.expected_criticality})
    print(json.dumps(results, indent=2, ensure_ascii=False))


if __name__ == "__main__":
    main()
