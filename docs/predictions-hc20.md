# HC-20 The Filter: predictions

Written and committed before the recorded run.

## Where this comes from

HC-19 found no jump when five processes run at once. Alex's new idea: running more processes does not simply add up to more. It may create noise, as with drugs or overstimulation, so that a creature reacts to its own inside instead of the world.

HC-19 itself did not show noise from numbers: there, every added process helped, only less and less. Old and bunched reports did harm. But all those processes were truthful. So the new hypothesis is:

> **What counts is not how many processes run, but whether something filters out those that have lost touch with the world.**

This is related to known ideas: sensory gating, reality monitoring in memory research, and theories of psychosis and psychedelics in which internal signals get too much weight. It is a toy version, not a model of any drug or illness.

## Design (protocol HC-20-v1)

The room, needs and gust are those of HC-19. Sight, working memory and episodic memory report where food and water are. Up to 20 extra processes report too, of one kind:

- **truthful:** an extra pair of eyes with a short memory, like sight and working memory together
- **phantom:** sticks to a made-up place for about 20 moments, then makes up another
- **static:** a new made-up place every moment

All reports are averaged into one direction for food and one for water. So the learning layer has the same size and the same number of inputs in every condition.

**Filters:**
- *open*: every report counts the same
- *trust*: a report counts by how often its process was right lately. A report is right if something was found where it said, and wrong if the place was empty or the find was elsewhere. Nothing tells the creature which processes are extra
- *swapped*: the same weights, given to the wrong processes. This separates weighing in general from trusting the right ones
- *genuine*: made-up reports are left out by hand. Outdated memories still count in full

Every 1,000 moments the processes trade channels, so trust has to be earned again.

After learning with trust, the filter is also taken away for a second test, without new learning.

**Measures:** worth per 100 moments, as in HC-19. And *following the world*: when sight or memory points at something truly there, how often the chosen move goes closer to it.

**Run once:** seeds 12001 to 12040, 60,000 moments of learning and 6,000 of testing each.

**Seen beforehand:** practice seeds 1 and 2, for most conditions with 5 and 20 extra processes. No setting was changed after them. One measure was replaced, because it counted chance hits. The predictions are based on what was seen.

## How it will be judged

Paired by seed, 95% intervals, worth per 100 moments.

- **Main 1, number does no harm:** 20 truthful extra processes minus none, both open. Alex's first wording (more processes make noise) predicts below zero.
- **Main 2, made-up reports do:** 20 phantoms minus none, both open. The new hypothesis predicts below zero.
- **Main 3, a filter repairs it:** with 20 phantoms, trust wins back at least half of the loss. The loss is counted from trust without extra processes down to open with 20 phantoms.
- **Main 4, trusting the right ones:** trust minus swapped, with 20 phantoms. Predicted above zero.
- **Main 5, taking the filter away:** the same trained creature without its filter, minus with it, with 20 phantoms. Predicted below zero.

## Predictions (Claude)

- **P1:** main 1 is above zero: truthful company helps.
- **P2:** main 2 is below zero, by at least 0.5.
- **P3, P4, P5:** mains 3, 4 and 5 hold.
- **P6:** more phantoms do more harm: 20 is worse than 5 when open.
- **P7:** a creature that loses its filter does worse than one that grew up without it.
- **P8:** following the world drops by at least 10 points when the filter is taken away.
- **P9:** trust also helps without extra processes, because it discounts outdated memories.

## What this cannot show

- The filter's rule is written by hand. The creature does not discover it.
- That false reports do harm is no surprise. What is open is how much number, falseness and filtering each matter.
- Nothing here measures presence or experience, and nothing here was modeled on a real substance.

## Results

Run once, as planned, after the predictions were pushed (`fe40931`). Raw data: [data/hc20-filter.json](data/hc20-filter.json).

| Score with extra processes | 0 | 5 | 10 | 20 |
|---|---|---|---|---|
| Truthful, filter open | 1.96 | 2.39 | 2.46 | **2.50** |
| Truthful, trust | 2.31 | 2.49 | 2.53 | 2.51 |
| Phantoms, filter open | 1.96 | 1.59 | 1.25 | **0.98** |
| Phantoms, trust | 2.31 | 2.51 | 2.48 | **2.49** |
| Phantoms, trust swapped | | 1.11 | 1.15 | 1.08 |
| Phantoms, left out by hand | 1.96 | 1.95 | 1.96 | 1.93 |
| Static, filter open | 1.96 | 1.64 | 1.31 | 1.02 |
| Static, trust | 2.31 | 2.43 | 2.48 | 2.41 |

