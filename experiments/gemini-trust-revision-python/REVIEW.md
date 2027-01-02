# Independent review of Gemini's Trust & Revision benchmarks

**Provenance.** Alex supplied Gemini's original `trust-revision-benchmarks.zip` (23,710 bytes; SHA-256 `cf4ef50486b40ce7ec8117a76102d7ac097bc7faf1e68b74f186769d45cedead`) on January 1, 2027 (Central time). All 12 files from the archive are preserved byte-for-byte. This is an independent reproducibility check of Gemini's already observed results, **not a preregistered test or independent held-out cohort**. No claim of novelty, understanding, subjective intuition, or consciousness is made. The Python suite is standalone; no game-system code or dependencies have changed.

## Reproduction

The supplied archive reports Python 3.11.2 and 20 test seeds (1000–1019); belief revision tunes on disjoint validation seeds 9000–9004. On Python 3.12.16, all nine supplied unittest checks passed. All three numerical result JSONs matched exactly after parsing; the summary matched exactly apart from run time and Python version. The supplied output files are condition-level statistics, not individual trials. We retain those original files and add `results/independent_audit.json` with 180 seed-condition records (80 routing, 40 transfer, 60 revision; multiple arm scores within each row), generated from the original seeds and source. These are not 180 statistically independent observations across conditions. Intervals below use paired seed-level differences with the supplied t critical values, are descriptive, and are not adjusted for multiple comparisons.

From this directory run:

```sh
python3 verify_archive.py
```

That reproduces the supplied tests, all original results and the independent audit in a temporary copy, comparing every parsed JSON value except the original summary's machine-specific time and Python version. It never overwrites the preserved source archive. To run the original suite separately, see README.md; run `python3 audit_replay.py` for the diagnostic and per-seed record output.

## 1. Confidence-gated fast/slow routing

| Barrier-layout mixture | Always fast optimal first action | Gated optimal first action | Random same call count | Gated − random (pp; 95% CI) | Gated nominal cost |
|---|---:|---:|---:|---:|---:|
| 0% | 92.75% | 97.96% | 95.88% | +2.08 [1.26, 2.91] | 4.96 |
| 25% | 78.88% | 96.79% | 90.54% | +6.25 [5.32, 7.18] | 5.80 |
| 50% | 66.63% | 95.33% | 87.71% | +7.63 [6.15, 9.10] | 6.58 |
| 75% | 52.46% | 93.92% | 85.46% | +8.46 [7.20, 9.72] | 7.27 |

Gating by local lookup confidence/familiarity chose where to use the solver better than equal-count random routing. The strongest condition (75%) still used BFS on 69.63% of decisions. The provided exact solver is guaranteed optimal on solvable instances with the full map; "accuracy" is one-step shortest-path optimality, not an entire navigation episode. Full-map access for BFS and local observations for the fast model differ; the comparison is of routing, not two policies given identical observations.

**Compute and calibration caveats:** The original cost is a fixed 1/10-unit proxy (fast/slow), not measured CPU time, FLOPs, or total access cost. The harness computes the optimal-action label for *every* test instance and reuses it to score a slow decision. Call counts match exactly, not actual operations. Routing itself requires a fast inference before a slow one; charging both with the same nominal units raises gated cost to 5.40/6.33/7.20/7.96. A random preselected route can omit fast inference when slow. The audit counts the reachable BFS nodes that would be visited under each selection (75% shift: 35.88 gate vs 36.26 random per decision); it does not measure total runtime or count every operation.

The diagnostic audit treats the score as a proposed probability of a correct action (10 equal-width bins; per-seed summaries). At 75% shift, AUROC .691, ECE .212, Brier .264; at 0% shift AUROC .653, ECE .333, Brier .242. Confidence ranks errors better than chance in these settings, but is **not demonstrated to be calibrated**. A low score is partly an arbitrary familiarity shrinkage, not a posterior probability. No independent calibration, threshold selection validation, or confidence-only vs familiarity-only ablation was supplied. No tuning was performed during this replay.

