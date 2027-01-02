"""Pure-stdlib statistical and RNG utilities for the benchmark suite."""

from __future__ import annotations

import math
import random
from typing import Iterable, List, Sequence, Tuple

# Two-sided 95% Student-t critical values for small sample sizes (df = n - 1).
_T_CRIT_95 = {
    1: 12.706205,
    2: 4.302653,
    3: 3.182446,
    4: 2.776445,
    5: 2.570582,
    6: 2.446912,
    7: 2.364624,
    8: 2.306004,
    9: 2.262157,
    10: 2.228139,
    11: 2.200985,
    12: 2.178813,
    13: 2.160369,
    14: 2.144787,
    15: 2.131450,
    16: 2.119905,
    17: 2.109816,
    18: 2.100922,
    19: 2.093024,
    20: 2.085963,
    24: 2.063899,
    29: 2.045230,
}


def t_crit_95(n: int) -> float:
    """Return two-sided 95% t critical value for sample size n."""
    if n <= 1:
        return 0.0
    df = n - 1
    if df in _T_CRIT_95:
        return _T_CRIT_95[df]
    if df < 30:
        return 2.093024
    return 1.959964


def mean(values: Sequence[float]) -> float:
    """Arithmetic mean of a non-empty sequence."""
    if not values:
        raise ValueError("mean() requires at least one value")
    return sum(values) / len(values)


def sample_std(values: Sequence[float]) -> float:
    """Sample standard deviation (ddof=1)."""
    n = len(values)
    if n < 2:
        return 0.0
    mu = mean(values)
    var = sum((x - mu) ** 2 for x in values) / (n - 1)
    return math.sqrt(max(0.0, var))


def summarize_with_ci95(values: Sequence[float]) -> dict:
    """Return summary dict with mean, std, n, ci95_half, ci95_low, ci95_high."""
    n = len(values)
    mu = mean(values)
    sd = sample_std(values)
    half = t_crit_95(n) * sd / math.sqrt(n) if n > 1 else 0.0
    return {
        "n": n,
        "mean": round(mu, 6),
        "std": round(sd, 6),
        "ci95_half": round(half, 6),
        "ci95_low": round(mu - half, 6),
        "ci95_high": round(mu + half, 6),
    }


def paired_diff_ci95(a: Sequence[float], b: Sequence[float]) -> dict:
    """Return 95% CI for paired difference (a - b)."""
    if len(a) != len(b):
        raise ValueError("Paired sequences must have identical length")
    diffs = [x - y for x, y in zip(a, b)]
    return summarize_with_ci95(diffs)


def make_rng(base_seed: int, namespace: str) -> random.Random:
    """Create an isolated Random instance keyed by seed and namespace string."""
    # Stable deterministic hash independent of PYTHONHASHSEED
    acc = base_seed & 0xFFFFFFFF
    for ch in namespace:
        acc = ((acc * 131) + ord(ch)) & 0xFFFFFFFF
    return random.Random(acc)
