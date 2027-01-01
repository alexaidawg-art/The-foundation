# HC-22 The Ensemble: three tested parts in one creature

Written and committed before the recorded run. Earlier trials tested parts one at a time. Alex approved putting those that did well into one creature. The question: do they help each other, or get in each other's way?

## Design (protocol HC-22-v1)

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
