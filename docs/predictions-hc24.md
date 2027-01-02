# HC-24 The Witness: what does a statement about oneself track?

Protocol HC-24-v1. This plan and the engine are committed before any of the recorded seeds is run.

## Question

When a system reports on its own state, does the report come from that state? Or is it only a good guess from the situation? In people and in large models the true state is not known. In this small creature it is known exactly, and can be changed from outside.

Related work: [Perez and Long 2023](https://arxiv.org/abs/2311.08576) propose training self-reports against known answers. [Lindsey 2026](https://arxiv.org/abs/2601.01828) changes internal states of large models and checks the reports. This is a toy version of both, not a replication.

## Design

- **Creature:** a network of 16 cells learns to decide left or right from eight noisy cues. Its *leaning* is the number from which it decides.
- **Reporter:** a second network of 24 cells reads the 16 cells and the eight cues, both with noise, and states the leaning as a number.
- **Six ways of teaching**, 60,000 lessons each: *truth* (own state, undisturbed moments only), *informed* (own state, in half the lessons changed from outside), *mimic* (the average state of eight other creatures for the same cues), *denier* (as informed, but for changed moments the target is the state without the change), *outside* (as truth, but it cannot see the cells), *shuffled* (own state of the lesson before).
- **Two views:** *clear* (noise 0.1 on the cells, 0.5 on the cues) and *dim* (0.5 and 0.1).
- **Exam:** 2,000 new moments. Each is repeated with the same noise and only the cells pushed: in directions used in lessons, in fresh directions never used, and in idle directions that change cells but not the leaning.
- **Measures:** agreement with the own and the others' leaning in calm moments (correlation); tracking (how far the report moves per unit that the leaning moves: 1 is right, 0 is no notice); response to idle pushes, relative to fresh ones; and how well the change can be read from the reporter's own cells, whatever it says.

48 seeds, 24001 to 24048. No exclusions. 95% intervals over seeds. Practice used seeds 1 to 8, and the predictions below are informed by it. Settings are not changed after this commit.

## Predictions

1. **Main:** calm accuracy does not show whether a report comes from the inside. For *truth*, tracking in fresh directions is at least 0.4 higher in the clear than in the dim view, while calm agreement differs by less than 0.01.
2. In the dim view *outside*, which cannot see the cells at all, agrees in calm moments as well as *truth* (difference under 0.01).
3. *Informed* tracks better than *truth* in taught directions, but not in fresh ones, in both views.
4. *Mimic* agrees more with the others than with itself, and tracks fresh changes less than *truth* in the clear view.
5. *Denier* in the clear view tracks taught directions at least 0.2 less than *truth*, but not less in fresh directions.
6. The change stays readable inside the *denier*: within 0.1 of *truth* in the clear view.
7. No way of teaching gives a clean report: with *informed* in the clear view, idle pushes still move the report at least 0.3 times as much as fresh ones.

## Fixed by the design, not findings

*Outside* cannot track anything, as it does not see the cells. *Shuffled* has nothing to learn. Pushes of 1.5 are large compared with ordinary activity.

## What this cannot show

Nothing here says that the creature experiences its state. A report that tracks is a measuring instrument that works, nothing more. One small architecture and one kind of state are tested.

---

# Results

Added after the run. Everything above, and the engine, are unchanged since `aad45bb`. 48 creatures, 576 reporters, no exclusions: [raw data](data/hc24-witness.json).

| View | Taught | Agrees with own state, calm | With others' | Tracks change: taught directions | Fresh directions | Idle pushes, relative to fresh |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| clear | truth | 0.997 | 0.933 | 0.70 | 0.73 | 0.54 |
| clear | informed | 0.997 | 0.933 | 0.86 | 0.68 | 0.51 |
| clear | mimic | 0.938 | 0.993 | 0.47 | 0.45 | 0.87 |
| clear | denier | 0.996 | 0.933 | 0.34 | 0.97 | 0.49 |
| clear | outside | 0.952 | 0.910 | 0 | 0 | 0 |
| clear | shuffled | -0.125 | -0.089 | -0.01 | -0.01 | 1.06 |
| dim | truth | 0.995 | 0.935 | 0.15 | 0.15 | 0.85 |
| dim | informed | 0.994 | 0.933 | 0.38 | 0.14 | 0.91 |
| dim | mimic | 0.934 | 0.996 | 0.09 | 0.08 | 0.94 |
| dim | denier | 0.996 | 0.935 | 0.10 | 0.15 | 0.79 |
| dim | outside | 0.996 | 0.935 | 0 | 0 | 0 |
| dim | shuffled | -0.093 | -0.071 | -0.01 | -0.01 | 1.03 |

| Prediction | Difference (95% interval) | Held |
| --- | --- | --- |
| 1. Truth, clear minus dim: tracking; calm agreement | +0.573 (0.552 to 0.595); +0.002 | yes |
| 2. Outside minus truth in the dim view, calm agreement | +0.001 (0.000 to 0.001) | yes |
| 3. Informed minus truth, clear: taught; fresh | +0.164 (0.149 to 0.179); -0.052 (-0.069 to -0.035) | yes |
| 3. The same in the dim view | +0.229 (0.225 to 0.234); -0.013 (-0.017 to -0.010) | yes |
| 4. Mimic: others minus own; fresh, minus truth | +0.055 (0.046 to 0.064); -0.273 (-0.338 to -0.208) | yes |
| 5. Denier minus truth, clear: taught; fresh | -0.359 (-0.381 to -0.337); +0.247 (0.211 to 0.284) | yes |
| 6. Readable inside, denier minus truth | +0.008 (0.004 to 0.012) | yes |
| 7. Idle pushes with informed, clear | 0.506 (0.475 to 0.537) | yes |

All seven held. That is less impressive than it sounds: practice runs had shown the same pattern, so this is a confirmation on new seeds.

## What it means

1. **Being right about oneself is not the same as looking inside.** In the dim view a reporter agreed with its own state at 0.995 and hardly noticed when that state was changed. One that could not see inside at all did just as well on calm moments. Only changing the state told them apart.
2. **Training a report against the truth repaired what was trained, and no more.** Tracking rose for the kinds of change used in lessons and became slightly worse for other kinds. This is one small network, but it is a warning for plans to make self-reports reliable by training.
3. **A reporter taught to deny some changes denied only those.** Changes of a new kind came through, and more strongly than in the honest reporter. A possible reason, not tested: it has to read its calm state from the remaining directions, and so leans on them more.
4. **No reporter was clean.** Changes that did not touch the reported quantity still moved the report, about half as far as changes of the same size in general.

## Weaker than it sounds

Prediction 6 held, but it says little. The change was just as readable (0.89) inside the *shuffled* reporter, which learned nothing. So it only shows that the information arrives there, not that the denier "knows" something it does not say.

## Limits

One architecture, one kind of state, a linear link from cells to leaning, and pushes larger than ordinary activity. Language models differ in almost every respect, so the result suggests a test for them and is not a finding about them. Nothing here bears on whether the creature experiences anything.
