# Test #5: credit-assignment scaling (protocol v1)

This extends the HC-15/HC-18 observations on global versus local teaching. It is a controlled replication-style toy task, not evidence of subjective experience, general intelligence, or a novel neuroscience result.

## Fixed design (locked before held-out seeds)

- Binary contextual choice: four continuously sampled input features. Target = whether the first two signs match. Two nuisance features are independently sampled. Signals are noisy in magnitude, not in their binary signs. Exam uses independent continuous samples with wider nuisance amplitude (±1.4 rather than ±1). The target is deterministic; no hidden label leaks to the learner except that the chosen binary action plus its observed success/failure mathematically determines the label. This is not arbitrary reinforcement learning.
- 16, 64, 256, 1,000 fixed random nonlinear feature cells (tanh affine functions of the same four inputs); feature matrix is nested across sizes for each seed. Readout features normalized by 1/sqrt(width), then a trainable logistic readout from the cells. Every learned readout initially has zero weights and fair (0.5) action probability. Width counts **fixed feature cells and trainable output connections**, not trainable hidden units; hidden-layer credit assignment is not measured. Larger feature banks also differ in representational capacity.
- Same 1,800 observations, actions and scalar outcomes (one binary success for each action, not identical realized reward when actions differ) per arm and width. Environment examples, random feature construction, action sampling, and perturbations have independent derived random streams. Action RNG starts identically for each arm. Reward is assumed to arrive four idle ticks later; no intervening decisions or rewards. Credit information persists until feedback. The simulator folds these idle ticks into one update and uses the explicit trace decay factor .9^4. This is a single-decision credit-tag benchmark, deliberately **not** a multi-step credit assignment or delayed-reward navigation experiment.
- All use learning rate .6. Global: independent ±1 perturbation per weight, apply sigma=.75 in decision logit, retain the signs until reward, update each weight by .6*(reward−.5)*sign/sqrt(width). This is an outcome-modulated random direction, with fixed vector step norm, not all possible global-credit algorithms. The random signs are a primitive credit tag and held in memory. Eligibility: retain the decision feature and policy score derivative; with reward r in {0,1}, trainable action a in {0,1}, action probability p, update .6*(2r−1)*(a−p)*.9^4*x. This is a conventional score-function policy gradient with a decaying decision eligibility trace. Local: recover y = a if r=1 else 1−a, update .6*(y−p)*x (ordinary logistic prediction error); it uses no extra external label here, but exploits the two-action deterministic reward structure and retains decision context. Interaction: strong conventional logistic comparator on the single hand-specified x0*x1 feature; this has target-relevant representational prior and far fewer parameters, so is not a width-matched architecture. Frozen: same random feature readout stays exactly zero.
- Training sample, action and reward opportunities are matched; all adaptive random-feature arms update N parameters once per trial. Arithmetic, storage and representation differ across widths and learners; no claim of exact compute parity. Report training feature affine multiply terms, readout dot terms, per-weight updates, perturbation terms, and vector credit width (not wall-clock time or exact FLOPs; logistic functions, scalar state, precomputed feature arrays and exam work omitted). Direct interaction is duplicated across widths only to keep rows paired; count it once per seed, with one trainable weight.
- Assess greedy expected accuracy (ties score .5) on one fixed fresh 128-example exam per seed. Exam never changes any parameters or drives early stopping. At 0 and every 180 training exposures store the accuracy, AUC by trapezoidal average over 0..1800, final accuracy, training accuracy under sampling, and first checkpoint above or equal to 80% (null if absent). Threshold time is sampled at checkpoints, not continuous.

## Predeclared analysis and predictions

Exactly 24 fresh seeds 43001–43024; 4 widths × 5 arms × 24 seeds = 480 complete rows. No exclusions. Practice seeds 42001–42002 were run before lock and not used in held-out analysis: at 16 cells global AUC .526/.550, local .798/.803 and eligibility .703/.695; at 1000 global .618/.506, local .945/.932 and eligibility .894/.866. These practice values informed the predictions. No confirmatory seed before publishing the complete plan and code.

Primary: paired difference-of-differences in AUC, (local − global at 1000) minus (local − global at 16). Predict positive. Also report each width separately; widening difference need not mean global performance worsens with width (could instead reflect local improvement). Secondary: eligibility > global AUC at 1000; local ≥ eligibility AUC on average at 1000; frozen exactly .5 by construction; interaction ≥ .9 AUC at all widths. Report paired approximate normal 95% intervals for contrasts using seed as the independent unit, not checkpoints or observations. Describe width-specific means, final accuracy, threshold attainment and mean threshold exposure among achievers (explicitly conditional), and AUC. All secondary comparisons descriptive, no multiplicity adjustment. An interval spanning zero is no detected difference, not evidence of equivalence.

