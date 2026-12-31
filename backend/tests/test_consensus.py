import unittest
from datetime import datetime, timezone
from unittest.mock import patch

from eth_account import Account
from eth_account.messages import encode_defunct
from web3 import Web3

from app.consensus import consensus_plan, event_digest, validate_approvals
from app.routes.events import data_quality_score
from app.schemas import SensorEvent, ValidatorApproval


def build_event(domain="mobilite", criticality="routine", nonce=0):
    actor = Account.create()
    event = SensorEvent(
        domain=domain,
        actor_id="sensor-test-1",
        actor_type="sensor",
        asset_id="MOB-008",
        payload={"vehicles_per_hour": 500},
        observed_at=datetime.now(timezone.utc),
        nonce=nonce,
        actor_address=actor.address,
        signature="0x" + "00" * 65,
        criticality=criticality,
    )
    return event, actor


def sign(private_key, digest):
    signature = Account.sign_message(encode_defunct(hexstr=digest), private_key).signature.hex()
    return f"0x{signature}"


class AdaptiveConsensusTests(unittest.TestCase):
    def setUp(self):
        self.validators = [Account.create() for _ in range(4)]
        self.weights = {item.address: 1 for item in self.validators}
        self.weights[self.validators[0].address] = 2
        self.weights = {Web3.to_checksum_address(k): v for k, v in self.weights.items()}
        self.validator_patch = patch("app.consensus.validator_weights", return_value=self.weights)
        self.operator_patch = patch(
            "app.consensus.registered_actor",
            return_value=(Web3.keccak(text="sensor-test-1").hex(), 0, False, True),
        )
        self.validator_patch.start()
        self.operator_patch.start()
        self.addCleanup(self.validator_patch.stop)
        self.addCleanup(self.operator_patch.stop)

    def submit(self, event, actor, approvers):
        digest = event_digest(event)
        signed_event = event.model_copy(update={"signature": sign(actor.key, digest)})
        approvals = [
            ValidatorApproval(validator=validator.address, signature=sign(validator.key, digest))
            for validator in approvers
        ]
        return signed_event.model_copy(update={"approvals": approvals})

    def test_routine_uses_weighted_round_robin_approver(self):
        event, actor = build_event(nonce=0)
        _, required, _ = consensus_plan(event)
        approver = next(item for item in self.validators if item.address.lower() == required[0].lower())
        decision = validate_approvals(self.submit(event, actor, [approver]))
        self.assertEqual(decision.policy, "Weighted round-robin")

    def test_critical_event_requires_three_distinct_validator_approvals(self):
        event, actor = build_event(domain="securite", criticality="critique")
        _, required, _ = consensus_plan(event)
        selected = [next(item for item in self.validators if item.address.lower() == address.lower()) for address in required]
        self.assertEqual(len(required), 4)
        with self.assertRaisesRegex(ValueError, "Missing validator quorum"):
            validate_approvals(self.submit(event, actor, selected[:2]))
        self.assertEqual(validate_approvals(self.submit(event, actor, selected[1:])).policy, "BFT critical quorum 2f+1")

    def test_certified_operator_requires_its_actor_signature_only(self):
        event, actor = build_event()
        event = event.model_copy(update={"actor_id": "operator-test-1", "actor_type": "operator"})
        self.operator_patch.stop()
        with patch("app.consensus.registered_actor", return_value=(Web3.keccak(text="operator-test-1").hex(), 1, True, True)):
            signed = self.submit(event, actor, [])
            policy, required, _ = consensus_plan(signed)
            self.assertEqual(policy, "PoA certified operator")
            self.assertEqual(required, ())
            self.assertEqual(validate_approvals(signed).policy, policy)
        self.operator_patch.start()

    def test_security_escalation_takes_precedence_over_operator_poa(self):
        event, _ = build_event(domain="securite")
        event = event.model_copy(update={"actor_id": "operator-test-1", "actor_type": "operator"})
        with patch(
            "app.consensus.registered_actor",
            return_value=(Web3.keccak(text="operator-test-1").hex(), 1, True, True),
        ):
            policy, required, _ = consensus_plan(event)
        self.assertEqual(policy, "BFT critical quorum 2f+1")
        self.assertEqual(len(required), 4)

    def test_actor_cannot_change_signed_sensor_data(self):
        event, actor = build_event()
        signed = self.submit(event, actor, [])
        altered = signed.model_copy(update={"payload": {"vehicles_per_hour": 900}})
        with self.assertRaisesRegex(ValueError, "signature"):
            validate_approvals(altered)


class ContributionQualityTests(unittest.TestCase):
    def test_fresh_domain_measurement_earns_full_quality_score(self):
        score = data_quality_score("mobilite", {"vehicles_per_hour": 500}, 12)
        self.assertEqual(score, 100)

    def test_missing_domain_measurement_does_not_reach_reward_threshold(self):
        score = data_quality_score("mobilite", {"comment": "traffic was slow"}, 12)
        self.assertLess(score, 80)

    def test_old_measurement_has_lower_quality_score(self):
        score = data_quality_score("environnement", {"pollution_index": 40}, 240)
        self.assertEqual(score, 70)


if __name__ == "__main__":
    unittest.main()
