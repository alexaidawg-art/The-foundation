# Gemini challenge #10: compute-budget shootout (protocol v1)

The user requested ten falsifiable tests ([issue #28](https://github.com/alexaidawg-art/The-foundation/issues/28)). This test compares exactly two already-published Foundation mechanisms to conventional alternatives: HC-21 Ear resource competition and HC-14 Spotlight schema. Headless reproducible benchmark, not a consciousness experiment or a claim of novel algorithms. Main reference tree: 72e99dbea0c5d9978bb19e1d1cce6cd3df3d354b.

## Experiment A: HC-21 Ear under candidate-scoring limits

Use the existing world generator, action table, 420 blocks × 64 trials, 12 chemical-bit analogues and 2 observed bits at every trial, exactly one outcome-dependent action-table update per trial. Same existing hidden disjoint-pair switch, stationary/sham and uninformative worlds. Same original exogenous seed streams for layout/data, selection exploration/draw and action randomness; different actual action histories are a consequence of choices. Outcome scoring and acquisition costs are as in HC-21.

Compare original resource sampling, an ablation resource-best choosing highest log-resource score (same credit, tie break random), ordinary channel-UCB and pair-UCB using original credit/decay/score formulas. Each starts with original random pair. On 10% uniform-exploration opportunities every method uses the original uniform draw; otherwise, score the same seeded subset of candidates WITHOUT replacement, independent of the world, sorted in canonical pair order. Candidate ceilings 8, 33, 66. Full 66 recovers original selection order and outputs for resource and UCB policies. Restricted sets may exclude the previous pair; that constraint affects all selectors equally. No oracle or hidden pair to policies. Report the actual per-life candidate evaluation count, exp calls (resource), sqrt calls (UCB), credit/count state writes, action updates and controller scalar storage. The common action table has 264 scalars. Resource stores 12 additional scalars, channel-UCB 24, pair-UCB 132; all fit the same scalar cap 396, not equal parameter counts. Candidate slots and feasibility limit are shared; temporary arrays and common environment generation are not counted in scalar storage. Number of scores exactly matches **not** floating arithmetic, wall time, or memory touched. Do not claim equal compute in those senses.

Primary: paired post-switch net reward per trial pair-UCB minus resource at cap 66. Secondary: the same at caps 8 and 33, channel-UCB minus resource and resource-best minus resource at all caps; change in primary contrast between cap 66 and 8; report predeclared summary for all three worlds, all arms, all caps, including accuracy, changes, informative occupancy and resource utilization. Predict pair-UCB beats resource at 66 and that the gap is smaller at cap 8. No directional prediction for the resource-best ablation: a greedy choice may either retain good discoveries or lock in a spurious one. No meaningful accuracy advantage in the uninformative worlds; net differs with switching costs.

## Experiment B: HC-14 Spotlight under learning multiplication limits

Use original 4,000-moment world, silent change at 2,000, delays 0, 4 and 8. Same scene/noise and delay streams from original, same action and observed position ranges. Both models predict next position with the original five features, same initial obedient coefficients and rollout/steer rules. Original "schema" rule is normalized LMS (NLMS), rate .3; compare ordinary recursive least-squares (RLS) with forgetting .975 and diagonal initial inverse-information matrix 10I. RLS symmetric rank-one update: px=P*x, d=lambda+x'px, g=px/d, theta+=g*error, P=(P-px*px'/d)/lambda. Same causal report availability, both see only past commands/observations and scene within delay; no ground truth or change label. Retain reports/commands in equal ring windows delay+2, with past scene produced by the common harness. Both act once per moment and have matched delay-dependent rollout steps (five-term prediction dot per step, same steering formula); different policy-induced reports are possible. Active models are online throughout.

Budget: 20 or 65 learning multiplications per available training report, not wall time. Count actual update calls with their explicit arithmetic in source: NLMS 20 multiplications, 5 divisions; RLS 65 multiplications, 55 divisions, separately reported. Common feature construction, steering, rollout, comparison and environment arithmetic are not included in the learning multiplication tally. A one-update token bucket with carryover allows processing only a current available report when bank can pay the update cost (skip and do not replay older reports when short); total learning multiplications never exceed budget × total available reports. At 20, RLS uses roughly 20/65 of reports and NLMS processes every report; at 65, both process every report but NLMS leaves spare budget. This matches a **cap**, not exact work, receipt use or CPU time. RLS has 30 learned state scalars (5 coefficients + 25 covariance), NLMS has 5; both fit shared cap 30. Both have equal action/observation opportunities and bounded history. No claim of equal parameters, divisions, or wall time.

Primary: paired reading quality (0–1) in 250 moments immediately after change, RLS minus schema-NLMS, delay 4, cap 65; predict positive. Secondary: same contrast under other delays and cap 20 (predict positive at delay 4), entire life, final 1000 and pre-change 1000, position prediction error, cost and reports used. Both models share representation, so the test compares ordinary update algorithms in the same controller, not necessity or absence of a self-model.

## Locked cohort and estimate

48 held-out new paired seeds 28001–28048, each crossed with all 3×3×4 Ear conditions and 3×2×2 Spotlight conditions: 1,728 Ear and 576 attention records. No exclusions, no sequential stopping. Practice seeds **27901–27903 only** informed predictions and an RLS numerical correction (explicit symmetric outer product before locking; earlier asymmetric arithmetic drifted at full update rate). Practice switch-world resource/pair-UCB net .449/.474 at cap 8, .498/.591 at 33, .537/.667 at 66; at attention delay 4, after-change NLMS/RLS .653/.720 at budget 20 and .653/.778 at 65. The forecasts are consequently informed, not blind. Publish this protocol and implementation on a remote branch before held-out collection. Fixed primary effects are each the mean within-seed difference and approximate normal 95% interval, with 48 seeds as units; intervals descriptive, not multiplicity-adjusted. No forced positive claim; record all runs and report the results of every registered arm.

Reproduce with Node and existing installed project dependencies: `node_modules/.bin/vite-node scripts/run-gemini-shootout.ts` writes exact summary archive; `--practice` uses reserved practice only, does not write archive. Per-seed replay uses `runShootoutSeed`. No actual harm, no paid resources, no LLM calls.

---

## Recorded results (added after public lock)

The registered plan and implementation were published at commit [4a4e84d](https://github.com/alexaidawg-art/The-foundation/commit/4a4e84dccaf66999225c4cf846165b6c4198b588) at 2027-01-01 05:53:52 UTC. We verified its public tree cd2329063b8a274762d8aa6b5769d49f9e13da1a matched the exact local executable tree before running the fixed held-out cohort. All 2,304 raw per-life records are in [gemini-shootout.json](data/gemini-shootout.json). No rerun, tuning, or exclusions. Practice invariant tests also show original full-budget Ear algorithms and original attention schema scores are reproduced to numerical precision.

### A. Ear: identical candidate access cap, not identical arithmetic

| Cap | Resource (net) | Resource-best | Channel UCB | Pair UCB | Mean candidate scores (all arms) |
|---:|---:|---:|---:|---:|---:|
| **switch** | | | | | |
| 8 | 0.4636 | 0.4675 | 0.4639 | 0.4873 | 3013.3 |
| 33 | 0.5006 | 0.4899 | 0.5491 | 0.6034 | 12430.0 |
| 66 | 0.5306 | 0.5396 | 0.6252 | 0.6744 | 24860.0 |
| **stationary** | | | | | |
| 8 | 0.4871 | 0.4920 | 0.4650 | 0.4979 | 3013.3 |
| 33 | 0.6094 | 0.6165 | 0.5956 | 0.6488 | 12430.0 |
| 66 | 0.7175 | 0.6511 | 0.7605 | 0.7101 | 24860.0 |
| **uninformative** | | | | | |
| 8 | 0.4494 | 0.4508 | 0.4512 | 0.4490 | 3013.3 |
| 33 | 0.4505 | 0.4562 | 0.4560 | 0.4491 | 12430.0 |
| 66 | 0.4491 | 0.4715 | 0.4687 | 0.4490 | 24860.0 |

Switch-world paired 95% descriptive intervals, ordinary/ablation minus resource:

| Cap | Resource-best minus resource | Channel UCB minus resource | Pair UCB minus resource |
|---:|---:|---:|---:|
| 8 | +0.00395 [-0.00167, +0.00957] | +0.00033 [-0.00355, +0.00422] | +0.02370 [+0.02029, +0.02711] |
| 33 | -0.01071 [-0.03066, +0.00924] | +0.04849 [+0.02771, +0.06926] | +0.10282 [+0.08898, +0.11666] |
| 66 | +0.00900 [-0.02125, +0.03925] | +0.09460 [+0.05182, +0.13738] | +0.14379 [+0.12116, +0.16641] |

Primary full-cap pair-UCB advantage confirmed. Increase in paired contrast from cap 8 to 66: +0.12009 [+0.09711, +0.14307]. Narrowing the candidate screen shrinks the advantage; even at cap 8 pair-UCB is ahead. The resource-best ablation has no detected improvement at any cap, not equivalence. The gap to channel/pair UCB cannot be explained solely by softmax versus best-pick.

All arms consumed 26,880 trials, 53,760 bit measurements and 26,880 action updates per life; every compared arm has exactly the same candidate scores per seed and cap. Resource weight state writes 5,880 per life; channel-UCB 6,720; pair-UCB 28,560. Actual controller scalars 276/276/288/396 for resource/resource-best/channel/pair, respectively. Resource executes one exp per score; channel and pair UCB two and one sqrt per score, respectively; resource-best neither. These are different operations and memory traffic; **not a matched CPU benchmark**.

Full per-world diagnostics (means; informative blocks are zero in the uninformative world):

| World | Cap | Selector | Accuracy | Pair changes | Informative post-switch blocks |
|---|---:|---|---:|---:|---:|
| switch | 8 | resource | 0.5142 | 217.2 | 7.4 |
| switch | 8 | resource-best | 0.5171 | 210.1 | 8.5 |
| switch | 8 | channel-ucb | 0.5136 | 210.9 | 7.1 |
| switch | 8 | pair-ucb | 0.5382 | 219.4 | 19.6 |
| switch | 33 | resource | 0.5497 | 207.2 | 25.6 |
| switch | 33 | resource-best | 0.5332 | 165.8 | 17.1 |
| switch | 33 | channel-ucb | 0.5934 | 172.9 | 48.8 |
| switch | 33 | pair-ucb | 0.6498 | 187.9 | 77.5 |
| switch | 66 | resource | 0.5774 | 190.0 | 39.8 |
| switch | 66 | resource-best | 0.5676 | 56.2 | 34.7 |
| switch | 66 | channel-ucb | 0.6561 | 76.9 | 81.3 |
| switch | 66 | pair-ucb | 0.7129 | 131.1 | 111.1 |
| stationary | 8 | resource | 0.5373 | 214.6 | 19.1 |
| stationary | 8 | resource-best | 0.5415 | 209.7 | 21.2 |
| stationary | 8 | channel-ucb | 0.5145 | 209.8 | 7.0 |
| stationary | 8 | pair-ucb | 0.5488 | 219.1 | 24.9 |
| stationary | 33 | resource | 0.6559 | 187.9 | 80.8 |
| stationary | 33 | resource-best | 0.6595 | 163.0 | 83.0 |
| stationary | 33 | channel-ucb | 0.6399 | 172.7 | 73.0 |
| stationary | 33 | pair-ucb | 0.6936 | 176.5 | 100.4 |
| stationary | 66 | resource | 0.7564 | 134.0 | 133.2 |
| stationary | 66 | resource-best | 0.6789 | 55.1 | 93.7 |
| stationary | 66 | channel-ucb | 0.7885 | 56.6 | 149.7 |
| stationary | 66 | pair-ucb | 0.7475 | 123.3 | 128.4 |
| uninformative | 8 | resource | 0.5001 | 218.5 | 0.0 |
| uninformative | 8 | resource-best | 0.5004 | 210.4 | 0.0 |
| uninformative | 8 | channel-ucb | 0.5008 | 210.2 | 0.0 |
| uninformative | 8 | pair-ucb | 0.5002 | 221.7 | 0.0 |
| uninformative | 33 | resource | 0.5013 | 218.8 | 0.0 |
| uninformative | 33 | resource-best | 0.4997 | 166.9 | 0.0 |
| uninformative | 33 | channel-ucb | 0.5001 | 171.6 | 0.0 |
| uninformative | 33 | pair-ucb | 0.5003 | 221.8 | 0.0 |
| uninformative | 66 | resource | 0.4998 | 218.6 | 0.0 |
| uninformative | 66 | resource-best | 0.5002 | 61.5 | 0.0 |
| uninformative | 66 | channel-ucb | 0.5007 | 85.2 | 0.0 |
| uninformative | 66 | pair-ucb | 0.5002 | 221.8 | 0.0 |

Uninformative-world accuracy remains .4997–.5013 across all conditions; differing net comes primarily from switching costs. In the stationary world full-cap pair UCB does not outscore resource on means; no universal ranking follows. All worlds, both ends of the switch, and work counters are saved in the archive.

### B. Spotlight: original schema-NLMS versus ordinary RLS

| Mult. cap | Delay | NLMS after | RLS after | Paired difference (95% descriptive) | NLMS/RLS reports used |
|---:|---:|---:|---:|---|---:|
| 20 | 0 | 0.7652 | 0.7756 | +0.01036 [+0.00664, +0.01408] | 3999/1230 |
| 20 | 4 | 0.6327 | 0.6943 | +0.06157 [+0.04953, +0.07360] | 3995/1229 |
| 20 | 8 | 0.6028 | 0.6761 | +0.07338 [+0.05939, +0.08738] | 3991/1228 |
| 65 | 0 | 0.7652 | 0.7994 | +0.03415 [+0.03181, +0.03648] | 3999/3999 |
| 65 | 4 | 0.6327 | 0.7634 | +0.13065 [+0.12222, +0.13908] | 3995/3995 |
| 65 | 8 | 0.6028 | 0.7515 | +0.14875 [+0.13902, +0.15849] | 3991/3991 |

Both planned delay-4 contrasts held, including the tighter multiplication budget. At cap 20, delay 4, NLMS uses 79,900 learning multiplications and 19,975 divisions; RLS uses 79,885 multiplications and 67,595 divisions. It uses only 1,229 of 3,995 available training reports, compared with all 3,995 for NLMS. At cap 65 RLS uses them all: 259,675 multiplies and 219,725 divisions; NLMS stays at 79,900/19,975, so spare budget remains. RLS has 30 persistent model scalars (including covariance) versus 5. These are equal **caps**, not equal realized compute. Common rollouts and action opportunities are equal within delay.

| Budget | Delay | Arm | Whole | Before | After | End | Position gap |
|---:|---:|---|---:|---:|---:|---:|---:|
| 20 | 0 | schema-nlms | 0.8700 | 0.9669 | 0.7652 | 0.8061 | 0.0239 |
| 20 | 0 | rls | 0.8823 | 0.9697 | 0.7756 | 0.8085 | 0.0239 |
| 20 | 4 | schema-nlms | 0.8458 | 0.9647 | 0.6327 | 0.7987 | 0.0418 |
| 20 | 4 | rls | 0.8726 | 0.9690 | 0.6943 | 0.8033 | 0.0306 |
| 20 | 8 | schema-nlms | 0.8396 | 0.9645 | 0.6028 | 0.7959 | 0.0453 |
| 20 | 8 | rls | 0.8701 | 0.9690 | 0.6761 | 0.8018 | 0.0322 |
| 65 | 0 | schema-nlms | 0.8700 | 0.9669 | 0.7652 | 0.8061 | 0.0239 |
| 65 | 0 | rls | 0.8851 | 0.9693 | 0.7994 | 0.8084 | 0.0239 |
| 65 | 4 | schema-nlms | 0.8458 | 0.9647 | 0.6327 | 0.7987 | 0.0418 |
| 65 | 4 | rls | 0.8807 | 0.9694 | 0.7634 | 0.8055 | 0.0250 |
| 65 | 8 | schema-nlms | 0.8396 | 0.9645 | 0.6028 | 0.7959 | 0.0453 |
| 65 | 8 | rls | 0.8791 | 0.9692 | 0.7515 | 0.8046 | 0.0260 |

### Takeaway and remaining confounds

An ordinary alternative exceeds each Foundation mechanism in its main registered experiment, despite matched candidate or learning-multiplication ceilings. At the tightest cap, Ear scores converge but its pair UCB still performs better on the switch task. RLS learns the same five-term model more effectively during a distribution shift than the original update rule even when most reports cannot be processed. This is a comparison of credit/update and selection algorithms, not evidence for or against an internal self. The measured arithmetic budget is partial, UCB has larger score/update storage and RLS more covariance state and divisions; a truly hardware-, clock- or byte-matched benchmark might change the result. There are no claims about computational or biological universality, novelty, or subjective experience.