Limitations: global perturbation and local/trace learners use different update formulas, timing records, variance and inductive assumptions. Shared binary correctness is strongly informative. Parity-specific interaction comparator provides an engineered advantage; random-bank width may help due to easier representation rather than credit itself. Single-choice, reward/no-label setup, fixed delay without interference, 24 seeds, fixed rates, limited shifted nuisance exam. No claim about hidden plasticity, complex delayed reward, real-life neurons, consciousness, or a universal scaling law. Next steps could match representation across widths by replication, sweep rates on separate practice data, independently vary delay/intervening actions, and compare stronger perturbation policies.

## Reproduction

Node 24+: `node --experimental-strip-types scripts/run-credit-scaling.ts`. All recorded learning-curve rows will be saved in `docs/data/credit-scaling-v1.json`. Tests replay the first full held-out seed and check row coverage, expected tie behavior, and update counts.

---

## Results (added after the run)

The plan and exact code were publicly committed at [`4e66bcf`](https://github.com/alexaidawg-art/The-foundation/commit/4e66bcf5d3737791214bac2f1ccf6041d85e88b3) before confirmatory seeds. All 480 rows / 24 independent seeds retained; see [raw JSON](data/credit-scaling-v1.json). The plotted checkpoint averages below are reproduced with `node --experimental-strip-types scripts/render-credit-scaling.ts`.

![Held-out accuracy over training exposures for all four widths](data/credit-scaling-v1.svg)

| Width | Learner | AUC | Final exam accuracy | Reached 80% (of 24) | First checkpoint among achievers, mean exposures |
| ---: | --- | ---: | ---: | ---: | ---: |
| 16 | Global perturbation | .5391 | .5332 | 0 | — |
| 16 | Eligibility | .7436 | .7988 | 9 | 620 |
| 16 | Local error | .8152 | .8818 | 20 | 477 |
| 64 | Global perturbation | .5389 | .5856 | 1 | 1800 |
| 64 | Eligibility | .8056 | .8893 | 16 | 596.2 |
| 64 | Local error | .9145 | .9840 | 24 | 322.5 |
| 256 | Global perturbation | .5190 | .5550 | 0 | — |
| 256 | Eligibility | .8418 | .9238 | 18 | 520 |
| 256 | Local error | .9385 | .9977 | 24 | 292.5 |
| 1000 | Global perturbation | .5357 | .5430 | 0 | — |
| 1000 | Eligibility | .8613 | .9508 | 20 | 513 |
| 1000 | Local error | .9447 | 1.0000 | 24 | 270 |
| Each | Interaction prior, one weight | .9750 | 1.0000 | 24 | 180 |
| Each | Frozen | .5000 | .5000 | 0 | — |

The conditional time among achievers does not describe convergence speed among failed runs. The interaction comparator has identical values at each width; this is not 96 independent seeds.

| Contrast (paired seed means) | Difference in AUC | Approx. 95% interval |
| --- | ---: | ---: |
| **Primary: local−global gap at 1000, minus gap at 16** | +.13286 | +.09735 to +.16837 |
| Local−global, 16 | +.27606 | +.24269 to +.30942 |
| Local−global, 64 | +.37562 | +.35113 to +.40011 |
| Local−global, 256 | +.41947 | +.40089 to +.43804 |
| Local−global, 1000 | +.40892 | +.38174 to +.43609 |
| Eligibility−global, 1000 | +.32560 | +.29137 to +.35983 |
| Local−eligibility, 1000 | +.08332 | +.05690 to +.10974 |
| Global, 1000−16 | −.00335 | −.03518 to +.02847 |
| Eligibility, 1000−16 | +.11779 | +.07826 to +.15732 |
| Local, 1000−16 | +.12951 | +.09815 to +.16087 |

All planned directions held, including the primary gap increase. **Global perturbation itself did not show a detectable decrease across the endpoints.** The increasing gap is primarily explained by improved local (and eligibility) learning as the feature bank grows, not evidence that wider circuits necessarily harm global reward learning. Means and intervals compare the particular engineered algorithms, not feedback families in general. The small interaction-prior learner reaches ceiling faster than all the feature bank averages. Random-feature local final scores reach ceiling at 1000 cells, which hides any further improvement; the AUC and first-checkpoint measures retain some discrimination.

**Resource bookkeeping:** each adaptive feature-bank arm had 1,800 update opportunities, covering N weights each (1,800×16 = 28,800, up to 1,800×1000 = 1,800,000 weight update terms). Global adds one random perturbation term per weight per decision. Eligibility/local retain decision information and perform vector updates. The one-weight interaction comparator uses 1,800 update terms. This is matched feedback exposure, not but-for equal arithmetic or biological credit assignment. The underlying representation is fixed random features; a learned hidden layer, true delayed action chains, and full compute-matched tuning remain distinct experiments.

**Verification:** all three focused protocol and replay tests passed, including exact replay of every arm and width for the first held-out seed; new file lint and production build passed. No shared chamber/registry/map change; headless benchmark.
