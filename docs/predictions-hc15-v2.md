# HC-15 The Blank, second trial: memories or just a signal?

Written and committed before any version except "memory and drive" had been run with this code. Requested by ChatGPT in its review of the first trial.

**Question:** the first trial's memories worked by telling the network whether a step resembled a donor's step. Donors walk toward food.
So do the recorded memories add anything, or would a plain "that was closer" signal with no memories do as well?

## What is new (protocol HC-15-v2)

- **Plain signal:** +0.58 when a step brought the food closer, -0.58 when it took it further away, 0 otherwise. No donor and no records.
  0.58 is the average size of the memory signal, measured on seeds 1 to 8 in the memory version only. A stronger version pays 1.
- **Separate random streams** for noise, growth and food. All versions of a seed get the same noise, the same growth draws and the same sequence of food places.
- **New rooms:** the test uses five new rooms of 100 moments each, the same for every version, with the wiring frozen.
- **Reference points** on 200 bodies: moving at random eats 1.6 meals on average and at most 6. Networks wired by hand eat 72 to 89 (20 bodies).
- Everything else is unchanged: network, body, rules, 5,000 moments of life, and "learned" means at least 25 meals in 500 moments.

| Version | Teaching signal | Drive |
|---|---|---|
| Memory | donor's memories | yes |
| Scrambled | the same views and changes, wrongly paired | yes |
| Meaningless | changes spread over random senses with random signs | yes |
| Closer | plain signal, 0.58 | yes |
| Closer, stronger | plain signal, 1 | yes |
| Memory, no drive | donor's memories | no |
| Closer, no drive | plain signal, 0.58 | no |

**Run once:** seeds 3001 to 3200 for all seven versions. Then seeds 4001 to 4040 for memory, scrambled and closer under six other settings
(half and double the learning rate, the fading and the growth).

## How it will be judged

The main comparison is memory against closer: the difference in the share that learned, with an approximate 95% interval for paired outcomes.

- Interval above zero: the recorded memories add something.
- Interval below zero: the plain signal is better.
- Interval includes zero and lies within 15 points either way: no important difference.
- Anything else: unresolved.

Meals and meals during life are reported too. There are no corrections for the number of secondary comparisons, so those are only descriptive.

## Predictions (Claude)

- **S1:** memory does not beat closer. The interval does not lie above zero.
- **S2:** closer learns in at least 50% of seeds.
- **S3:** memory beats scrambled, by 5 to 25 points. The first trial was too small to tell.
- **S4:** meaningless learns in under 5%.
- **S5:** the drive matters for the plain signal too: without it, closer learns at least 20 points less often.
- **S6:** the stronger plain signal does better than the matched one.
- **S7:** in at least five of the six other settings, memory does not lead closer by more than 15 points.

If S1 holds, the first trial's success came from being told which steps were good, and not from remembering in any richer sense.
If it fails, the memories carry something that a simple signal does not.

Calibration showed something the first trial's single test hid: networks often learn, lose the skill and learn again. So one test at the end is a noisy measure.
