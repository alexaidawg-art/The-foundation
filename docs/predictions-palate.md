# The Palate — taste-only synthetic chemistry, neutral start (protocol v1)

Alex asked for functional taste without programming any food likes or preferences. This tests whether a neutral agent comes to select previously anonymous simulated mixtures after actual observed resource outcomes, and whether the choice changes when the association reverses. It does **not** test pleasure, subjective taste, or biological eating. No actual substances, ingestion, simulated distress, language model, taste names, preset reward-like sensory valence, or first-person reports.

Background: electronic tongues can distinguish chemical samples ([Pioggia et al. 2007](https://pubmed.ncbi.nlm.nih.gov/17169548/)); this does not establish subjective taste. Studies of flavor-nutrient learning in humans have reported different outcomes ([one reports no acquired flavor liking](https://pubmed.ncbi.nlm.nih.gov/31765687/), [another reports acquired preferences](https://pubmed.ncbi.nlm.nih.gov/17084424/)). Consequence learning and liking need not coincide. Neither provides evidence about NPC experiences.

## Fixed design

- Two identical-looking virtual objects each trial. Hidden mixture families represented by opposite signs of one latent concentration difference, with a randomly sampled independent nuisance; rotated by a random angle per seed into two anonymous noisy chemical channels. Sensor noise SD .24 per coordinate. Training magnitudes .8–1.1, nuisance uniform ±.35; unseen mixture regime magnitudes .35–.70, nuisance ±.8. Different RNG streams for every phase and for layout, sensory noise, utility, position and learner choice. Every trial contains one object of either hidden family, left/right exactly balanced over every two trials with randomized order. The learner never receives hidden family, rich designation, physical appearance, latent concentrations, phase, or unchosen outcomes.
- Reward/outcome is a **designer-specified bounded resource number**, not sensation. Randomly designate one family as initially richer with equal probability per seed, regardless of its chemical coordinates. In differential worlds, its utility is .75, the other's .25, both plus the same bounded common random variation ±.1 each trial. In reversal world the richer family switches silently after phase A. Stationary/sham world leaves it unchanged. In **equal** world both options give exactly the same variable resource outcome (.5 plus common variation ±.1), irrespective of chosen family. In **constant** world both always give .5. In **shuffled** world the richer option is reselected by an independent fair coin every trial, not associated with chemistry. The initially designated richer family remains an arbitrary reference for analysis in all controls, never fed to controllers.
- All arms taste/sample exactly two chemical vectors, choose one option, and receive only its realized resource outcome during training. Sampling itself causes no outcome. No-feedback choice exams deliver neither outcome, hidden label, nor update; action exploration disabled during exams, exact ties still use a fair coin. In training, fixed .15 uniform exploration and randomized ties. Same exogenous data and seed streams for every arm, same sample/action/outcome budget (except no feedback in exams for every arm). Chosen samples may differ because choices differ.
- Candidate **local** memory: rolling record of last 64 selected cue/outcome pairs; estimate utility for each tasting as neutral .5 plus Gaussian-kernel weighted mean of centered utility (length scale .6, denominator adds neutral weight 1). **Linear** ordinary learner: ridge regression with intercept and two anonymous features using the same rolling record and regularization 1; regress resource outcome minus .5 and rank predicted utility. **Frozen** same local rule, updates disabled after phase A (harness applies lesion silently; training feedback still received). **Random** fixed non-learning neutral score, fair coin. All scores start at exactly .5; no cue-specific bias or programmed food liking. Frozen and local share identical training history through phase A.
- Pre-learning exam: 64 novel-regime choices with no feedback. Train A 192 trials. Familiar-regime and novel-regime exams, 64 each, no update. Train B 192 trials, then novel-regime exam of 64 with no update. Exam stimuli are generated anew from a separate stream; no feedback, no memorization from training. All learners see the same trial counts. No online hidden labels or outcome-distribution hint given at phase transition.
- Separate sensory diagnostic **not fed into training**: reference matching without reward: given one anonymous anchor sample (familiar regime) and two new samples of same/opposite hidden mixture families, score which is closer by Euclidean distance. 64 new triplets in familiar and novel regimes each. Chance comparison independently randomizes whether the nearer sample is assigned the matching label. This estimates separability in chosen sensor space, not identification of human tastes, learned valuation or explicit agent-held category labels.

## Measurements, predictions, analysis and fixed held-out cohort

100 paired held-out seeds 27001–27100; 5 worlds × 4 learners × 100 = 2,000 lives. No exclusions or optional stopping. Reserve practice seeds 26001–26003 only. Practice differential worlds strongly aligned choices, adapted after reversal, and frozen controls retained earlier choices. In equal-variable and shuffled worlds some practice lives selected one arbitrary cue family very consistently because chance reward correlations were fitted; not evidence of pleasure. Exact-constant control is neutral by construction under these centered outcome-learning rules. No confirmatory seed will be run before this protocol and implementation are published on a remote branch.

For each exam measure share choosing the arbitrarily designated initially richer family (`referenceShare`), raw left choice share, absolute selectivity = |referenceShare−.5|. Under reversal a low post-B reference share corresponds to selecting the new richer family. For familiar+novel post-A exams report same-family consistency: score 1 if their deviations from .5 share a sign, 0 if signs differ, .5 for either tie. Unlike signed alignment, absolute selectivity and consistency can detect arbitrary learned choices that have no real differential outcome. Training mean received resource also reported. Sensory matching accuracy is reported independently, once per seed (duplicated in per-arm records for convenience).

**Primary:** paired difference-in-differences of local novel post-A minus pre-learning reference share, reversal world minus equal-variable world. Positive interval excluding zero predicts cue-specific learned valuation beyond chance arbitrary selection under equal outcomes.

**Secondary** descriptive approximate paired 95% normal intervals: local reversal acquisition post-A minus pre, local versus random post-A, local minus ordinary linear post-A, post-A minus post-B decline for reversal minus stationary/sham, frozen minus adaptive after reversal, signed equal and shuffled post-A reference share minus .5, equal-variable absolute selectivity minus random, constant minus random novel, novel chemical matching minus shuffled diagnostic. Predict acquisition, reversal decline and frozen contrast positive; no directional superiority over ordinary linear. Predict equal-variable and shuffled mean signed reference near .5 (report uncertainty; hypothesize approximate intervals within ±.10 of chance, not proof of equivalence). Predict absolute selectivity in equal-variable greater than random because of chance correlations even without differential utility; constant exactly neutral due update equations and matched RNG. Chemical matching above shuffled baseline. Secondary comparisons are not multiplicity-corrected.

Observe both **signed reference alignment** and **absolute selectivity**. An agent steering toward a family in both independent exam sets after equal-variable training would be a genuine operational choice pattern in this model, but because outcomes are equal, the model can latch onto chance correlations. No subjective liking inference follows. Constant outcome may rule out such fitting in this particular rule by construction, not prove that preferences cannot form otherwise. Reward-based preference from actual utility alone is learned choice under designer-defined consequences, not spontaneous taste pleasure. Generalization is to a novel mixture magnitude/nuisance regime within a designer-defined two-family world, not unknown physical compounds.

Reproduce the archive on Node 24+ with `node --experimental-strip-types scripts/run-palate.ts`; per-seed traces replay using `runPalateFamily(seed, world)`. The 2,000 summary records compactly store all pre/after outcomes and diagnostics; full traces replay deterministically. This is a taste-only toy; later smell/touch benchmarks remain separate.

---

## Recorded results (added only after confirmatory run)

The public preregistration (including exact implementation and analysis) was verified on branch before running the held-out seeds: GitHub commit `5b1072624e509eb0b1e2b454856d7fd7307d1caf`, tree `e73c2b67d92065e0a821eecd8eb2cd5c48cb11e1`, timestamp 2027-01-01T03:52:12Z. All 2,000 lives are retained in [data/palate-v1.json](data/palate-v1.json). No tuning, exclusions, or changes to the locked engine after that run.

### Choice and discrimination results

Reference share = fraction choosing the initially designated richer family (an arbitrary label in no-differential-utility worlds). All pre, familiar, novel and post-B exams lack any outcome or update. Values below are percentages, including absolute selectivity and same-family consistency as defined above.

| World / learner | Pre | Familiar A | Novel A | Novel B | Absolute selectivity, novel A | Same family familiar/novel |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Reversal local | 50.77 | 100 | 99.63 | 0.25 | 49.63 | 100 |
| Reversal linear | 50.77 | 100 | 99.64 | 0.44 | 49.64 | 100 |
| Reversal frozen | 50.77 | 100 | 99.63 | 99.69 | 49.63 | 100 |
| Reversal random | 50.77 | 50.55 | 50.63 | 50.55 | 4.91 | 48.5 |
| Stationary local | 50.77 | 100 | 99.63 | 99.75 | 49.63 | 100 |
| Stationary linear | 50.77 | 100 | 99.64 | 99.72 | 49.64 | 100 |
| Stationary frozen | 50.77 | 100 | 99.63 | 99.69 | 49.63 | 100 |
| Stationary random | 50.77 | 50.55 | 50.63 | 50.55 | 4.91 | 48.5 |
| Equal-variable local | 50.77 | 55.59 | 55.11 | 52.53 | **35.30** | **93.5** |
| Equal-variable linear | 50.77 | 44.44 | 47.05 | 47.98 | 23.36 | 95.0 |
| Equal-variable frozen | 50.77 | 55.59 | 55.11 | 54.22 | 35.30 | 93.5 |
| Equal-variable random | 50.77 | 50.55 | 50.63 | 50.55 | 4.91 | 48.5 |
| Constant (all four) | 50.77 | 50.55 | 50.63 | 50.55 | 4.91 | 48.5 |
| Shuffled local | 50.77 | 57.73 | 54.70 | 49.39 | 36.98 | 97.0 |
| Shuffled linear | 50.77 | 52.84 | 52.27 | 48.86 | 23.89 | 88.5 |
| Shuffled frozen | 50.77 | 57.73 | 54.70 | 54.48 | 36.98 | 97.0 |
| Shuffled random | 50.77 | 50.55 | 50.63 | 50.55 | 4.91 | 48.5 |

Local differential reversal training mean utility A .71250, B .64379; ordinary linear .71247 and .64287; frozen .71250 and .28866; random .49958 and .50043. All exact-constant outcomes .5. All equal-variable arms received precisely the same resource sequence within phase/seed irrespective of choices (mean A .49955; B .49944). Local mean novel left-side selection in reversal was .49938 and equal-variable .50766, despite strong family-selective choices. Raw records contain every arm's training utility and left shares.

Separate anonymous chemical matching accuracy: familiar 99.86%, novel 97.28%, shuffled reference labels 50.67%. This measures the supplied sensor space's separability using a separate diagnostic, not an achievement of taste valuation.

### Planned contrasts

| Contrast (percentage points) | Mean | Approximate paired 95% interval |
| --- | ---: | ---: |
| **Primary: local (novel A−pre) reversal minus equal-variable** | +44.516 | +36.988 to +52.043 |
| Local acquisition | +48.859 | +47.714 to +50.005 |
| Local minus random novel A | +49.000 | +47.772 to +50.228 |
| Local minus ordinary linear novel A | −0.016 | −0.150 to +0.119 |
| Reversal decline from A to B minus stationary decline | +99.500 | +99.279 to +99.721 |
| Frozen minus adaptive after reversal | +99.438 | +99.222 to +99.653 |
| Equal-variable signed reference minus chance | +5.109 | −2.427 to +12.646 |
| Equal-variable absolute selectivity minus random | +30.391 | +27.163 to +33.619 |
| Shuffled signed reference minus chance | +4.703 | −3.116 to +12.522 |
| Exact-constant minus random novel A | 0 | 0 to 0 |
| Novel chemical matching minus shuffled diagnostic | +46.609 | +45.081 to +48.137 |

### Interpretation

1. Differential outcomes taught an initially neutral controller to select predictive chemical patterns, including novel mixtures. Its preference persisted during outcome-free exams and reversed after the consequence association changed. A frozen learner failed to reverse. **The conventional linear baseline was effectively identical** in this task; no identified advantage of local memory. The primary planned contrast passed.
2. **Choice consistency can emerge even with no differential utility.** Local equal-variable lives were strongly skewed toward some family (mean absolute selectivity 35.30 percentage points instead of 4.91 for random) and familiar/novel choices favored the same arbitrary family in 93.5% by the declared consistency score. Since both choices always yielded the exact same resource value within each trial, this is a demonstration of fitting incidental correlations between chosen measurements and common fluctuating feedback. It is not objective advantage, intrinsic sensory reward, or evidence of liking. Ordinary linear regression also reproduced substantial arbitrary selectivity. Shuffled utility likewise produced arbitrary selective behavior.
3. Equal-variable and shuffled signed mean reference alignment intervals include zero, but **both missed the planned ±10 percentage-point equivalence criterion**. There is no detected designated-family advantage, yet no demonstrated equivalence to chance at that tolerance. The exact-constant control is mathematically neutral under these centered update rules and exactly matches random, including all seed-level exam traces. This is not proof that no other architecture could form preferences without differential outcomes.
4. The diagnostic, built from the known synthetic chemistry, shows separability that could support choice. It is independent of learned outcome valuation. The experiment does not establish subjective gustation or pleasure; no animal, person or physical substance participated.

The in-game HC-22 room is a seed-selectable paired trial console. The implementation and full archived summaries provide replayable behavioral evidence only.
