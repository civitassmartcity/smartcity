import unittest
from datetime import datetime, timedelta, timezone

from fastapi import HTTPException

from app.domain import DOMAINS
from app.reputation import score
from app.routes.events import (
    approval_threshold,
    citizen_reward,
    data_quality_score,
    validate_freshness,
    validate_sensor_payload,
)


class DomainDataQualityTests(unittest.TestCase):
    def test_each_domain_has_a_recognized_measurement_field(self):
        payloads = {
            "mobilite": {"vehicles_per_hour": 650},
            "energie": {"consumption_kwh": 450},
            "securite": {"severity": "critical"},
            "environnement": {"pollution_index": 42},
        }
        self.assertEqual(set(payloads), set(DOMAINS))
        for domain, payload in payloads.items():
            with self.subTest(domain=domain):
                self.assertGreaterEqual(data_quality_score(domain, payload, 10), 80)

    def test_irrelevant_payload_does_not_get_full_domain_coverage(self):
        relevant = data_quality_score("energie", {"consumption_kwh": 120}, 10)
        irrelevant = data_quality_score("energie", {"comment": "high"}, 10)
        self.assertGreater(relevant, irrelevant)

    def test_stale_data_lowers_quality(self):
        fresh = data_quality_score("environnement", {"pm25_ugm3": 8.4}, 10)
        stale = data_quality_score("environnement", {"pm25_ugm3": 8.4}, 240)
        self.assertGreater(fresh, stale)


class SensorInputSafetyTests(unittest.TestCase):
    def test_valid_city_measurements_are_accepted(self):
        validate_sensor_payload(
            {
                "vehicles_per_hour": 650,
                "consumption_kwh": 450,
                "pollution_index": 42,
                "voltage": 220,
            }
        )

    def test_out_of_range_values_are_rejected(self):
        with self.assertRaises(HTTPException) as caught:
            validate_sensor_payload({"vehicles_per_hour": 20_001})
        self.assertEqual(caught.exception.status_code, 422)

    def test_negative_sensor_value_is_rejected(self):
        with self.assertRaises(HTTPException):
            validate_sensor_payload({"pm25_ugm3": -1})

    def test_boolean_is_not_accepted_as_a_numeric_measurement(self):
        with self.assertRaises(HTTPException):
            validate_sensor_payload({"consumption_kwh": True})

    def test_nan_and_infinity_are_rejected(self):
        for value in (float("nan"), float("inf")):
            with self.subTest(value=value):
                with self.assertRaises(HTTPException):
                    validate_sensor_payload({"consumption_kwh": value})

    def test_old_and_future_timestamps_are_rejected(self):
        old = datetime.now(timezone.utc) - timedelta(seconds=301)
        future = datetime.now(timezone.utc) + timedelta(seconds=31)
        with self.assertRaises(HTTPException):
            validate_freshness(old)
        with self.assertRaises(HTTPException):
            validate_freshness(future)


class CivicTokenAndReputationTests(unittest.TestCase):
    def test_only_a_qualified_citizen_contribution_receives_five_civ(self):
        self.assertEqual(citizen_reward("citizen", 80), 5)
        self.assertEqual(citizen_reward("citizen", 79.9), 0)
        self.assertEqual(citizen_reward("operator", 100), 0)
        self.assertEqual(citizen_reward("sensor", 100), 0)

    def test_critical_four_validator_event_requires_three_approvals(self):
        self.assertEqual(approval_threshold("BFT critical quorum 2f+1", 4), 3)

    def test_sensitive_four_validator_event_requires_two_approvals(self):
        self.assertEqual(approval_threshold("BFT sensitive quorum f+1", 4), 2)

    def test_reputation_uses_role_specific_weights_and_bounds(self):
        sensor = score("sensor", 100, 0, 100, 0)
        citizen = score("citizen", 100, 0, 100, 0)
        self.assertNotEqual(sensor, citizen)
        self.assertEqual(score("operator", 120, -10, 50, 50), 52.5)


if __name__ == "__main__":
    unittest.main()
