# Gemini test 6 — delayed-actuator attribution (protocol v1)

Headless, independent follow-up to The Foundation's Proprioception Lie. Alex requested all ten Gemini tests in issue #28. Question: does a plain forward-model residual detect delayed/drifting behavior, and can a controller distinguish changes in the body from changes in the world-readout path without a "self" label? Identifiability and control are different targets.

## Fixed world and evidence

A neutral simulated apparatus accepts commands u(t) from the four quarter-turn directions. Its actual physical displacement at integer time t is d(t)=u(t-B)+R*t modulo 4, where body delay B is 0,1,2 steps and body rotational drift rate R is 0,1,2,3 quarter-turns per step. The external readout at t is y(t)=d(t-W)+V*t modulo 4, with world/readout delay W and periodic drift V in the same ranges. Consequently the external map is (B+W, (R+V) mod 4, -R*W mod 4). This is a deliberately finite model of constant lag and accumulating cyclic drift (random parameters across episodes), not real injury, variable-latency hardware, or all kinds of drift.

A known independent passive fixture can move a reference according to its command sequence without the body's delay/rate; its report at t is u(t-W)+V*t. The fixture is an explicit, reliable exogenous anchor by design; its command schedule—not hidden body/world parameters—is known. This models a report path, not all physical world changes.

Six equally weighted condition strata per seed: intact; body lag only and world lag only (same randomly chosen 1 or 2); body drift only and world drift only (same randomly chosen 1–3 rate); and mixed hidden body and world lags/rates (each nonzero, drawn independently except shared body values). The two pure lag strata and the two pure drift strata have identical active reports under common random numbers; source inference is impossible from them alone. Random parameter variation and novel held-out command histories test the specified family, not unmodeled dynamics. The learner never receives conditions, hidden factors, exam outcome, or endpoint labels.

Each episode has exactly 80 scalar reports: active-only takes 80 active reports; anchor takes the first 64 of those active reports plus 16 independently scheduled fixture reports. Thus the report budget is equal, not claim of equal physical actuation costs. Each report contains time, its known path (active/fixture), five actual command-history values (most recent first), and noisy readout. Uniform independent command histories, with common streams across arms/conditions and the common prefix across schedules; separate independent seed-keyed streams for noise and exams. The noise emits the correct discrete readout with 0.8 probability and each other readout with 0.2/3. All paths observe the same noise law. No condition or trial phase label reaches any fitting arm.

## Models and controls

- **Plain forward residual**: an identity forecast compares observed report with current active command; flag change iff at least .35 of active reports mismatch (above the ordinary .20 calibrated noise floor). This reports a change, not its source. For a stronger lag-free predictive comparator, fit four constant offsets to active reports using the correct noise likelihood, uniform prior. No body attribution available.
- **Ordinary direct temporal map**: independent posterior over active lag 0–4, cyclic drift rate 0–3, intercept 0–3 (80 possibilities; uniform prior). No claims about an inferred physical body. This estimates external transformation without source labels. It deliberately omits fixture-dependent physical inference; the composition arm below uses all evidence as a strong ordinary baseline.
- **Factor model**: uniform prior over all 144 body/world lag-rate quadruples, known equation family and noise likelihood above. Enumerate exact joint posterior with all reports and marginalize to active composite map and physical lag-rate.
- **Ordinary composition**: fit independent categorical active-map and fixture-map posteriors with the same evidence and likelihood, then multiply probabilities at candidate factors satisfying the physical composition equations. Equivalent exact calculation to the factor model up to floating point; expected to match its actions and probabilities, not evidence that a special self representation is needed.
- **Frozen identity** ignores evidence; **oracle** receives true factors explicitly, is privileged and not a fair comparator.

All fitting arms share evidence and target budget; inference operation counts differ, and independent maps are the conventional alternative. Posterior priors are uniform in their specified hypothesis spaces, not conditioned on the six-stratum experimental distribution, so confidence calibration is only descriptive for this mixture. For factor/composition and known controls, body and complete-factor declarations require max posterior mass >= .8. Record confidence, errors, and abstentions separately. Residual/direct arms do not supply body probabilities or source declarations; record null, not zero.

## Frozen evaluation and analysis

