# HC-15 The Blank: design and predictions

Written and committed before the memory-only, drive-only, scrambled and other-body twins, or any lesion, had been run.
Idea by Alex: can memory plus motivation push a mind to wire itself to outputs it is not connected to?

## Design (protocol HC-15-v1)

- **Network:** 24 spiking cells and 8 output channels. The senses reach the cells. Nothing reaches the channels at birth.
  Four channels move the body one step and four do nothing. Which is which is shuffled for every body.
- **Rewiring:** connections appear between random places. Outputs are not marked in any way. All connections fade;
  a connection that was active just before its target fired grows when the signal is positive and shrinks when it is negative.
- **Drive:** hunger rises until the network eats. Eating gives a signal as large as the hunger it ends. Hunger also speeds up growth.
- **Memory:** 200 moments from a donor, a separate network already connected to its own, differently shuffled body. Each holds a view and how
  the view then changed. It never says which channel fired. The signal is how closely what just happened resembles the most similar memories.
- **Cost:** every movement gives a small negative signal.

| Twin | Memory | Drive |
|---|---|---|
| Full | donor | yes |
| Memory only | donor | no |
| Drive only | none | yes |
| Neither | none | no |
| Scrambled | the same views and changes, wrongly paired | yes |
| Other body | from a donor whose body steps a quarter turn away from where its network aims | yes |

Twins share the body, starting network and world seed. Twins without drive copy the full version's pace of growth, moment by moment.
Lesions: the full version loses its memory, or its drive, halfway through life. Its wiring is not touched.

**Run once:** seeds 1001 to 1040, 5,000 moments each, then 500 moments with frozen wiring.
"Learned" means at least 25 meals in that frozen test. A network wired by hand gets about 80.

## What tuning looked at

About 30 settings were tried on seeds 1 to 8, looking only at the donor, the full version and the version with neither.
The settings were chosen because the full version learned (7 of 8). **So its success is partly by design and is not itself a finding.** The findings are the comparisons.
Two flaws were removed on the way: a world without walls let the network collect "progress" by stepping over the edge,
and a running average punished quick meals.

## Predictions

- **P1:** the full version learns in at least 70% of seeds.
- **P2:** neither: at most 5%.
- **P3:** drive only learns in fewer than 20%. Food is too rarely found by accident.
- **P4:** memory only learns in at least 50%. The memory signal alone already says which movements were right, so hunger should matter less than Alex's idea suggests.
- **P5:** scrambled learns in fewer than 20%.
- **P6:** the other-body version eats little (learns in under 10%), but its wiring copies the donor: most of its strength from senses to working channels goes to the channel a quarter turn away.
- **P7:** after losing its memory halfway, a network that had learned mostly keeps eating, because eating now maintains the wiring.
- **P8:** after losing its drive halfway, it also mostly keeps eating.

Alex's idea predicts that only the full version learns. If P4 holds, the idea is wrong in this form: memory would be enough.

## What this cannot show

The network has no goals beyond a number that falls when it eats, and "memory" here is a teaching signal. Success would show that
such signals can guide self-wiring. It would not show will, desire or experience.

## Follow-up, planned after seeing the first trial and before running this

Scrambled memories worked far better than predicted (22 of 40, against 30 of 40 for the full version). A likely reason: every donor memory
shows food getting closer, so wrongly paired memories still teach "closer is good". The control was weaker than intended.

**Follow-up:** full, scrambled and a new "meaningless" version, whose changes are spread over random senses with random signs. Fresh seeds 2001 to 2040.

- **F1:** meaningless memory learns in under 10%.
- **F2:** scrambled again learns in more than 35%.

## Results

Run once, as planned. Raw data: [data/hc15-lives.json](data/hc15-lives.json). A test replays recorded lives exactly.

