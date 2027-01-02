"""CLI entrypoint to execute all three benchmarks and save raw JSON outputs."""

from __future__ import annotations

import json
import os
import sys
import time

from benchmark_suite import exp1_routing, exp2_transfer, exp3_belief_revision

TEST_SEEDS = list(range(1000, 1020))  # 20 fixed seeds
EXP3_VAL_SEEDS = [9000, 9001, 9002, 9003, 9004]  # Strictly disjoint validation seeds


def main() -> None:
    out_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "results")
    os.makedirs(out_dir, exist_ok=True)

    t0 = time.perf_counter()
    print(f"Python {sys.version.split()[0]} | Running {len(TEST_SEEDS)} fixed seeds per experiment...")

    exp1 = exp1_routing.run_benchmark(seeds=TEST_SEEDS)
    with open(os.path.join(out_dir, "exp1_results.json"), "w", encoding="utf-8") as f:
        json.dump(exp1, f, indent=2)
    print(f"[Exp 1] Complete in {time.perf_counter() - t0:.2f}s -> results/exp1_results.json")

    t1 = time.perf_counter()
    exp2 = exp2_transfer.run_benchmark(seeds=TEST_SEEDS)
    with open(os.path.join(out_dir, "exp2_results.json"), "w", encoding="utf-8") as f:
        json.dump(exp2, f, indent=2)
    print(f"[Exp 2] Complete in {time.perf_counter() - t1:.2f}s -> results/exp2_results.json")

    t2 = time.perf_counter()
    exp3 = exp3_belief_revision.run_benchmark(test_seeds=TEST_SEEDS, val_seeds=EXP3_VAL_SEEDS)
    with open(os.path.join(out_dir, "exp3_results.json"), "w", encoding="utf-8") as f:
        json.dump(exp3, f, indent=2)
    print(f"[Exp 3] Complete in {time.perf_counter() - t2:.2f}s -> results/exp3_results.json")

    summary = {
        "python_version": sys.version.split()[0],
        "num_seeds": len(TEST_SEEDS),
        "test_seeds": TEST_SEEDS,
        "elapsed_seconds": round(time.perf_counter() - t0, 3),
        "experiments": {
            "exp1": exp1["results"],
            "exp2": exp2["results"],
            "exp3": exp3["results"],
        },
        "exp3_tuned": exp3["config"]["tuned"],
    }
    with open(os.path.join(out_dir, "summary.json"), "w", encoding="utf-8") as f:
        json.dump(summary, f, indent=2)
    print(f"All benchmarks finished in {time.perf_counter() - t0:.2f}s -> results/summary.json")


if __name__ == "__main__":
    main()
