"""Experiment 3: Surprise-Gated Belief Revision Under Non-Stationary Noise.

Non-stationary binary prediction stream with stable regimes, rare silent rule flips,
and additive observation noise (label flip rate swept: low=0.05, medium=0.15, high=0.25).

Hyperparameters for ema_filter (alpha) and surprise_gated (cusum_threshold) are tuned
once on a strictly disjoint validation seed set, then frozen for all 20 test seeds.
"""

from __future__ import annotations

from typing import Dict, List, Sequence, Tuple

from .stats_utils import make_rng, summarize_with_ci95

NOISE_LEVELS: Dict[str, float] = {
    "low": 0.05,
    "medium": 0.15,
    "high": 0.25,
}
DEFAULT_LENGTH = 1200
DEFAULT_FLIPS: Tuple[int, ...] = (240, 480, 720, 960)
GRACE_WINDOW = 25
HOLD_CONSECUTIVE = 5


def generate_stream(
    seed: int,
    noise_rate: float,
    length: int = DEFAULT_LENGTH,
    flip_points: Sequence[int] = DEFAULT_FLIPS,
) -> Tuple[List[int], List[int]]:
    """Generate (true_states, noisy_observations) for one binary prediction stream."""
    rng = make_rng(seed, f"exp3_stream_{noise_rate:.3f}")
    flip_set = set(flip_points)
    cur_state = 1
    true_states: List[int] = []
    obs: List[int] = []
    for t in range(length):
        if t in flip_set:
            cur_state = 1 - cur_state
        true_states.append(cur_state)
        flipped = rng.random() < noise_rate
        obs.append(1 - cur_state if flipped else cur_state)
    return true_states, obs


class FixedLREstimator:
    """Constant learning rate delta-rule belief estimator."""

    def __init__(self, lr: float = 0.05) -> None:
        self.lr = lr
        self.belief = 0.5

    def predict(self) -> int:
        return 1 if self.belief >= 0.5 else 0

    def update(self, y: int) -> bool:
        self.belief += self.lr * (y - self.belief)
        return False


class EMAFilterEstimator:
    """Tuned exponential moving average belief estimator."""

    def __init__(self, alpha: float = 0.12) -> None:
        self.alpha = alpha
        self.belief = 0.5

    def predict(self) -> int:
        return 1 if self.belief >= 0.5 else 0

    def update(self, y: int) -> bool:
        self.belief = (1.0 - self.alpha) * self.belief + self.alpha * y
        return False


class SurpriseGatedEstimator:
    """Slow baseline belief + CUSUM/Page-Hinkley surprise gate for high-rate revision."""

    def __init__(
        self,
        alpha_slow: float = 0.02,
        drift: float = 0.12,
        threshold: float = 4.0,
        reset_window: int = 8,
    ) -> None:
        self.alpha_slow = alpha_slow
        self.drift = drift
        self.threshold = threshold
        self.reset_window = reset_window
        self.belief = 0.85
        self.cusum = 0.0
        self.recent: List[int] = []

    def predict(self) -> int:
        return 1 if self.belief >= 0.5 else 0

    def update(self, y: int) -> bool:
        self.recent.append(y)
        if len(self.recent) > self.reset_window:
            self.recent.pop(0)

        # Signed surprise against current predicted class
        pred = self.predict()
        error = abs(y - self.belief)
        if y != pred:
            self.cusum = max(0.0, self.cusum + error - self.drift)
        else:
            self.cusum = max(0.0, self.cusum - self.drift)

        if self.cusum >= self.threshold:
            # Trigger fast revision using recent observation window mean
            self.belief = sum(self.recent) / len(self.recent)
            self.cusum = 0.0
            return True

        # Normal low-rate drift tracking during stable periods
        self.belief += self.alpha_slow * (y - self.belief)
        return False


def evaluate_estimator(
    estimator,
    true_states: Sequence[int],
    obs: Sequence[int],
    flip_points: Sequence[int] = DEFAULT_FLIPS,
    grace_window: int = GRACE_WINDOW,
    hold_consecutive: int = HOLD_CONSECUTIVE,
) -> dict:
    """Run estimator causally (predict before observe) and compute metrics."""
    length = len(true_states)
    preds: List[int] = []
    triggers: List[int] = []
    correct_count = 0

    for t in range(length):
        pred = estimator.predict()
        preds.append(pred)
        if pred == true_states[t]:
            correct_count += 1
        triggered = estimator.update(obs[t])
        if triggered:
            triggers.append(t)

    # Adaptation lag after each true flip (steps until hold_consecutive correct predictions)
    lags: List[float] = []
    sorted_flips = sorted(flip_points)
    for i, fp in enumerate(sorted_flips):
        end = sorted_flips[i + 1] if i + 1 < len(sorted_flips) else length
        found_lag = float(end - fp)
        streak = 0
        for t in range(fp, end):
            if preds[t] == true_states[t]:
                streak += 1
                if streak >= hold_consecutive:
                    found_lag = float(t - hold_consecutive + 1 - fp)
                    break
            else:
                streak = 0
        lags.append(found_lag)

    # False-alarm belief flips during stable periods (outside post-flip grace window)
    in_grace = set()
    for fp in sorted_flips:
        for t in range(fp, min(length, fp + grace_window)):
            in_grace.add(t)

    false_alarm_flips = 0
    for t in range(1, length):
        if t in in_grace:
            continue
        if preds[t] != preds[t - 1] and preds[t] != true_states[t]:
            false_alarm_flips += 1

    false_alarm_triggers = sum(1 for t in triggers if t not in in_grace)
    accuracy = correct_count / length
    regret = float(length - correct_count)  # vs clairvoyant oracle predicting true_states[t]

    return {
        "accuracy": accuracy,
        "regret": regret,
        "adaptation_lag": sum(lags) / len(lags) if lags else 0.0,
        "false_alarm_flips": float(false_alarm_flips),
        "false_alarm_triggers": float(false_alarm_triggers),
    }