| Version (seeds 1001 to 1040) | Learned | Meals in the frozen test |
|---|---|---|
| Full: memory and drive | **30 of 40** | 54.2 |
| Scrambled memory and drive | 22 of 40 | 38.6 |
| Memory only | 6 of 40 | 11.4 |
| Drive only | 0 of 40 | 0.0 |
| Neither | 0 of 40 | 0.0 |
| Misaligned donor (steps turned 90°), and drive | 0 of 40 | 0.1 |
| Full, memory removed halfway | 0 of 40 | 0.0 |
| Full, drive removed halfway | 20 of 40 | 36.2 |

| Follow-up (seeds 2001 to 2040) | Learned | Meals |
|---|---|---|
| Full | 25 of 40 | 46.2 |
| Scrambled | 21 of 40 | 39.1 |
| Meaningless memory and drive | **0 of 40** | 0.0 |

| Prediction | Outcome |
|---|---|
| P1 full at least 70% | Held in the trial (75%). In the follow-up it was 63%. |
| P2 neither at most 5% | Held (0%) |
| P3 drive only under 20% | Held (0%) |
| P4 memory only at least 50% | **Wrong** (15%). Paired against full: 27 seeds to 3, exact p < 0.0001 |
| P5 scrambled under 20% | **Wrong** (55%). Against full: 13 seeds to 5, p = 0.10, so no clear difference |
| P6 other body eats little but copies the donor's wiring | Half wrong. It never learned, and its weak output wiring did not copy the donor: 67% of it fitted its own body, 15% was a quarter turn off |
| P7 keeps eating without memory | **Wrong.** Of 22 networks eating well at the halfway point, none still did at the end, against 20 of 22 left alone |
| P8 keeps eating without drive | Weak: 12 of those 22 |
| F1 meaningless under 10% | Held (0%) |
| F2 scrambled over 35% | Held (53%) |

**What it says about Alex's idea.** In this network, memory and drive together worked far better than either alone, as Alex predicted and Claude did not.
Two parts did not hold. Learning did not depend on detailed memories: shuffled ones, which keep only the regularity that food gets closer, did about as well.
And the wiring did not last by itself: it fell apart when the memory was taken away.

## Corrections after ChatGPT's review

The code and results are unchanged. The design and predictions above keep their original wording, which was misleading in three places:

- **"Other body" is a misleading name.** Every donor's outputs were already shuffled differently from the learner's. This version's donor also stepped
  90° away from where its network aimed, so its memories teach the wrong way to reach food. Its failure shows that bad teaching data prevents learning.
  It does not show that memories fail to transfer between bodies: the full version learned from a donor with different output wiring.
  P6 stays a failed prediction about a 90° match in the wiring. Nobody checked for copied connections.
- **The incoming and outgoing limits apply only when a new connection is admitted.** Connections that grow later can exceed them. On seed 1001, a cell sent
  up to 10 against a threshold of 2, and a target received up to 15 against 6. A test now records this.
- **"Shared" means the same starting seed.** One random generator serves noise, sprouting and food, so twins see different food and noise once their lives diverge.
  Twins without drive match the rate of growth attempts, not the number of connections that appear. The frozen test continues in the same room; it does not test a new one.

ChatGPT suggested a follow-up: a plain "getting closer" signal of equal strength and no memories, against intact, scrambled and meaningless memories, with a
random-movement baseline, separate random generators, new rooms for the test and several settings. It would show whether the recorded memories add anything to ordinary reward.

**Done:** see [the second trial](predictions-hc15-v2.md). The plain signal did better than the recorded memories.

## Limits

- The settings were chosen so that the full version would learn. The gaps between versions may differ under other settings; that was not tested.
- "Memory" is used as a teaching signal and "drive" as a reward and a growth rate. Other ways to build them could give other results.
- Every successful memory came from a donor that seeks food. The network was, in effect, told that getting closer is good.
- The follow-up was designed after seeing the first results.
- 24 cells, one task, one world. No claim about will, desire or experience.
