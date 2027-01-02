# Prospective Trust, Transfer & Revision v2 — results

The remote plan and complete runnable implementation were published before any specified validation or held-out seed ran: [locked commit cb939df](https://github.com/alexaidawg-art/The-foundation/commit/cb939dfcdbc8d16712a169daf9bd3896767e6c90) (2027-01-02 04:28:54 UTC, tree e2d87d728f8a9521b45f3850077d82fb530d428b). Verified the remote branch's exact tree before collection. No post-lock edits to plan, engine or invariant tests; no tuning, exclusions, or replacement seeds. Python 3.12.16. Six new practice-seed tests and nine unchanged archive tests passed. A second complete run reproduced the 640-record JSON byte-for-byte (SHA-256 `083d19686410171f59aa6ebb6380a9f1c830ead206c7df886f3e4ee475e6e3f2`). All 640 unique condition keys, all 40 planned seeds per condition, and all calibration validation counts verified. The exact raw JSON bytes are stored losslessly as `results.json.gz` (gzip without original filename or timestamp); unpack with Python stdlib or gzip. `summary.json` is the uncompressed summary extract with every planned paired interval.

## A. Confidence allocation is useful; calibration and incremental confidence fail under shift

48 of 120 calls allocated offline, equal reserve of 3,072 BFS-node slots per batch. These are mean first-action optimality rates; actual visited nodes are recorded, not assumed equal.

| Barrier mixture | Score-gated | Familiarity-only | Random | Gated − random pp, 95% | Gated − familiarity pp, 95% |
|---|---:|---:|---:|---:|---:|
| 0% | 97.08% | 96.50% | 95.48% | +1.60 [1.15,2.05] | +0.58 [0.38,0.79] |
| 25% | 93.71% | 93.38% | 87.90% | +5.81 [5.04,6.59] | +0.33 [−0.03,0.70] |
| 50% | 86.06% | 86.06% | 79.31% | +6.75 [5.75,7.75] | 0.00 [−0.36,0.36] |
| 75% | 76.79% | 76.98% | 72.31% | +4.48 [3.64,5.32] | −0.19 [−0.48,0.11] |

- A1 supported: confidence beat random at 75% shift with fixed call reservations; the identified candidate advantage was not an artifact of using more calls. Actual BFS nodes visited were 38.85 fewer per 120-decision batch [−45.63, −32.07] vs random there, but this is not equal total compute.
- **A2 not supported:** familiarity-only ranking matched the richer count × vote-confidence score at 75% shift; no detected incremental benefit. At 84 calls, gating beat random +7.50 pp [6.44,8.56], incremental comparison +0.083 pp [−0.312,0.479]. The stronger simplicity control matters.
- A3 supported in distribution: validation-fit probability reduced Brier .24552 → .06786 (difference −.17766 [−.18726,−.16806]). At 75% barrier mixture, instead **worsened** Brier .27001 → .36824 (+.09823 [.08164,.11481]); ECE likewise increased .15352 [.13353,.17351]. Calibration failed to travel with the shift. This comparison used the same fixed validation-fit table and test cases; the raw score was not tuned. Only 1 out of 1,440 calibration decisions occupied score bin [.1,.2), so that bin's smoothed probability is particularly uncertain.
- One duplicate-layout rejection across the 40-seed routing cohorts; no shared exact wall bitmap within training/exam for each seed. Oracle is an upper bound on selectable errors, not a causal routing policy. All gates use full-batch ranks and synthetic work accounting; nothing here establishes online response-time gains.

## B. Transferring an ordinary learned prior helped unseen combinations

All 40 source models obtained 100% on the withheld half of the 32 surface states from training on the other half. No test labels used to choose their hypotheses. Compare the same ordinary affine hypothesis family with versus without the learned source parameter as a tie-breaking prior.

| Shift | Scratch sustained-80 shots | Source-prior shots | Prior − scratch, 95% |
|---|---:|---:|---:|
| Surface relabeling | 6.325 | 1.500 | −4.825 [−5.420,−4.230] |
| Changed coefficient | 6.525 | 3.475 | −3.050 [−3.620,−2.480] |
| Sham | 6.375 | 0 | −6.375 [−6.782,−5.968] |

- B1 supported: the learned source prior accelerates recovery to sustained ≥80% on combinations withheld from both A training and B feedback. Nine skin seeds had no effective output-function change (two hidden input polarity changes cancel or do not affect output), 21 changed one bias, ten changed both. Descriptive sustained-shot differences: −6.00 with invariant output, −4.48 over the 31 actual changed-output seeds. No seed dropped.
- B2 was undirected: here the learned prior also helps after a changed coefficient, unlike the original table/relabelling mechanism; same affine hypothesis family and matched candidate-filter counts, different task and prior, so no attribution to a single difference between benchmarks.
- B3 supported; sham freezes correct prior and needs no feedback. All scratch/prior arms reached 100% after 16 feedback shots, and all reached sustained threshold. Frozen source succeeded for nine invariant-skin seeds and all sham seeds, none of the rule shifts. Flat lookup did not reach 80% on unseen states; it is a deliberately non-compositional baseline, not evidence that ordinary ML cannot generalize.
- This is a known structured parity task and Hamming prior in a space containing the generating rule by construction. The finding supports sample-efficient transfer within the family, not open-ended conceptual understanding or intuition. It is compatible with ordinary supervised induction.

## C. Noise and variable change timing: surprise rejects some noise but updates too slowly

All estimators started neutral .5 and received identical streams for a seed/condition. The 0.004 hazard averaged 4.975 changes/stream; 0.01 averaged 11.0; stationary exactly zero.

| Noise / hazard | Fixed LR accuracy | EMA | Surprise gate | Fixed-prior HMM | Informed-prior HMM |
|---|---:|---:|---:|---:|---:|
| .25 / .004 | 94.63% | 95.68% | 93.60% | 94.54% | 96.19% |
| .25 / 0 | 99.83% | 98.20% | 96.83% | 96.34% | 99.86% |
| .15 / .01 | 89.93% | 94.67% | 92.58% | 95.82% | 95.82% |

- C1 supported: surprise minus EMA accuracy −2.083 pp [−2.548,−1.619] at .25 noise/.004 hazard; lag 9.20 vs 7.19. The gate discarded some wrong-class flips (6.825 vs EMA 11.475 per stream) at the cost of longer recovery and lower accuracy. Informed-prior HMM is a model-family reference given the true rates, not unseen hidden states.
- C2 supported for the specified wrong-class transition metric: at stationary high noise, 7.675 vs EMA 12.600 erroneous predicted-class flips outside grace (difference −4.925 [−6.340,−3.510]). But the gate fired 17.475 internal resets on average when **nothing changed**, and had lower accuracy than EMA and fixed LR. More or fewer discrete flips is not alone evidence of better belief revision; duration of error matters. No real regime change means adaptation lag is not meaningful.
- C3 supported: at hazard .01/noise .15 surprise − ordinary fixed-prior HMM accuracy −3.240 pp [−3.599,−2.880]. The HMM is a conventional model with one fixed parameter pair across the test grid. It does not win universally (stationary unknown-rate accuracy is worse than fixed LR). All nine conditions and three baseline contrasts are in the summary, including unfavorable results.
- No exact per-policy compute equality. Grace windows and close true flips constrain false-flip and lag interpretations. There is no claim that the model recognizes change, feels surprise or knows why it changed.

## Verification and review

From suite root:
```sh
python3 verify_archive.py
python3 -m unittest followup.test_experiment -v
python3 -m followup.experiment
python3 -c 'import gzip,pathlib; assert gzip.decompress(pathlib.Path("followup/results.json.gz").read_bytes()) == pathlib.Path("followup/results.json").read_bytes()'
```

The generated uncompressed file is not tracked; the supplied archive from #38 remains intact. This follow-up should merge only after #38 (or retarget to main after it integrates). These are modest mechanistic demonstrations and explicit counterexamples, not new general consciousness findings.
