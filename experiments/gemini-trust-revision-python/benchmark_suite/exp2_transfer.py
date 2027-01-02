"""Experiment 2: Few-Shot Transfer Under Distribution Shift.

Structured symbol-to-action causal task with 3 binary latent features (8 states)
mapping to 4 actions. Compares on Environment B after training on Environment A:
  - shift_a_surface_skin: surface symbols permuted per slot; causal rule preserved
  - shift_b_single_rule_flip: surface symbols preserved; one causal rule inverted

Models compared on identical seeds and feedback streams:
  - from_scratch: fresh tabular learner on Env B
  - naive_transfer: keeps Env A's flat (surface -> action) table, updates on errors
  - structure_transfer: factorizes surface symbol binding from causal rule table,
    testing consistent re-bindings before making targeted rule updates
"""

from __future__ import annotations

from itertools import product
from typing import Dict, List, Optional, Sequence, Tuple

from .stats_utils import make_rng, summarize_with_ci95

LATENT_STATES: Tuple[Tuple[int, int, int], ...] = tuple(product((0, 1), repeat=3))
ALL_BINDINGS: Tuple[Tuple[int, int, int], ...] = tuple(product((0, 1), repeat=3))
NUM_ACTIONS = 4


def base_causal_rule(latent: Tuple[int, int, int]) -> int:
    """Canonical Env A causal rule mapping (x, y, z) -> action in {0,1,2,3}."""
    x, y, z = latent
    action = 2 * x + y
    if z == 1:
        # Context modifier swaps action 0 <-> 1
        if action == 0:
            return 1
        if action == 1:
            return 0
    return action


def build_rule_table(single_rule_flip: bool = False) -> Dict[Tuple[int, int, int], int]:
    """Build latent -> action ground-truth rule table."""
    table = {s: base_causal_rule(s) for s in LATENT_STATES}
    if single_rule_flip:
        # Flip one causal branch: when z == 1 and x == 1, invert y effect (2 <-> 3)
        table[(1, 0, 1)] = 3
        table[(1, 1, 1)] = 2
    return table


def make_env_mapping(
    rng,
    surface_shift: bool = False,
    prev_skin: Optional[Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]]] = None,
) -> Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]]:
    """Create surface token pairs for each latent axis (slot 0, 1, 2)."""
    base_vocab = (
        ("red", "blue"),
        ("circle", "square"),
        ("solid", "dashed"),
    )
    if not surface_shift or prev_skin is None:
        return base_vocab

    # Flip bit-to-label polarity on at least 2 axes so surface shift is substantial
    while True:
        new_skin = []
        flips = 0
        for a, b in prev_skin:
            if rng.random() < 0.75:
                new_skin.append((b, a))
                flips += 1
            else:
                new_skin.append((a, b))
        if flips >= 2:
            return (new_skin[0], new_skin[1], new_skin[2])


def encode_obs(
    latent: Tuple[int, int, int],
    skin: Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]],
) -> Tuple[str, str, str]:
    """Encode latent state into surface symbols using skin mapping."""
    return (
        skin[0][latent[0]],
        skin[1][latent[1]],
        skin[2][latent[2]],
    )


def evaluate_table_accuracy(
    predict_fn,
    skin: Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]],
    rule_table: Dict[Tuple[int, int, int], int],
) -> float:
    """Exact accuracy across all 8 latent states of an environment."""
    correct = 0
    for latent in LATENT_STATES:
        obs = encode_obs(latent, skin)
        if predict_fn(obs) == rule_table[latent]:
            correct += 1
    return correct / len(LATENT_STATES)


class FromScratchLearner:
    """Flat tabular lookup learner initialized empty on Env B."""

    def __init__(self, default_action: int = 0) -> None:
        self.table: Dict[Tuple[str, str, str], int] = {}
        self.default_action = default_action

    def predict(self, obs: Tuple[str, str, str]) -> int:
        return self.table.get(obs, self.default_action)

    def update(self, obs: Tuple[str, str, str], action: int) -> None:
        self.table[obs] = action


