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