| With 20 phantoms | Score | Moves toward something truly there |
|---|---|---|
| With its filter | 2.49 | 86% |
| The same creature, filter taken away | 1.11 | 66% |
| Raised without a filter | 0.98 | 63% |

| Comparison | Result (95% interval) | Outcome |
|---|---|---|
| Main 1, 20 truthful minus none | +0.54 (0.43 to 0.65) | **Number does no harm.** It helped |
| Main 2, 20 phantoms minus none | -0.98 (-1.09 to -0.88) | **Made-up reports do** |
| Main 3, trust above half of the loss | +0.84 (0.79 to 0.89) | **Confirmed.** All of the loss was repaired |
| Main 4, trust minus swapped | +1.41 (1.34 to 1.48) | **Confirmed** |
| Main 5, filter taken away | -1.38 (-1.45 to -1.30) | **Confirmed** |

| Prediction | Outcome |
|---|---|
| P1 to P5 | Held |
| P6 20 phantoms worse than 5 | Held: -0.61 (-0.72 to -0.50) |
| P7 losing a filter is worse than never having had one | **Wrong:** it was slightly better, by 0.13 (0.05 to 0.21) |
| P8 following the world drops by 10 points or more | Held: 19.8 points (18.8 to 20.9) |
| P9 trust helps without extra processes too | Held: +0.35 (0.24 to 0.45) |

## Not predicted: phantoms helped the filtered creature

With trust, 20 phantoms were *better* than no company, by 0.18 (0.12 to 0.24). A guess was that made-up places give it somewhere to look when it knows nothing. This was tested afterwards on the same seeds ([data/hc20-mute.json](data/hc20-mute.json)): the trained creatures were tested again with the phantoms muted some of the time.

- Muted while neither sight nor memory reported a place: -0.08 (-0.13 to -0.04). This is the part the guess explains.
- Muted while one of them did: -0.20 (-0.26 to -0.14). This part is larger, and the guess does not explain it.

One possibility is that company dilutes outdated memories. The creatures had also learned with phantoms around, so muting them changes their inputs in an unfamiliar way. The cause is not settled.

## What it means

- **Alex's hypothesis needs one more word.** It is not the number of processes that makes noise, but *unchecked* processes.
- **Reality has to be the judge.** The filter works by going to a place and finding something there, or not. The same weights without that link were no better than guessing whom to trust.
- **Without a filter, the inside drowns out the world.** The same creature, with the same skills and the same eyes, went toward real things less often as soon as every report counted equally.
- **This suggests why sharing did not help in HC-19.** There all processes were truthful, so there was little for a workspace to sort out. That is a proposal, not a result.

## Limits

- The filter's rule is written by hand. Whether a creature can find such a rule by itself is the natural next question.
- Averaging all reports is a crude way to combine them, and makes an open filter especially fragile.
- Phantoms always report, while sight and memory often have nothing to report. So made-up reports also outnumber true ones in time, not only in number.
- The gust, the needs and the walls were always true and never filtered.
- The likeness to drugs or overstimulation is an analogy that inspired the test. Nothing here was modeled on a substance or an illness, and nothing measures experience.
- The test rooms are drawn separately, as in HC-19. About one in five had probably come up during learning. This is the same for every condition.
- Corrected after the review of HC-19: that trial cut off reports, not the processes behind them. So "every added process helped" at the top of this page should read "every added report". Here the extra processes are separate, and each one really runs. Sight and the two memories are always on.

## Added after review

From ChatGPT's review of PR #18. Plan and data were not changed.

- **What "following the world" measures:** whether the move the creature values most points toward something truly there. It is not the move actually made (one in twenty is random in the test), nor the distance covered.
- **The filter cannot abstain.** Weights are relative. When only distrusted processes report, their average direction still arrives at full strength, and the input says that there is a report. This may explain part of the unexpected advantage with phantoms, as may the dilution of outdated memories. Neither was tested.
- **Trust is a rule of thumb, not a measure of truth.** Only claims about places the creature visits get checked, and it chooses where to go.
- **Shared randomness:** random moves, made-up places and the trading of channels draw from one stream. Conditions with other processes therefore also differ in their random moves. The large differences are not at risk, but small ones, such as 0.18 or 0.13, deserve a repeat with separate streams.
- **Number and falseness are not cleanly separated:** phantoms always report, truthful processes only sometimes.

**For a second trial (with ChatGPT):** a filter that can abstain against this one and against a sham; equal reporting rates; separate random streams; the distance really covered; and then a gate that learns its rule from claims and checks alone.
