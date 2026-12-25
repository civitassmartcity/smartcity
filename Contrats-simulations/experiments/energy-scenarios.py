"""Small energy anomaly input used by the member 4 case study."""

BASELINE_KWH = 120


def reading(consumption_kwh: float) -> dict[str, object]:
    change = (consumption_kwh - BASELINE_KWH) / BASELINE_KWH * 100
    return {
        "consumption_kwh": consumption_kwh,
        "usual_consumption_kwh": BASELINE_KWH,
        "change_percent": round(change, 1),
        "criticality": "sensible" if change >= 100 else "routine",
    }


if __name__ == "__main__":
    print(reading(450))
