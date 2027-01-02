# HC-23 The Ensemble: three tested parts in one creature

Written and committed before the recorded run, in `8eb03f8`. There it was called HC-22. ChatGPT had already given that number to The Palate, so this became HC-23 while the run was going on. In the code, telemetry of when the hunch speaks was added for the display, and one threshold was rewritten in an equivalent form. The recorded lives that the tests replay come out the same.

Earlier trials tested parts one at a time. Alex approved putting those that did well into one creature. The question: do they help each other, or get in each other's way?

## Design (protocol HC-23-v1)

One room, one body and the learning rule of HC-19 and HC-20. Food and water pay only when they are the greater need, so needs and places have to be combined. Finds are forgotten in a new room.

| Part | With it | Without it | From |
| --- | --- | --- | --- |
| Filter | reports count by a rule learned from what the body found | all reports count the same | HC-20, second trial |
| Hunch | heads for one made-up place, kept until reached, while the creature is not sure of food nor of water | nothing | HC-20, third trial |
| Meeting place | 10 private cells for each process, joined in a layer of 25 cells (1,905 weights) | 25 private cells for each, votes added up (1,880 weights) | HC-19, second trial |

All eight combinations, in two surroundings: **quiet** (sight and two memories) and **noisy** (also 20 phantoms that hold on to made-up places). Each creature learns for 240,000 moments in its surroundings and is tested for 24,000 in held-back rooms. Measure: worth per 100 moments. The complete creature is also tested with its filter or its hunch taken away.

**Two dependencies that are built in, not found:**

- The hunch listens only to how sure the creature's own filter is. Among phantoms somebody always reports, and an open filter takes that as sure. So in noise a hunch without the filter never speaks. Those creatures equal the ones without a hunch. They are not run twice, and a test checks it.
- In quiet, all three reports are true and never contradict each other, so the filter has next to nothing to do there.

**Run once:** seeds 22001 to 22048, 14 creatures for each.

**Seen beforehand:** practice seeds 1 to 3 with short lives, and 1 to 4 with full lives. The learning rate is the one chosen for this task in HC-19. The length of life was raised to that of HC-19 after the short lives scored low. The cut for "not sure" (0.5) was set once and not tuned. Practice means of four seeds, in the order filter, hunch, meeting place (1 is with):

| | 000 | 100 | 010 | 001 | 110 | 101 | 011 | 111 |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| quiet | 0.91 | 0.94 | 1.02 | 1.96 | 1.18 | 1.82 | 1.96 | 2.02 |
| noisy | 0.51 | 0.74 | = 000 | 0.59 | 1.05 | 1.24 | = 001 | 1.36 |

The predictions are therefore not blind.

## How it will be judged

Paired by seed, 95% intervals. All main questions are about the noisy surroundings.

- **Main 1, working together:** gain of the complete creature over the bare one, minus the sum of the three gains of each part alone. Above zero means that the whole brings more than its parts.
- **Main 2, filter and meeting place:** (101 - 001) - (100 - 000). Above zero means that the filter is worth more where processes can meet.
- **Main 3, nothing is spare:** 111 minus each creature that lacks one part. All three above zero means that every part earns its place.
- **Main 4, hunch and meeting place:** (111 - 101) - (110 - 100). Below zero means that they partly do the same job.

Extra: the same numbers in quiet, and the two cuts.

## Predictions (Claude)

- **H1:** main 1 holds. Part of it follows from the first built-in dependency.
- **H2:** main 2 holds. This one is not built in.
- **H3:** main 3 holds. The gain from the hunch is the smallest.
- **H4:** main 4 comes out below zero.
- **H5:** in quiet, only the meeting place matters much: more than 0.7, and filter and hunch less than 0.15 each in the otherwise complete creature.
- **H6:** the complete creature in noise stays below the quiet one without filter and hunch (001). The parts do not undo the noise.
- **H7:** taking the filter away from a grown complete creature costs more than taking the hunch away.

## What this cannot show

- "More than the sum" depends on the scale. Scores cannot go far below zero or above about 2.9, what a creature scores that always knows where everything is.
- One room, one learner, one size and one kind of noise.
- The parts were chosen and connected by hand. Nothing here assembled itself.
- Scoring well is not evidence of awareness or experience.

---

# Results

Added after the run. Everything above is as committed in `8eb03f8`, apart from the number and the note about the changes. All 672 records are in [`data/hc23-ensemble.json`](data/hc23-ensemble.json). 48 seeds, 95% intervals, worth per 100 moments.

