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

## Results

Run once, as planned, after the predictions were pushed (`09fa376`). Raw data: [data/hc15-signal.json](data/hc15-signal.json), 2,120 lives. A test replays recorded lives exactly.

| Version (seeds 3001 to 3200) | Learned | Meals in new rooms |
|---|---|---|
| Closer: plain signal, no memory | **140 of 200 (70%)** | 53.0 |
| Closer, stronger | 126 of 200 (63%) | 48.3 |
| Memory | 114 of 200 (57%) | 42.0 |
| Scrambled memory | 111 of 200 (56%) | 41.4 |
| Closer, no drive | 41 of 200 (21%) | 15.6 |
| Memory, no drive | 34 of 200 (17%) | 12.6 |
| Meaningless memory | 0 of 200 | 0.3 |

| Comparison | Difference in share that learned | 95% interval |
|---|---|---|
| **Memory minus closer (main)** | **-13 points** | **-22 to -4** |
| Memory minus scrambled | +1.5 points | -8 to +11 |
| Closer with drive minus without | +50 points | +41 to +58 |
| Memory with drive minus without | +40 points | +31 to +49 |
| Stronger closer minus matched | -7 points | -16 to +2 |

| Other settings (40 seeds each) | Memory | Scrambled | Closer |
|---|---|---|---|
| Half the learning rate | 20 | 8 | 24 |
| Double the learning rate | 22 | 17 | 25 |
| Half the fading | 23 | 17 | 24 |
| Double the fading | 26 | 18 | 29 |
| Half the growth | 22 | 12 | 21 |
| Double the growth | 22 | 24 | 23 |

| Prediction | Outcome |
|---|---|
| S1 memory does not beat closer | Held. The plain signal was better |
| S2 closer at least 50% | Held (70%) |
| S3 memory beats scrambled by 5 to 25 points | **Wrong** at the main settings (1.5 points) |
| S4 meaningless under 5% | Held (0%) |
| S5 closer loses at least 20 points without drive | Held (50 points) |
| S6 stronger signal does better | **Wrong.** It did no better, and may do worse |
| S7 memory leads by at most 15 points in five of six settings | Held in all six. Its largest lead was 2.5 points |

## What it means

- **The recorded memories were a teaching signal.** Being told "that was closer" works at least as well. In the first trial the network did not
  benefit from remembering in any richer sense, and calling the signal "memory" gives it too much credit.
- **The drive matters.** This part of Alex's idea held again, now with new seeds, new rooms and a different teaching signal.
- **Whether pairing matters is open.** At the main settings there was no detected difference between scrambled and intact memories, which does not show that they are equal.
  Scrambled memories also gave a weaker signal (0.39 against 0.61 on average, noted by Grok), so this comparison partly measures signal strength. Under five of the six other settings
  they learned less often. That pattern was not predicted and the groups are small, so it needs its own test.

## Limits

- The plain signal is given by the experimenter, who knows where the food is. It is not something the network works out.
- The comparison is with memories used as a similarity score. Memories used in another way, for example to plan or to recall a place out of sight, were not tested.
  This task never needs them: the food can always be sensed.
- The matched strength is an average. The memory signal varies from step to step, and the plain one does not.
- "Drive" combines a reward for eating with faster growth when hungry. This trial does not separate them.
- One small network, one task. No claim about will, desire or experience.

**A fair test of memory needs a task that cannot be solved without it,** such as food that is hidden after a glimpse, with memories the network records itself.
