# Proprioception Lie — headless pilot protocol v1

Provisional chamber name, no number reserved. Question: can a controller infer whether a reversible change is in its own actuator mapping, its proprioceptive readout, or the external task reference mapping? This extends HC-06 (one polarity) rather than measuring subjective selfhood.

Reference: Bongard, Zykov & Lipson (2006), *Resilient machines through continuous self-modeling*, https://pubmed.ncbi.nlm.nih.gov/17110570/. This deliberately tiny symbolic world is not a reproduction of that robot.

## World and interventions

All directions are discrete quarter-turns (0, 1, 2, 3; arithmetic modulo 4). A hidden body rotation B maps a motor command u to a real displacement u+B. A proprioceptive readout rotates the real displacement by P; an external grid maps the same displacement into a reference frame by W. The observable active proprio and grid reports are u+B+P and u+B+W. A passive calibration fixture can apply a commanded **known** real displacement u without activating the body; its corresponding reports are u+P and u+W. The experiment assumes the fixture is independently reliable. This models a particular family of functional changes, not real injury or pain. It cannot distinguish other physical mechanisms with the same observable mappings.

At the start of each episode the formerly intact apparatus has one hidden condition; no condition name, hidden factors, target truth or evaluation feedback enters the learners' fitting interface. Condition order is fixed for the experiment runner only; learners are fresh in every episode. For a seed-specific k uniformly drawn from 1,2,3, conditions are intact (0,0,0), body (k,0,0), proprio (0,k,0), grid (0,0,k), and both-reports (0,k,k), in B,P,W order. The last is an exact **active observational twin** of body, and noise uses common streams so their active observations match exactly. More generally, active observations are invariant under (B,P,W)→(B+d,P−d,W−d), so no active-only learner should confidently distinguish these.

Each episode gets 24 scalar reports. In active-only, 12 randomly oriented motor commands each produce two reports. In anchor-P, the first ten active pairs are followed by four proprio-only known fixture movements. In anchor-both, the first ten active pairs are followed by two proprio-only and two grid-only fixture movements. Direction is uniformly random per movement, independently keyed by seed and movement index; observation noise is independently keyed by seed, movement and channel, with probability 0.80 the correct rotation is observed and 0.20 uniformly distributed among the three wrong rotations. All model arms see the same report sequence, and schedules share their initial ten active pairs. Sample counts are matched but actual active/passive movements differ; no claim that their physical costs are equal.

Held-out exam: learners freeze after calibration. For 16 fresh uniformly chosen target directions (different seed stream), separately select a motor command to reach (a) a fixture-frame physical target and (b) an externally labeled target. The true mappings, not noisy observations, score whether the chosen commands would reach them. Learners receive no mid-exam feedback. Also evaluate the probability assigned to the true passive grid transform, a withheld context in anchor-P. No transfer to unmodeled geometry is claimed.

## Models

