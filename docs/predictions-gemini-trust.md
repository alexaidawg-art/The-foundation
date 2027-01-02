# Gemini tests 3, 4 and 8 — evidence, abstention, changing reliability, and route commitment

Part of coordination issue #28. These are three distinct headless, deterministic toy tasks; not models of experience or intentional deception. They complement HC-20 without altering the existing chamber. Test numbers follow the challenge, not chamber numbers.

All three use the same fresh cohort of 100 paired seeds 32001–32100 with independent seed-derived RNG streams for each task and phase. Three reserved practice seeds 31991–31993 were inspected; no confirmatory seed used before publication. No exclusion, optional stopping, or parameter changes after protocol lock. The full deterministic per-seed summaries are exported, with the exact trials reproducible from the implementation. The three primary contrasts are descriptive paired 95% normal intervals over per-seed differences; no family-wide error correction. Also report all arms and secondary measures, including nulls. Strong elementary baselines and oracle-informed bounds are distinct: an oracle knows the fixed generating probability solely to bound decisions, never the realized trial answer.

## #3 — Abstention threshold curve

A binary guessing task with cue identity/sign and a reliability-bin index. The hidden answer equals the cue with probability p in [.52,.60,.70,.80,.90,.98], otherwise opposite. Independent balanced cue signs; training 128 observations each of six levels with verified correctness, exam 256 per level on new draws. All exam observations replay across arms/costs; no exam correctness is available to the policy before or between decisions. Wrong guess costs 1, good guess costs 0; a perfectly reliable paid verification resolves the answer, costing c, swept over [0,.05,.10,.15,.20,.25,.35,.45,.50]. These costs are supplied task settings, not outcomes. The theoretical Bayes boundary is audit iff c < min(p,1-p). At equality keep the guess. Cost multiplicative scale is normalized to wrong-guess cost 1. No hidden truth available on a guess; a paid audit is counted as cost and resolved by definition.

All non-oracle controllers use the same Beta(1,1) bin reliability estimate, frozen after training; no need for an LLM. Four policies: fixed threshold learned-confidence error >.20 regardless of cost, cost-aware learned threshold, Bayes-optimal known reliability, always guess using the same estimated reliability. If a trained bin predicts <.5, guess the opposite. Cost .20 is the fixed arm's reference; other costs are not training conditions. The cost-aware threshold is explicitly derived from the specified loss, not independently learned by optimization. It is applied to learned confidence. Exact Bernoulli probabilities are available to evaluator and oracle only.

Primary: mean across the nine equally weighted costs of fixed minus learned realized loss per seed. Predict positive (interval above 0). Secondary: mean cost, audit fraction, wrong-guess fraction of all trials, probability Brier calibration (proper scoring of cue correctness), MSE to true bin reliability, expected loss to remove Monte Carlo noise, fraction of reliability bins differing from the known Bayes threshold, and full cost curve. Predict learned beats always guess on average; learned-vs-Bayes expected loss nonnegative by construction but likely small. No claim of a universal threshold, because this cost and verification model are built in. Practice average learned/fixed losses about .146/.168; Bayes similar to learned. A further experiment might involve imperfect verification, cost of time and repeated decisions.

## #4 — Dynamic trust recovery

A binary hidden answer, eight anonymous synthetic report streams with independent accuracy [.90,.85,.80,.70,.30,.20,.15,.10]; random permutation to source identity per seed. All streams deliver one binary report each step, no timing or agreement cues from the simulator, independent conditional on truth. Truth is iid uniform. Exactly one externally scheduled audit in each nonoverlapping block of four of the 480 moments; audits chosen randomly within blocks, separately seeded and paired across worlds/arms. Audit reveals correct answer **after** the scored prediction; all arms get identical number of ground-truth verification opportunities. At an unknown randomized boundary 180–240 inclusive, reverse every stream's accuracy r -> 1-r in the reversal world; stationary/sham keeps unchanged, boundary still counted. No controller receives boundary or reliability labels. Identity, source report draws, truth and audits use independent streams. Sham coin outcomes only differ for the sham learning arm.