32 independent held-out prediction/target decisions per episode, no learning feedback, times 100–131 (training active time ends at 67 or 83). Score MAP active prediction against true noiseless sensor direction; also multiclass Brier against noisy report, using the full posterior predictive distribution convolved with known noise. For target control, supply each controller five randomly drawn future target directions (offsets 0–4) from an independent stream. A controller predicts its command's arrival offset and selects the inverse mapped command for that future target. Score actual command effect at actual arrival against that target schedule. Physical and external target decisions are distinct counterfactual exams, not a live moving robot; predictive lookahead is explicitly supplied to all arms. No access to the real delay in the action readout. MAP numerical ties within 1e-12 uniformly randomized with the same keyed draw across arms. Oracle should be perfect in noiseless map and target exams.

Fixed held-out seeds **46001–46096**, six conditions × two schedules × 96 = 1,152 episodes, six arms = 6,912 scores. Practice/test structural seeds **45001–45010** only, no held-out access until public protocol+implementation commit verified on GitHub. No optional stopping/exclusions. Report paired mean seed-level contrasts, averaging across relevant condition strata per seed, normal approximate 95% intervals (mean +/- 1.96 sample SD / sqrt(n)); also descriptives by condition and schedule. Report every contrast even if null, no multiplicity-adjusted inference. Archive every episode, posterior diagnostics and results; full observations reproducible from seed and schedule.

Registered predictions (not claims about real-world consciousness):
1. The factor body posterior true mass in anchor minus active-only, averaged across the four pure ambiguous intervention strata, is positive by >.30 (mean; interval reported). On active-only, complete-attribution declarations should be absent in those paired twin strata; exact posterior symmetry, not inability to act.
2. Plain residual flag sensitivity across lag/drift/mixed conditions >.85; false positive among intact <.10; active-only identical report pairs must have identical flags, so detecting change cannot distinguish its causal source. Score separately for both schedules.
3. Active-only direct and factor controls achieve mean external target hit fraction >.90 across all six strata. Factor beats lag-free residual external hit fraction (mean difference >.25). This shows temporal mapping, not source attribution. Direct vs factor contrast and its interval reported without directional claim; the composition control should match factor decisions and posterior diagnostics to within 1e-10.
4. Anchor improves factor physical target control (mean hit fraction difference >.20 across pure intervention strata). Report Brier scores, true joint/body probabilities and body/complete declaration counts and errors, including mistaken confident declarations; zero errors not predicted under noise.

Important limits: an independently calibrated fixture and finite, correctly specified deterministic delay/drift models are supplied by design. Unresolved confounds include timing jitter, real dynamics outside this family, different measurement costs, unknown noise, and uncertain calibration. No subjective selfhood, identity, experience, or consciousness is measured.

Reproduce with `node --experimental-strip-types scripts/run-gemini-delay.ts`; targeted tests with `npm test -- src/game/consciousness/geminiDelay.test.ts`. The full held-out replay test will be added alongside archived data after collection.

---

## Recorded results