def tune_on_validation(
    val_seeds: Sequence[int],
    noise_levels: Dict[str, float] = NOISE_LEVELS,
) -> dict:
    """Tune EMA alpha and surprise-gate threshold on disjoint validation seeds."""
    ema_grid = (0.04, 0.06, 0.08, 0.10, 0.12, 0.15, 0.20)
    best_ema = ema_grid[0]
    best_ema_acc = -1.0
    for alpha in ema_grid:
        accs = []
        for nr in noise_levels.values():
            for s in val_seeds:
                ts, obs = generate_stream(s, nr)
                res = evaluate_estimator(EMAFilterEstimator(alpha=alpha), ts, obs)
                accs.append(res["accuracy"])
        score = sum(accs) / len(accs)
        if score > best_ema_acc:
            best_ema_acc = score
            best_ema = alpha

    thresh_grid = (2.5, 3.0, 3.5, 4.0, 4.5, 5.0)
    best_thresh = thresh_grid[0]
    best_sg_acc = -1.0
    for th in thresh_grid:
        accs = []
        for nr in noise_levels.values():
            for s in val_seeds:
                ts, obs = generate_stream(s, nr)
                res = evaluate_estimator(SurpriseGatedEstimator(threshold=th), ts, obs)
                accs.append(res["accuracy"])
        score = sum(accs) / len(accs)
        if score > best_sg_acc:
            best_sg_acc = score
            best_thresh = th

    return {
        "val_seeds": list(val_seeds),
        "ema_alpha": best_ema,
        "ema_val_accuracy": round(best_ema_acc, 6),
        "surprise_threshold": best_thresh,
        "surprise_val_accuracy": round(best_sg_acc, 6),
    }


def run_benchmark(
    test_seeds: Sequence[int],
    val_seeds: Sequence[int] = (9000, 9001, 9002, 9003, 9004),
    noise_levels: Dict[str, float] = NOISE_LEVELS,
) -> dict:
    """Tune on disjoint validation seeds, then evaluate on all test seeds."""
    if set(test_seeds).intersection(set(val_seeds)):
        raise ValueError("Validation seeds and test seeds must be strictly disjoint")

    tuned = tune_on_validation(val_seeds, noise_levels)
    ema_alpha = tuned["ema_alpha"]
    sg_thresh = tuned["surprise_threshold"]

    results = {}
    for label, noise_rate in noise_levels.items():
        per_seed_by_model: Dict[str, List[dict]] = {
            "fixed_lr": [],
            "ema_filter": [],
            "surprise_gated": [],
        }
        for s in test_seeds:
            true_states, obs = generate_stream(s, noise_rate)
            # Fresh estimator instances for each seed and noise level
            per_seed_by_model["fixed_lr"].append(
                evaluate_estimator(FixedLREstimator(lr=0.05), true_states, obs)
            )
            per_seed_by_model["ema_filter"].append(
                evaluate_estimator(EMAFilterEstimator(alpha=ema_alpha), true_states, obs)
            )
            per_seed_by_model["surprise_gated"].append(
                evaluate_estimator(SurpriseGatedEstimator(threshold=sg_thresh), true_states, obs)
            )

        summary = {}
        for model_name, rows in per_seed_by_model.items():
            summary[model_name] = {
                "accuracy": summarize_with_ci95([r["accuracy"] for r in rows]),
                "regret": summarize_with_ci95([r["regret"] for r in rows]),
                "adaptation_lag": summarize_with_ci95([r["adaptation_lag"] for r in rows]),
                "false_alarm_flips": summarize_with_ci95([r["false_alarm_flips"] for r in rows]),
                "false_alarm_triggers": summarize_with_ci95([r["false_alarm_triggers"] for r in rows]),
            }
        results[label] = {
            "noise_rate": noise_rate,
            "models": summary,
        }

    return {
        "experiment": "exp3_surprise_gated_belief_revision",
        "config": {
            "num_seeds": len(test_seeds),
            "test_seeds": list(test_seeds),
            "stream_length": DEFAULT_LENGTH,
            "flip_points": list(DEFAULT_FLIPS),
            "grace_window": GRACE_WINDOW,
            "fixed_lr": 0.05,
            "tuned": tuned,
        },
        "results": results,
    }