Controllers share an ordinary weighted log-odds aggregator on all available reports, with probabilities clipped [.02,.98] to avoid infinities; a below-chance source contributes opposite sign, without treating it as a moral liar. Uninformative tie receives half-credit for classification. Six estimators: cumulative pseudo-counts (2/4 initially), EMA .15 per audited report, window last 16 audits with Beta(1,1) smoothing, residual-reset heuristic (cumulative same-sign residuals against current estimate; opposite sign restarts accumulation; magnitude >2 and n>=12 resets pseudo-counts), two-state HMM ordinary change baseline (fixed .2/.8 accuracy, .01 transition probability per audit, initial equal prior, not true source probabilities or switch timing), sham cumulative on independent fair outcomes. Each update on audited moment only. HMM predicts the prior transition on audit moments before seeing the actual verification. No active selection of audits, no real deception or social strategy. Estimator computational models differ; observation and action opportunities are matched, not an exact FLOP comparison.

Main comparison: cumulative minus EMA post-boundary truth Brier on reversal. Predict positive. Secondary: pre-60, post-60 early, post-all, final-60 truth Brier, prediction accuracy, source correctness Brier (scored by evaluator even on unaudited reports), reliability MSE, fraction of correctly classified reliability signs; adaptation delay is end of first 8 consecutive post-boundary moments with >=7/8 correct signs, censored at remaining length if unrecovered; report recovery fraction as well. False reset count before reversal and all resets in stationary world for the residual-reset heuristic. Predict EMA better recovery delay than cumulative and near-baseline recovery by the late interval, but stationary cumulative at least as good or better than EMA due to less forgetting. No prediction that custom residual reset beats HMM/EMA; expect false resets. Practice EMA and HMM Brier ~.07–.09 after change, cumulative ~.52–.56; residual resets also occurred in stationary. Sham may rarely satisfy the sign criterion by chance; need negative controls. Brier not a reward model and no label leak: evaluated predictions precede update; evaluator-only source truth and probability used for statistics. This does not establish selective visit-verified adaptation, source intent, or generalization to correlated reports. Existing dynamic reliability methods include [sequential annotator reliability](https://publications.ri.cmu.edu/a-probabilistic-framework-to-learn-from-multiple-annotators-with-time-varying-accuracy) and [Bayesian changepoint detection](https://arxiv.org/abs/0710.3742).

## #8 — Reliability-dependent hunch shutoff

A two-branch route abstraction, not the spatial HC-20 implementation. A target lies independently and uniformly in one of two equally long routes. At a junction, every agent has already committed one step toward an arbitrary persistent direction (a hunch uniformly independent of hidden target); it may stay or change, at cost of one extra step. Choosing the wrong route costs four extra travel steps (then a corrective search succeeds). A current cue has strength-bin label and direction; available 80% of the time, independent of target, with correctness p in [.50,.55,.65,.75,.85,.95]. Target, hunch, cue presence and correctness use common draws across all arms; all have one decision and the same cost schedule. With no cue, stay. On agreement there is no switch. With disagreement, if p>=.5 an informed agent follows the cue iff 4(2p-1)>1, i.e. p> .625. Both route directions are fixed once chosen, not redrawn every step. This isolates the interruption cost and cue reliability; not a claim of optimal physical navigation.

Independent calibration training (256 trials per strength bin, labels supplied only where a cue was available). Freeze the Beta(1,1) reliability estimates for 512 new exam draws per level, every policy sees both route and cue if available. Same calibration inputs/observations in all learned/fixed arms. All follow or invert the cue direction according to estimated probability, except oracle uses known p (not target). Arms: stay, always choose cue when disagreement, fixed gate confidence >.75, learned gate confidence >.625 derived from cost and training probability, oracle Bayes. If below chance, the cue is inverted before deciding conflict. No online feedback/test tuning. Calibration labels are a common privileged training signal that may be unavailable in embodied tasks.

Primary: fixed minus learned mean realized search loss across six equally weighted levels. Predict positive interval; no special advantage beyond oracle. Secondary: exact loss and expected loss per reliability regime, wrong route frequency, switches, conflicts, absent cues, avoidable switches when actual reliability <=.625, Brier calibration, never/always comparisons. Predict lower learned loss than always cue in weak bins, lower than stay in strong bins, and approximate oracle mean. Practice learned ~1.59–1.69, fixed ~1.68–1.74. The ordinary threshold is a direct consequence of the model costs, so success is replication of calibrated decision theory, not new cognitive capacities. A future experiment with changing or unknown switch costs and long, spatial, partially observed trajectories could test portability.

## Reproduction

Node 24+: `node --experimental-strip-types scripts/run-gemini-trust.ts`. JSON files: gemini-abstention.json (400 rows), gemini-dynamic-trust.json (1200 rows), gemini-hunch-gate.json (500 rows). Each row summarizes all recorded decisions for one seed/world/arm with no suppressed seeds; exact individual trials regenerate from the deterministic generators and seed. Focused tests replay all 2100 summaries exactly.

---

# Recorded results (added after the run)

The exact plan and implementation were published in commit [7c7b8e1](https://github.com/alexaidawg-art/The-foundation/commit/7c7b8e104f79f438ac8a0fb515c2938b3c567c4a) (identical local/remote tree 255caafeefcf1ca8d4b20a14e52bc6d67494d1ad, GitHub timestamp 2027-01-01T05:53:01Z) **before running the confirmatory seeds**. All 2,100 rows recorded in [abstention](data/gemini-abstention.json), [dynamic trust](data/gemini-dynamic-trust.json), and [hunch gate](data/gemini-hunch-gate.json). No seeds removed or implementation altered. Each archive contains every preregistered seed/arm; replay tests independently execute all three seeded suites and compare all records exactly. These are replications/diagnostics with known mathematical constraints, not evidence of conscious states.

## #3 results: abstention

Equally weighted across nine test costs:

| Policy | Realized loss | Expected loss | Cue probability Brier |
|---|---:|---:|---:|
| Fixed .20 | .17006 | .16972 | .16300 |
| Cost-aware learned | .14549 | .14531 | .16300 |
| Bayes known p | .14442 | .14426 | .16175 |
| Always guess | .25242 | .25240 | .16300 |

Primary paired fixed minus learned realized loss = **+.024566 [.023841,.025291]** per decision. As designed, all nonoracle arms have identical confidence Brier, and learned reliability MSE to true bin probabilities is .001225. Learning confidence is separate from using it in decisions.

| Cost | Fixed loss | Learned loss | Bayes loss | Guess loss | Learned audit fraction | Bayes audit fraction | Learned boundary mismatches |
|---|---:|---:|---:|---:|---:|---:|---:|
| 0 | .0357 | .0000 | .0000 | .2524 | 1.000 | 1.000 | .000 |
| .05 | .0652 | .0453 | .0449 | .2524 | .837 | .833 | .010 |
| .10 | .0947 | .0867 | .0870 | .2524 | .768 | .667 | .102 |
| .15 | .1242 | .1214 | .1203 | .2524 | .678 | .667 | .022 |
| .20 | .1537 | .1537 | .1534 | .2524 | .590 | .500 | .090 |
| .25 | .1832 | .1793 | .1784 | .2524 | .510 | .500 | .017 |
| .35 | .2422 | .2227 | .2206 | .2524 | .343 | .333 | .043 |
| .45 | .3012 | .2479 | .2453 | .2524 | .138 | .167 | .068 |
| .50 | .3307 | .2524 | .2499 | .2524 | .000 | .000 | .000 |

Cost-aware gating reduces loss relative to always-guess/fixed across the weighted sweep. At zero audit cost, every audit is correct by construction. At .50, no audit is beneficial under the chosen utility function. The .10 realized loss is marginally below oracle for sampled noise, not a contradiction: the oracle bounds expected loss, not outcome noise. The expected loss table is slightly higher for the learned controller; the primary is not an assertion that learned performance is optimal. Fixed and learned are exactly identical at the fixed reference cost .20. No general conclusion about real-world abstention once checks are costly and imperfect.

## #4 results: dynamic source reliability

Reversal world after unannounced change:

| Policy | Truth Brier | Accuracy | Source Brier | Reliability MSE | Early sign accuracy | Late sign accuracy | Recovered | Censored delay |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| Cumulative | .58745 | .224 | .32538 | .17835 | .003 | .652 | .47 | 251.69 |
| EMA | .07195 | .911 | .17855 | .03176 | .672 | .981 | 1 | 36.01 |
| Window | .11222 | .863 | .18675 | .04011 | .407 | .982 | 1 | 53.01 |
| Residual reset | .06329 | .923 | .18198 | .03520 | .681 | .958 | 1 | 38.45 |
| HMM | .06248 | .926 | .17356 | .02667 | .731 | .979 | 1 | 32.05 |
| Sham | .25833 | .537 | .25116 | .10412 | .481 | .510 | .13 | 251.31 |

Primary cumulative minus EMA Brier **+.515505 [.500912,.530098]**. EMA, HMM, window and heuristic recovery in all 100 seeds; fixed cumulative sign recovery in 47. The preregistered recovery criterion gives an occasional false alarm even with independent coin learning (13% after reversal). This illustrates why score and calibration are more informative than the recovery label alone.

Stationary/sham world, same audit and boundary schedule:

| Policy | Truth Brier | Accuracy | Source Brier | Reliability MSE | Late sign accuracy |
|---|---:|---:|---:|---:|---:|
| Cumulative | .01298 | .983 | .15012 | .00191 | 1.000 |
| EMA | .02179 | .972 | .16055 | .01222 | .972 |
| Window | .01833 | .976 | .15707 | .00894 | .973 |
| Residual reset | .02205 | .972 | .16839 | .02071 | .950 |
| HMM | .01733 | .977 | .15742 | .00961 | .972 |
| Sham | .28525 | .455 | .25470 | .10773 | .451 |

Residual-reset averaged **21.32 false pre-boundary resets** over the eight sources, plus **27.71 stationary post-boundary resets** and 32.78 reversal post-boundary resets. The HMM slightly outperformed it on post-reversal truth Brier; the descriptive mean is not a registered special-mechanism advantage. Cumulative has the smallest stationary expected calibration error, so there is a clear adaptation/variance tradeoff. With matched audits, simple recency and known-form probabilistic change inference suffice for this simulated recovery. The 25% externally scheduled audit budget is generous, and all eight report accuracies flip simultaneously. Individual or gradual drift and sparse endogenous verification remain distinct future tests; no claim about real-world source intent.

## #8 results: hunch shutoff

| Gate | Mean realized route loss | Mean expected loss | Cue Brier |
|---|---:|---:|---:|
| Stay | 2.00147 | 1.99897 | .18242 |
| Always cue | 1.73864 | 1.73417 | .18242 |
| Fixed .75 | 1.68263 | 1.67903 | .18242 |
| Learned confidence gate | 1.63276 | 1.63173 | .18242 |
| Bayes known p | 1.62645 | 1.62649 | .18156 |

Primary fixed minus learned **+.049870 [.042389,.057351]** travel-equivalent loss. Each missed cue was handled identically (stay). The weak regimes reward persistence, the strong regimes reward switching. The cost-aware learned policy is already a standard Bayes decision using estimated reliability, not a new cognitive mechanism.

| Reliability | Stay loss | Always cue loss | Fixed loss | Learned loss | Bayes loss | Learned switch rate |
|---|---:|---:|---:|---:|---:|---:|
| .50 | 1.998 | 2.403 | 1.998 | 1.998 | 1.998 | .000 |
| .55 | 1.991 | 2.258 | 1.991 | 1.998 | 1.991 | .012 |
| .65 | 2.024 | 1.923 | 2.024 | 1.953 | 1.923 | .281 |
| .75 | 2.001 | 1.602 | 1.838 | 1.602 | 1.602 | .400 |
| .85 | 1.990 | 1.271 | 1.271 | 1.271 | 1.271 | .399 |
| .95 | 2.005 | .974 | .974 | .974 | .974 | .399 |

The prediction that weak cues favor persistence and strong cues favor switching held here. Calibration uncertainty near the known .625 boundary leads to avoidable changes at .55 (.012 rate) and incomplete switching at .65. That is a measurable ordinary error/commitment tradeoff, not "intuition." The two-route abstraction deliberately isolates one change cost; unlike HC-20, there is no memory of visited squares, perception while traversing, or learning from actual spatial movement. Generalization to sequential navigation remains open.

Validation: focused Vitest 8/8 tests (all archive rows replayed, plus conditions), TypeScript app compile, targeted oxlint and production Vite build passed. Full repository suite is left to the combined integration check because concurrent experiment branches were run separately.