| Filter, hunch, meeting place | Quiet | Noisy |
| --- | --- | --- |
| none | 0.93 | 0.54 |
| filter | 0.93 | 0.77 |
| hunch | 1.09 | 0.54 (same creature as none) |
| meeting place | 1.97 | 0.63 |
| filter and hunch | 1.05 | 1.04 |
| filter and meeting place | 1.97 | 1.21 |
| hunch and meeting place | 2.09 | 0.63 (same creature as meeting place) |
| **all three** | **2.10** | **1.42** |
| knows where everything is | 2.90 | |

| Question | Noisy | Quiet |
| --- | --- | --- |
| Main 1, all three minus the sum of the single gains | +0.56 (0.45 to 0.66) | -0.02 (-0.16 to 0.12) |
| Main 2, filter worth more with a meeting place | +0.35 (0.24 to 0.45) | +0.00 (-0.09 to 0.10) |
| Main 3, all three minus the one without the filter | +0.79 (0.71 to 0.86) | +0.01 (-0.04 to 0.06) |
| Main 3, minus the one without the hunch | +0.21 (0.14 to 0.28) | +0.13 (0.07 to 0.19) |
| Main 3, minus the one without the meeting place | +0.38 (0.30 to 0.46) | +1.05 (0.99 to 1.12) |
| Main 4, hunch worth more with a meeting place | -0.06 (-0.16 to 0.05) | +0.01 (-0.08 to 0.10) |
| Complete creature, loses its filter | -0.78 (-0.84 to -0.71) | exactly 0 |
| Complete creature, loses its hunch | -0.20 (-0.24 to -0.15) | -0.15 (-0.18 to -0.13) |

| Prediction | Outcome |
| --- | --- |
| H1 more than the sum of its parts in noise | Held |
| H2 filter and meeting place strengthen each other | Held |
| H3 every part earns its place, the hunch least | Held, but taking the filter away among phantoms also silences the hunch. Its 0.79 is the loss of both, not the filter's own share |
| H4 hunch and meeting place partly do the same job | **Not shown:** slightly below zero, but the interval includes zero |
| H5 in quiet only the meeting place matters much | Held on average. The hunch brought 0.13, and its interval reaches past the 0.15 that was named |
| H6 the parts do not undo the noise | Held: 0.56 (0.49 to 0.62) below the quiet creature with only a meeting place |
| H7 losing the filter costs more than losing the hunch | Held |

## What this says

- **Among phantoms the parts helped each other.** In quiet no excess over the sum was detected. The interval (-0.16 to 0.12) leaves room for a small effect either way, so this does not show that they exactly add up.
- **The extra gain has two sources.** Of the 0.56, 0.35 is filter and meeting place strengthening each other. The other 0.21 is what the hunch adds to those two. Alone it adds nothing in noise, because it cannot speak there. That it adds nothing alone is built in. That it then adds 0.21 to the other two was measured, and did not have to be so.
- **Bringing processes together helped little while false reports came through.** The meeting place brought +0.09 (0.04 to 0.15) without a filter and +0.44 (0.35 to 0.53) with one.
- **Sorting repaired part of the harm, not all of it.** The complete creature scored 2.10 in quiet and 1.42 among phantoms. This fits what Alex proposed after HC-19, that more processes can become noise, and adds that processes gain from meeting once the noise is sorted out.
- Between creatures that lost a part among phantoms and those that never had it, no difference was detected: filter +0.01 (-0.04 to 0.06), hunch +0.01 (-0.05 to 0.08). That is compatible with no difference and does not prove it. Unlike in HC-20, no extra harm from losing a hunch was seen in worth. Time to the first find was not measured here.

## Limits

- More than the sum depends on the scale. As a check made after the result, main 2 was repeated on ratios of the means: the filter multiplied the score by 1.34 times as much with a meeting place as without (1.18 to 1.54, resampling seeds). So that result does not hang on using differences.
- Creatures with and without a meeting place have nearly the same number of weights in use (1,905 and 1,880). That counts active weights only. Computing work was not matched, and the two differ in cells, depth and starting values. What was compared is two whole designs, not one added layer.
- "Knows where everything is" follows a sensible rule of thumb. It is a reference, not a proven best score.
- The limits named in the plan stand. In particular, a person chose and connected the parts, and scoring well is not evidence of awareness or experience.