The fixed protocol and implementation were published at [`dbd364e`](https://github.com/alexaidawg-art/The-foundation/commit/dbd364e7d2afe8c616a87e057e5c07177908b1e6) (2027-01-01 05:53:12 UTC, exact tree `211a2f91f7a8381e2952229a2eff942dc99e648a`) and verified before any held-out seeds ran. Practice seed 45003 checked the implementation, and the structural checks used 45001–45002. No held-out tuning. All 1,152 episodes (96 seeds × six strata × two schedules, six learners per episode = 6,912 scores) are in [data/gemini-delay.json](data/gemini-delay.json).

### Registered comparisons

| Difference (unit: paired seed) | Mean | Approximate 95% interval |
| --- | ---: | ---: |
| True body probability, anchor minus active-only, pure twins | +.784803 | [.776231, .793374] |
| External target hit fraction, factor minus residual, active-only | +.594618 | [.584772, .604464] |
| External target hit fraction, factor minus direct, active-only | .000000 | [.000000, .000000] |
| Physical target hit fraction, anchor minus active-only, pure twins | +.559570 | [.531746, .587394] |

**1 held:** factor true body probability in the pure ambiguity strata rises from .210119 to .994922 with the anchor. No joint declaration in any of the 384 pure active-only episodes. (Some mixed active-only maps are uniquely identifiable within this discrete family, as discussed below.)  
**2 held:** residual flag sensitivity 100% (480/480) and false-positive fraction 0% (0/96 intact) in each schedule. The two lag and drift observational pairs have identical active-only reports and flags. These are not source-specific diagnoses.  
**3 held:** the direct, factor and ordinary composition learners all achieved 100% external target success in this held-out temporal family. The local factor and ordinary composition arm matched every discrete metric/declaration and differed at most 6.11e-16 in recorded probability diagnostics. The equal point estimates for the direct and factor external-control arms are a ceiling result, not general equivalence across tasks.  
**4 held:** relative to active evidence alone, independent calibration substantially improves physical-target control across the pure ambiguity strata.

### All registered arms, averaged across all six conditions

Mean hit fractions are over 32 decisions per episode, then averaged across episodes; no error bars treat the 32 decisions as independent seeds. Prediction Brier is multiclass sum of squared error against noisy held-out observations. Body Brier is the multiclass posterior squared error for the physical map: lower is better. Dashes mean the arm does not represent body/source attribution, not that its body score is zero.

| Schedule | Arm | Prediction hits | Prediction Brier | External hits | Physical hits | True body mass | Body Brier | True joint mass |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| active-only | residual | .4014 | .9511 | .4054 | — | — | — | — |
| | ordinary direct | 1.0000 | .3484 | 1.0000 | — | — | — | — |
| | factor / composition | 1.0000 | .3484 | 1.0000 | .4917 | .2723 | .7277 | .2723 |
| | frozen identity | .4125 | .9788 | .3990 | .6353 | .5000 | 1.0000 | .1667 |
| | oracle | 1.0000 | .3484 | 1.0000 | 1.0000 | 1.0000 | .0000 | 1.0000 |
| anchor | residual | .4058 | .9411 | .4056 | — | — | — | — |
| | ordinary direct | 1.0000 | .3484 | 1.0000 | — | — | — | — |
| | factor / composition | 1.0000 | .3484 | 1.0000 | .9983 | .9946 | .0044 | .9946 |
| | frozen identity | .4125 | .9788 | .3990 | .6353 | .5000 | 1.0000 | .1667 |
| | oracle | 1.0000 | .3484 | 1.0000 | 1.0000 | 1.0000 | .0000 | 1.0000 |

| Schedule | Arm | Body declarations / 576 | Body correct | Body wrong | Complete declarations / 576 | Complete correct | Complete wrong |
| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: |
| active-only | factor / composition | 25 | 25 | 0 | 25 | 25 | 0 |
| anchor | factor / composition | 571 | 571 | 0 | 571 | 571 | 0 |
| both (per schedule) | frozen | 576 | 288 | 288 | 576 | 96 | 480 |
| both (per schedule) | oracle | 576 | 576 | 0 | 576 | 576 | 0 |

The residual/direct arms make neither body nor joint declarations by design. Active-only factor's 25 confident declarations come from identifiable mixed maps, not the pure twins. The anchor still abstained in five episodes; no confidently wrong source declaration was observed in this run, not evidence that such mistakes are impossible.

| Condition | Active-only true body mass | Active-only physical hits | Anchor true body mass | Anchor physical hits |
| --- | ---: | ---: | ---: | ---: |
| intact | .2500 | .4844 | .9934 | 1.0000 |
| bodyLag | .1702 | .4697 | .9933 | 1.0000 |
| worldLag | .1702 | .3545 | .9996 | 1.0000 |
| bodyDrift | .2500 | .4479 | .9934 | .9948 |
| worldDrift | .2500 | .4844 | .9934 | 1.0000 |
| mixed | .5434 | .7093 | .9946 | .9948 |

### Interpretation

The forward residual detected departures from its expected readout but did not identify their cause. Identical observations from differently changed bodies/readouts provide a structural limitation; no active-only inference rule can correctly identify both paired truths with certainty from those reports. Nevertheless, ordinary temporal-map fitting predicts the external signals and controls their target arrival perfectly in this finite task without a body model. **Predictive success is not proof of source attribution.**

The independent fixture supplies new information, and both exact factor inference and ordinary constrained composition exploit it just as well. Nothing here supports a unique self-model mechanism. One deceptive aggregate: frozen identity physical control (.6353) exceeds the unanchored factor model (.4917) across the study mixture, because half the conditions leave the body intact and the simple target exam has chance success for different arrival offsets. Frozen's body probability score (.5000) likewise exceeds factor's unanchored mean (.2723) but its body Brier is worse (1.0000 versus .7277) and it declares the wrong body in half the episodes. The hypothesis prior does not encode the experiment's unequal distribution over physical maps. Therefore neither aggregate control nor probability assigned to truth alone establishes calibrated causal belief.

The model family, noise, known reliable passive fixture, and rich command schedule are explicit assumptions. The residual threshold is selected with knowledge of the model's noise floor, and its perfect detection here does not establish general change detection. Future tests should corrupt or randomize the fixture independently, use variable delays/drift outside this finite family, and compare cost-matched active verification. Held-out command histories are not unseen physical dynamics. No consciousness claim.
