# HC-14 The Spotlight: design and predictions

Written and committed before the rival below had been scored. Suggested by Maya and Grok, after Michael Graziano's Attention Schema Theory,
which holds that a brain keeps a simplified model of its own attention in order to control it.

**Question:** does a system hold its attention on a target better when it keeps a simple model of that attention,
compared with a rival that has the same information and more adjustable numbers, but no such model?

## Design (protocol HC-14-v1)

- **Attention** is a spotlight on a line. The nearer it is to the target, the better the target can be read (0 to 1).
- **It does not simply obey.** It moves only part of the way toward a command, flashes drag it away, and it jitters.
  The system learns where its spotlight was four moments late, with some error.
- **Halfway through** the 4,000 moments the spotlight gets slower and flashes pull twice as hard. Nothing announces it.
- Target, flashes and jitter are the same for every version of a seed.

| Version | What it does |
|---|---|
| Models its own attention | Learns five numbers that predict the spotlight's next position, plays them forward from the late report to now, and chooses the command that should land on the target |
| Same information, no model | 21 adjustable numbers map the target, the late report and the recent commands and flashes straight to a command. Learns from how far off target it was |
| Model trained on mismatched moments | The same five numbers, but each outcome comes from another moment |
| Model stops learning at the change | Shows whether the model has to keep up |
| Assumes the spotlight obeys | Commands the target. No learning |
| Told the truth | Knows where the spotlight is and how it moves. Upper limit |

**Run once:** seeds 1001 to 1200 for all versions at a delay of 4. The first two versions again at delays of 0, 1, 2 and 8.

**What tuning looked at:** the learning rates of the first two versions were each chosen on practice seeds 1 to 12, by its own score. The scores of the
model version, the obeying version and the upper limit were seen (about 0.85, 0.63 and 0.90). The rival's scores were kept hidden; only its best rate was shown.

## How it will be judged

Main comparison: average reading over the whole life, model minus rival, paired by seed. The model earns credit only if the 95% interval
lies above zero **and** the gain is at least 0.02.

## Predictions (Claude)

- **A1:** the model beats the rival by at least 0.02.
- **A2:** the rival still beats the version that assumes obedience.
- **A3:** with no delay the two are within 0.02 of each other. The model's use is in bridging the delay.
- **A4:** the model's lead is larger at a delay of 8 than at 4.
- **A5:** the model trained on mismatched moments does worse than no model at all.
- **A6:** after the change, the model that stopped learning falls at least 0.05 behind the one that did not (last 1,000 moments).

## What this cannot show

That a forward model helps under delay is well known in engineering, so a win is not surprising and says nothing about awareness.
Graziano's theory is about why brains *claim* to be aware; this tests only its premise, that modeling attention helps to control it, in one toy world.

## Follow-up, planned after seeing the first trial and before running this

The model led by 0.13, but A3 failed: it also led by 0.10 with no delay at all. There the rival has everything it needs, so it should have caught up.
Its way of learning, by small corrections from how far off target it was, is probably just weak. That makes the first comparison unfair to it.

**A stronger rival** has the same inputs and the same 21 numbers, still without any estimate of where its spotlight is. It learns from each report which command
led to that place, and then asks for the command that leads to the target. Its rate was chosen on practice seeds 1 to 12 with its scores hidden.

**Run once:** fresh seeds 2001 to 2200, delays 0, 4 and 8. Same rule for judging: interval above zero and a gain of at least 0.02.

- **F1:** the stronger rival beats the first one by at least 0.05 at a delay of 4.
- **F2:** with no delay, the model and the stronger rival are within 0.02 of each other.
- **F3:** at a delay of 4 the model still leads by at least 0.02, but by less than half of the first trial's 0.13.
- **F4:** its lead is larger at a delay of 8 than at 4.
