"""Role-aware reputation score for urban event sources."""
#(reliability, availability, history, certification)
ROLE_WEIGHTS = {
    "sensor": (0.45, 0.30, 0.15, 0.10),
    "operator": (0.30, 0.25, 0.20, 0.25),
    "citizen": (0.50, 0.10, 0.30, 0.10),
}


def score(actor_type: str, reliability: float, availability: float, history: float, certification: float) -> float:
    """Combine four 0-100 facets using the actor type's weights."""
    values = (reliability, availability, history, certification)
    bounded = [max(0.0, min(100.0, value)) for value in values]
    return round(sum(value * weight for value, weight in zip(bounded, ROLE_WEIGHTS[actor_type])), 2)