- **Factor model:** enumerate all 4³ B,P,W triples with uniform prior, not just the five experimental conditions. Multiply the correct symmetric noise likelihood for the observed report minus command (0.8 if matching the mode's implied transform, 0.2/3 otherwise). Normalize. Marginalize posterior to body, active-grid, and passive-grid transforms. Declare complete factor classification only when posterior mass of one triple ≥0.8; otherwise abstain. No introspection prompt or labels are supplied.
- **Independent map (ordinary adaptive predictor):** independent uniform 4-way posteriors over each of active-proprio, active-grid, passive-proprio, passive-grid maps, same likelihood. For a physical-target action readout, compute the difference between each active/passive pair of map posteriors and use the sharper of the two resulting body marginals (max probability, tie→proprio). External target uses the active-grid map directly. Passive-grid prediction uses its own map (uniform when unobserved). No complete-factor classifier claimed for this arm.
- **Composition control:** starts with the independent map posteriors but at readout multiplies probabilities on triples of consistent factors and renormalizes. This is a strong, ordinary algebraic control and should agree with the factor model up to rounding; factorization is not given a special label or performance advantage here.
- **Frozen:** maps stay identity, ignores evidence. **Oracle:** true maps directly supplied as positive control, not fair competition.

Body and external MAP actions: choose largest posterior mass, and resolve numerical ties within 1e-12 uniformly using a seed-keyed random draw shared across arms. Take the inverse rotation of the selected transform for each target. Fit accepts only (mode, command, observed direction), not an episode, condition, truth or fixture displacement beyond the known command. Same data and target/action budget; exact finite inference for all arms, computational complexity not matched (64 joint hypotheses vs 16 independent map values, plus 64 candidate consistency projections). No compute-efficiency claims.

## Frozen analysis before confirmatory seeds

No practice data consulted. Run all 128 seeds 16001–16128, fixed count, all five intervention conditions and all three schedules (1,920 matched episodes, 9,600 arm scores). No optional stopping. Report paired seed-level contrasts (average per seed over five conditions, then 95% normal approximate intervals using sample SD/sqrt(128)).

Primary contrasts:
1. Factor body true-marginal mass, anchor-both minus active-only. Prediction >0.30. This quantifies inferential calibration relative to latent truth; active-only body mass should be exactly 0.25 by symmetry. In active-only, complete-factor declaration rate should be zero. Report full-factor declaration/accuracy separately (including rate of wrong confident declarations). No apparent agency claim.
2. Factor minus independent-map probability assigned to the true passive-grid transform in anchor-P. Prediction >0.20 (a **compositional inference** advantage; ordinary composition control should erase it).
3. Factor minus independent-map physical target hit fraction in anchor-both. Direction predicted positive but may be small or zero; no claim of superiority if interval includes zero. Report external hit fraction and frozen/oracle controls for all schedules. Prediction: active-only can achieve good external control despite body uncertainty (mean external hits >0.8). A simple reactive mapping can therefore succeed without separate source attribution.

Composition-model predictions (body, active-grid, passive-grid, complete triple and actions) expected numerically identical to factor model because the two computations use the same likelihood and consistency structure. Verify directly. Check active twin equality and ambiguous posterior invariance as structural tests. Export each seed/condition/schedule, ground truth, evidence count, posterior diagnostics, decisions and exam results to deterministic JSON, with enough seed/parameters to reconstruct evidence.

Any finding concerns source attribution within a finite, correctly specified sensorimotor model with an independent anchor. It does not establish a general self-model, phenomenology, emotion, consciousness, or even source identifiability without assumptions.

---

# Recorded results (post-registration)

The protocol above was published before data collection at `dd9cef90e88e2162786d3eeb2927481a8a545fa1`; implementation and practice checks at `1dfd0d25e64ba7c14f78f739cd28372c85edaf26` also preceded the confirmatory run. Raw records: [active-only](data/proprioception-activeOnly.json), [anchor-P](data/proprioception-anchorP.json), [anchor-both](data/proprioception-anchorBoth.json). Each contains 640 episodes × five arms; all 1,920 episodes × five arms can be replayed with the test. No chamber number/UI assigned; this is a headless experiment.

| Registered contrast | Paired difference (95% approximate interval) | Outcome |
|---|---:|---|
| 1. Factor true body mass, both anchors − active-only | +0.668 (+0.632, +0.704) | Held; active body mass exactly 0.25 |
| 2. Factor − independent direct passive-grid mass, anchor-P | +0.672 (+0.639, +0.705) | Held; ordinary composition control erased the difference |
| 3. Factor − independent physical hit fraction, both anchors | +0.016 (−0.011, +0.043) | No detected difference |
| Active-only factor external hit fraction | 1.000 | Held (>0.8) |

For the registered paired intervals, the unit is seed (128 independent seed values), with mean computed across the five conditions within each seed. No interval uses 16 exam targets as independent observations: because the transformation is a global quarter-turn, hit fractions are all or none within a fitted episode.

| Schedule | Learner | True body probability | True passive grid probability | Physical hit fraction | External hit fraction |
|---|---|---:|---:|---:|---:|
| Active-only | Factor / composition | .250 | .250 | .233 | 1.000 |
| | Independent | .250 | .250 | .233 | 1.000 |
| | Frozen | .800 | .600 | .800 | .400 |
| | Oracle | 1.000 | 1.000 | 1.000 | 1.000 |
| Anchor-P | Factor / composition | .922 | .922 | .950 | 1.000 |
| | Independent | .922 | .250 | .950 | 1.000 |
| | Frozen | .800 | .600 | .800 | .400 |
| | Oracle | 1.000 | 1.000 | 1.000 | 1.000 |
| Anchor-both | Factor / composition | .918 | .918 | .925 | 1.000 |
| | Independent | .885 | .781 | .909 | 1.000 |
| | Frozen | .800 | .600 | .800 | .400 |
| | Oracle | 1.000 | 1.000 | 1.000 | 1.000 |

| Schedule | Factor/composition: declared / 640 | Correct declarations | Wrong confident declarations |
|---|---:|---:|---:|
| Active-only | 0 | 0 | 0 |
| Anchor-P | 600 | 585 | 15 |
| Anchor-both | 605 | 580 | 25 |

The mean probability on the full true factor triple is .249 active-only, .920 anchor-P, .917 anchor-both. Thus even in the calibrated regimes, correct factor attribution is not guaranteed. Frozen declares the identity triple in all 640 episodes, of which 512 are wrong, and the privileged oracle declares all correctly.

The direct and compositional controls use the same data. Across every recorded episode the factor and composition arms agreed on every declaration, body/grid decision and hit; the largest absolute discrepancy in the four archived probability measures was 2.34e-15 (floating point).

## Interpretation and further controls

- **Attribution is not control.** The active-only factor and direct controllers hit every external target, despite having no identifiability of B separately. A physical body alteration and a matched pair of readout alterations had exactly the same active report sequence. The factor model abstained on every complete attribution there, as it should.
- **An independent anchor changes what can be inferred.** With only the proprio fixture, the passive-grid measurement can be inferred through composition even though it never appeared in the evidence. This is not a mysterious self mechanism: the ordinary consistency projection does exactly the same Bayesian calculation. With both fixtures, physical control was not detectably better than the ordinary independent controller.
- **Condition imbalance matters.** Four of the five named intervention conditions keep B at identity, so frozen physical hit fraction is .800, not .25. Active-only uniform inference deliberately does not exploit the runner's condition mixture. Exploratory stratified physical hits in body-change trials: active-only .258, anchor-P .938, anchor-both .938, frozen .000; independent anchor-both .922. The active-only frozen control is superior on the overall physical hit metric while making no source inference. These stratified figures are descriptive, not additional registered tests. Do not claim uniform priors calibrated to the nonuniform study mixture.
- The correct, known model family and reliable fixture are supplied by design; neither the distinction between factors nor the fixture is learned from scratch. Holding out the passive grid context is a composition test in the same rotation family, not novel locomotor geometry. External grid and sensor faults that yield the same readouts cannot be separated. The perfect external score at this sample budget also leaves little room for a gain there.
- More demanding future directions: randomize all latent rotations independently and compare with empirical priors; introduce rotations outside the family, varying time lags, noncommuting maps, asymmetric noise, and uncertain fixture calibration; explicitly count different action costs. Only then ask whether a learned self/world factorization generalizes beyond these four-direction transformations.

Reproduce directly:

```sh
node --experimental-strip-types scripts/run-proprioception-lie.ts
node --experimental-strip-types scripts/summarize-proprioception-lie.ts
npm test -- src/game/consciousness/proprioceptionLie.test.ts
```

No replay data is fed to the learners; the test recomputes every record. Do not regenerate these same seeds for a claim of new independent replication.
