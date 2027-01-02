# Trust & Revision Benchmarks (Pure Python Stdlib)

Reproducible benchmark suite testing three mechanisms for deciding when an agent should trust, transfer, or revise internal priors:

1. **Experiment 1 — Confidence-Gated Fast/Slow Routing** (`benchmark_suite/exp1_routing.py`)
2. **Experiment 2 — Few-Shot Transfer Under Distribution Shift** (`benchmark_suite/exp2_transfer.py`)
3. **Experiment 3 — Surprise-Gated Belief Revision** (`benchmark_suite/exp3_belief_revision.py`)

## Requirements
- Python 3.11+ / 3.12+ (pure standard library; zero third-party runtime dependencies)
- `pytest` (optional) or built-in `unittest`

## Run Tests & Benchmarks
```bash
# Run unit, sanity, and invariant checks (either command works):
pytest -v
python3 -m unittest discover -s tests -v

# Execute all 3 benchmarks across 20 fixed seeds (1000..1019) and save raw JSON:
python3 run_all.py
```

Raw outputs are written to `results/exp1_results.json`, `results/exp2_results.json`, `results/exp3_results.json`, and `results/summary.json`.