## 2. Few-shot transfer under distribution shift

| Shift | From scratch shots | Flat transfer shots | Structured transfer shots | Structured − flat (95% paired CI) |
|---|---:|---:|---:|---:|
| Surface-polarity relabeling | 6.65 | 6.70 | 2.35 | −4.35 [−5.00, −3.70] |
| One causal-branch change | 6.35 | 3.05 | 4.30 | +1.25 [0.59, 1.91] |

All reached 100% at 40 shots. The specialized structure speeds a matching relabeling, but **hurts after a changed rule** compared with flat transfer. The task has only eight fixed states and four actions, deterministic feedback, alternating balanced state permutations, and the 80% threshold means seven of eight states correct. Evaluation enumerates the same eight possible states, including seen feedback states; it is not a held-out set of novel states. Environment A is not learned in the code: both transfer methods start from the complete ground-truth A table; the structured model also receives the exact slot/binding representation and a hard-coded eight-binding hypothesis family matching the surface shift.

The independent audit includes a flat-table coordinate-remapping comparator with the same prior. It matches every structured prediction across all eight states before every update and after the final update (40 seed-condition records, 13,120 comparisons, zero discrepancies). An equivalent tabular representation thus explains the benefit; there is no demonstrated advantage of separate latent causal representation or novel conceptual understanding. Compute is not matched: remapping rescores eight candidates against growing feedback history while plain lookup updates one entry. Compare arbitrary unknown permutations, held-out state combinations, matched compute and neutral/sham shifts in a future registered study before claiming general transfer.

## 3. Online belief revision under noise

| Noise | Fixed LR accuracy | Tuned EMA accuracy | Surprise gate accuracy | Gate − EMA (pp; 95% CI) | EMA vs gate lag |
|---|---:|---:|---:|---:|---:|---:|
| 5% | 95.34% | 98.02% | 98.01% | −0.01 [−0.05, 0.03] | 5.99 vs 5.96 |
| 15% | 95.36% | 97.88% | 97.29% | −0.58 [−0.94, −0.23] | 6.51 vs 7.81 |
| 25% | 94.37% | 95.84% | 94.11% | −1.73 [−2.54, −0.92] | 7.83 vs 9.56 |

The tuned ordinary EMA (.12) wins on overall accuracy at medium/high noise and is not distinguishable at low noise. The surprise gate (threshold 4.5) reduced erroneous predicted-class flips at high noise (6.7 vs 11.6 per stream), but made 16.1 out-of-grace internal reset triggers; these are distinct events and EMA cannot generate gate triggers by definition. Accumulation traded fewer wrong-class transitions for slower recovery/lower accuracy. The fixed-LR and EMA rules are algebraically identical at matched alpha; they are parameter baselines, not different learning architectures. Both start at .5, whereas the gate starts at .85 and each stream begins in state 1. Our exploratory matched-.5 replay, with tuning unchanged, leaves the medium/high noise deficits (−0.57 pp and −1.43 pp; both descriptive paired intervals exclude zero). There is no reversal of the conclusion. Fixed 240-step switches, only four changes per stream, symmetric observation noise, and no genuinely stationary sham streams limit generalization. Lag is the first five-correct streak (not permanent recovery), and wrong-class flip counts exclude a fixed grace window. No exact compute matching: gate adds state/window and reset computations.

## Recommendation

Accept this as a transparent, reproducible independent benchmark contribution with these limitations, not a claim of general intuition or a discovery. The original algorithms remain unchanged. The new seed-level audit and exact-replay script allow Claude and other reviewers to verify every reported summary before merge. Further work could preregister genuinely new map families, learned rather than supplied transfer representations, novel combinations, and irregular switch hazards with stationary controls and strong ordinary baselines. No chamber number or game map change is needed for the headless suite.