class NaiveTransferLearner:
    """Carries over Env A's flat (surface -> action) table verbatim and updates on feedback."""

    def __init__(self, env_a_table: Dict[Tuple[str, str, str], int]) -> None:
        self.table: Dict[Tuple[str, str, str], int] = dict(env_a_table)

    def predict(self, obs: Tuple[str, str, str]) -> int:
        return self.table.get(obs, 0)

    def update(self, obs: Tuple[str, str, str], action: int) -> None:
        self.table[obs] = action


class StructureTransferLearner:
    """Factorizes surface symbol binding from learned causal rule table.

    During adaptation on Env B:
      1. Maintains candidate bit-polarity re-bindings of the Env A surface vocabulary.
      2. As long as at least one re-binding matches all observed Env B feedback under
         Env A's causal rule, selects a consistent re-binding (zero rule distortion).
      3. If no re-binding explains all feedback (genuine causal rule flip), retains
         the highest-agreement binding and updates only the mismatched latent rule entries.
    """

    def __init__(
        self,
        env_a_skin: Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]],
        env_a_rule: Dict[Tuple[int, int, int], int],
    ) -> None:
        self.env_a_skin = env_a_skin
        self.base_rule = dict(env_a_rule)
        self.rule_overrides: Dict[Tuple[int, int, int], int] = {}
        self.binding: Tuple[int, int, int] = (0, 0, 0)
        self.history: List[Tuple[Tuple[str, str, str], int]] = []

    def _decode(
        self,
        obs: Tuple[str, str, str],
        binding: Tuple[int, int, int],
    ) -> Tuple[int, int, int]:
        bits = []
        for idx, token in enumerate(obs):
            raw_bit = 0 if token == self.env_a_skin[idx][0] else 1
            bits.append(raw_bit ^ binding[idx])
        return (bits[0], bits[1], bits[2])

    def predict(self, obs: Tuple[str, str, str]) -> int:
        latent = self._decode(obs, self.binding)
        if latent in self.rule_overrides:
            return self.rule_overrides[latent]
        return self.base_rule[latent]

    def update(self, obs: Tuple[str, str, str], action: int) -> None:
        self.history.append((obs, action))

        # Score every candidate binding against observed Env B feedback using Env A's rule
        best_binding = self.binding
        best_score = -1
        for cand in ALL_BINDINGS:
            score = 0
            for h_obs, h_act in self.history:
                lat = self._decode(h_obs, cand)
                if self.base_rule[lat] == h_act:
                    score += 1
            # Tie-break toward keeping the current binding (parsimony)
            if score > best_score or (score == best_score and cand == self.binding):
                best_score = score
                best_binding = cand

        if best_score == len(self.history):
            # A pure surface re-binding fully explains all Env B evidence
            self.binding = best_binding
            self.rule_overrides.clear()
        else:
            # Causal rule mismatch detected: keep best-supported binding and patch only mismatches
            self.binding = best_binding
            self.rule_overrides.clear()
            for h_obs, h_act in self.history:
                lat = self._decode(h_obs, self.binding)
                if self.base_rule[lat] != h_act:
                    self.rule_overrides[lat] = h_act


def _build_env_a_flat_table(
    skin_a: Tuple[Tuple[str, str], Tuple[str, str], Tuple[str, str]],
    rule_a: Dict[Tuple[int, int, int], int],
) -> Dict[Tuple[str, str, str], int]:
    """Fully learned Env A flat lookup table (assuming Env A converged)."""
    return {encode_obs(lat, skin_a): act for lat, act in rule_a.items()}


