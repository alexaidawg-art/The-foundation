"""Unit, sanity, and invariant tests (compatible with pytest and python3 -m unittest)."""

from __future__ import annotations

import unittest

from benchmark_suite import exp1_routing, exp2_transfer, exp3_belief_revision, stats_utils


class TestExp1RoutingInvariants(unittest.TestCase):
    def test_bfs_optimal_action_reduces_distance(self) -> None:
        rng = stats_utils.make_rng(42, "test_bfs")
        for _ in range(25):
            inst = exp1_routing.sample_in_dist_instance(rng)
            dist = exp1_routing.bfs_distances(inst.walls, inst.goal)
            opt = exp1_routing.bfs_optimal_actions(inst.walls, inst.start, inst.goal)
            self.assertTrue(len(opt) >= 1)
            deltas = {name: (dr, dc) for name, dr, dc in exp1_routing.ACTIONS}
            for act in opt:
                dr, dc = deltas[act]
                nxt = (inst.start[0] + dr, inst.start[1] + dc)
                self.assertEqual(dist[nxt], dist[inst.start] - 1)

    def test_always_slow_perfect_and_random_compute_matched(self) -> None:
        res = exp1_routing.run_seed(seed=1001, shift_level=0.5, num_train=20, num_test=60)
        slow = res["policies"]["always_slow"]
        fast = res["policies"]["always_fast"]
        gated = res["policies"]["confidence_gated"]
        rand = res["policies"]["random_route"]

        self.assertEqual(slow["accuracy"], 1.0)
        self.assertEqual(slow["cost"], 10.0)
        self.assertEqual(fast["cost"], 1.0)
        # Strictly compute-matched random routing invariant
        self.assertAlmostEqual(gated["cost"], rand["cost"], places=9)
        self.assertAlmostEqual(gated["slow_rate"], rand["slow_rate"], places=9)

    def test_reproducibility_and_no_stale_state(self) -> None:
        r1 = exp1_routing.run_seed(seed=1005, shift_level=0.25, num_train=15, num_test=40)
        # Interleave a completely different seed/shift to catch global mutable state
        _ = exp1_routing.run_seed(seed=2027, shift_level=0.75, num_train=15, num_test=40)
        r2 = exp1_routing.run_seed(seed=1005, shift_level=0.25, num_train=15, num_test=40)
        self.assertEqual(r1, r2)


class TestExp2TransferInvariants(unittest.TestCase):
    def test_surface_shift_preserves_rule_and_flips_labels(self) -> None:
        rng = stats_utils.make_rng(7, "test_skin")
        skin_a = exp2_transfer.make_env_mapping(rng, surface_shift=False)
        skin_b = exp2_transfer.make_env_mapping(rng, surface_shift=True, prev_skin=skin_a)
        self.assertNotEqual(skin_a, skin_b)
        flips = sum(1 for a, b in zip(skin_a, skin_b) if a != b)
        self.assertGreaterEqual(flips, 2)

    def test_single_rule_flip_changes_subset_only(self) -> None:
        rule_a = exp2_transfer.build_rule_table(single_rule_flip=False)
        rule_b = exp2_transfer.build_rule_table(single_rule_flip=True)
        changed = [s for s in exp2_transfer.LATENT_STATES if rule_a[s] != rule_b[s]]
        self.assertEqual(len(changed), 2)

    def test_reproducibility_and_zero_leakage(self) -> None:
        r1 = exp2_transfer.run_seed(seed=1002, shift_type="surface_skin", num_shots=24)
        _ = exp2_transfer.run_seed(seed=1009, shift_type="single_rule_flip", num_shots=24)
        r2 = exp2_transfer.run_seed(seed=1002, shift_type="surface_skin", num_shots=24)
        self.assertEqual(r1, r2)
        # Before feedback, from_scratch cannot know Env B rules perfectly
        self.assertLess(r1["metrics"]["from_scratch"]["initial_accuracy"], 0.8)


class TestExp3BeliefRevisionInvariants(unittest.TestCase):
    def test_stream_flips_and_noise_bounds(self) -> None:
        ts, obs = exp3_belief_revision.generate_stream(seed=1000, noise_rate=0.15, length=1200)
        self.assertEqual(len(ts), 1200)
        self.assertEqual(len(obs), 1200)
        for fp in exp3_belief_revision.DEFAULT_FLIPS:
            self.assertNotEqual(ts[fp - 1], ts[fp])
        emp_noise = sum(1 for a, b in zip(ts, obs) if a != b) / len(ts)
        self.assertGreater(emp_noise, 0.10)
        self.assertLess(emp_noise, 0.20)

    def test_disjoint_validation_seed_check(self) -> None:
        with self.assertRaises(ValueError):
            exp3_belief_revision.run_benchmark(test_seeds=[1000, 1001], val_seeds=[1001, 9000])

    def test_reproducibility_and_causal_fresh_state(self) -> None:
        ts, obs = exp3_belief_revision.generate_stream(seed=1003, noise_rate=0.05)
        e1 = exp3_belief_revision.evaluate_estimator(
            exp3_belief_revision.SurpriseGatedEstimator(threshold=3.5), ts, obs
        )
        e2 = exp3_belief_revision.evaluate_estimator(
            exp3_belief_revision.SurpriseGatedEstimator(threshold=3.5), ts, obs
        )
        self.assertEqual(e1, e2)


if __name__ == "__main__":
    unittest.main()