def run_seed(
    seed: int,
    shift_type: str,
    num_shots: int = 40,
    recovery_threshold: float = 0.80,
) -> dict:
    """Execute one seed of Experiment 2 for a given shift type."""
    if shift_type not in ("surface_skin", "single_rule_flip"):
        raise ValueError(f"Unknown shift_type: {shift_type}")

    env_rng = make_rng(seed, f"exp2_env_{shift_type}")
    stream_rng = make_rng(seed, f"exp2_stream_{shift_type}")

    skin_a = make_env_mapping(env_rng, surface_shift=False)
    rule_a = build_rule_table(single_rule_flip=False)

    if shift_type == "surface_skin":
        skin_b = make_env_mapping(env_rng, surface_shift=True, prev_skin=skin_a)
        rule_b = build_rule_table(single_rule_flip=False)
    else:
        skin_b = skin_a
        rule_b = build_rule_table(single_rule_flip=True)

    # Fresh learner instances per seed
    env_a_flat = _build_env_a_flat_table(skin_a, rule_a)
    learners = {
        "from_scratch": FromScratchLearner(),
        "naive_transfer": NaiveTransferLearner(env_a_flat),
        "structure_transfer": StructureTransferLearner(skin_a, rule_a),
    }

    # Generate balanced random feedback stream on Env B (cycled permutations)
    stream: List[Tuple[Tuple[str, str, str], int]] = []
    while len(stream) < num_shots:
        block = list(LATENT_STATES)
        stream_rng.shuffle(block)
        for lat in block:
            if len(stream) < num_shots:
                stream.append((encode_obs(lat, skin_b), rule_b[lat]))

    metrics: Dict[str, dict] = {}
    for name, learner in learners.items():
        init_acc = evaluate_table_accuracy(learner.predict, skin_b, rule_b)
        shots_to_80: Optional[int] = 0 if init_acc >= recovery_threshold else None
        acc_curve = [init_acc]

        for step, (obs, act) in enumerate(stream, start=1):
            learner.update(obs, act)
            acc = evaluate_table_accuracy(learner.predict, skin_b, rule_b)
            acc_curve.append(acc)
            if shots_to_80 is None and acc >= recovery_threshold:
                shots_to_80 = step

        final_acc = acc_curve[-1]
        metrics[name] = {
            "initial_accuracy": init_acc,
            "final_accuracy": final_acc,
            "shots_to_80": shots_to_80 if shots_to_80 is not None else num_shots,
            "reached_80": shots_to_80 is not None,
        }

    return {
        "seed": seed,
        "shift_type": shift_type,
        "metrics": metrics,
    }


def run_benchmark(
    seeds: Sequence[int],
    num_shots: int = 40,
    recovery_threshold: float = 0.80,
) -> dict:
    """Run Experiment 2 across both shift types and all seeds."""
    results = {}
    for shift_type in ("surface_skin", "single_rule_flip"):
        per_seed = [
            run_seed(
                seed=s,
                shift_type=shift_type,
                num_shots=num_shots,
                recovery_threshold=recovery_threshold,
            )
            for s in seeds
        ]
        summary = {}
        for name in ("from_scratch", "naive_transfer", "structure_transfer"):
            summary[name] = {
                "initial_accuracy": summarize_with_ci95([r["metrics"][name]["initial_accuracy"] for r in per_seed]),
                "final_accuracy": summarize_with_ci95([r["metrics"][name]["final_accuracy"] for r in per_seed]),
                "shots_to_80": summarize_with_ci95([float(r["metrics"][name]["shots_to_80"]) for r in per_seed]),
                "reached_80_rate": summarize_with_ci95(
                    [1.0 if r["metrics"][name]["reached_80"] else 0.0 for r in per_seed]
                ),
            }
        results[shift_type] = summary

    return {
        "experiment": "exp2_few_shot_transfer",
        "config": {
            "num_seeds": len(seeds),
            "seeds": list(seeds),
            "num_shots": num_shots,
            "recovery_threshold": recovery_threshold,
            "num_latent_states": len(LATENT_STATES),
            "num_actions": NUM_ACTIONS,
        },
        "results": results,
    }
