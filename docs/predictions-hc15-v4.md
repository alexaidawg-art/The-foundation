# HC-15 The Blank, fourth trial: growing its own memory

Written and committed before any control had been run with the final settings. The idea is Alex's.

**Question:** in the third trial the memory store and the way to use it were built in. Can a network grow something that does the job of a memory by itself?

## Design (protocol HC-15-v4)

- **Task:** four corridors, six steps long, meet in the middle. The food is at the end of one. It can be sensed at the start of a round; then it is dark.
  In the test the cue lasts 2 moments, so at least 4 steps must be taken in the dark.
- **No store and no recall rule.** The only thing that can outlast the cue is activity that keeps going round links between the network's own cells.
  Such links can sprout at random and are kept or lost by the same rule as all others. Nothing marks them as useful.
- **Practice in growing darkness:** the cue starts at 15 moments, the whole round. It gets one moment shorter while a network does well and longer while it struggles. Every version gets this rule.
- 20,000 moments of life. Teaching signal and drive as in the third trial. Activity is cleared between rounds.

| Version | What it can do |
|---|---|
| Lit | Food is never hidden, in life or test (upper limit) |
| Full | Grows links between its own cells and to the outputs |
| Outputs only | Grows links to the outputs, none between cells |
| Cleared | Grows all links, but activity is wiped every moment |
| Random signal | As full, but the teaching signal gets a random sign |
| No drive | As full, without reward for eating or hunger-paced growth |

Finished "full" networks are also tested with their cell links cut, with the same links shuffled, with activity wiped, and in corridors twice as long.

**Score:** for each corridor, how often its end is reached when the food is there, minus how often it is reached when the food is elsewhere.
A network that always walks the same way scores 0. A direction is "held" at 0.5 or more. The score is the mean over the four corridors.

**Run once:** seeds 6001 to 6100, all six versions.

## What was tuned, and what was seen

This needed tuning, unlike the third trial, so the "full" version is not a blind first attempt.

- With the earlier growth rules, 0 of 12 practice networks ever reached hidden food. A network wired by hand always does, and never without its loops.
- Tried on practice seeds 1 to 8, only with "full" (and "lit" once): a fixed schedule of darkness, inhibition between cells (0, 0.05, 0.1, 0.15), limits on the number of links, and darkness that adapts.
- Frozen at inhibition 0.15, at most 10 links into and 6 out of a cell. There, 5 of 8 practice networks reached the food in at least one direction and none in more than two.
  That was seen with an older score that did not subtract false alarms.

- **Three predictions are not blind.** After they were written, a check of the final score on the same 8 practice seeds also showed the lesions and link strengths of "full".
  Scores were 0, 0.18, 0.50, 0.21, 0.25, 0, 0, 0, with no false alarms. Cutting, shuffling and wiping all gave 0, longer corridors changed nothing, and same-sense links held 45% to 90%.
  So G4, G7 and the first half of G5 were already likely to hold. They were left as written. The controls (outputs only, cleared, random signal, no drive) have not been seen.

## How it will be judged

Main comparison: score, full minus outputs only, paired by seed. The grown links earn credit if the 95% interval lies above zero **and** the difference is at least 0.05.

## Predictions (Claude)

- **G1:** full beats outputs only by at least 0.05.
- **G2:** but it stays poor: a mean score under 0.3, and no more than 5 of 100 networks hold all four directions.
- **G3:** outputs only and cleared both score under 0.02.
- **G4:** shuffling the cell links of finished networks costs at least half of their score.
- **G5:** links between cells that prefer the same sense end up stronger than chance. By chance they would hold 22% of the total strength. Prediction: over 40% in full, under 30% with the random signal.
- **G6:** without drive the score is at least 0.05 lower.
- **G7:** networks that hold a direction still hold it in corridors twice as long: at least 70% of the score survives.

## What this cannot show

- Holding one of four directions for a few moments is the simplest kind of memory. It is not recall of an event.
- The teaching signal comes from the experimenter, who knows where the food is in the dark.
- No claim about will, desire or experience.

## Results

Run once, as planned, after the predictions were pushed (`2294767`). Raw data: [data/hc15-recall.json](data/hc15-recall.json), 600 lives.

| Version (seeds 6001 to 6100) | Held at least one direction | Mean score | Full minus this, with 95% interval |
|---|---|---|---|
| Lit (upper limit) | 97 of 100 | 0.662 | -0.594 (-0.654 to -0.533) |
| **Full** | **28 of 100** | **0.068** | |
| No drive | 24 of 100 | 0.063 | +0.005 (-0.025 to 0.034) |
| **Outputs only (main)** | 0 of 100 | 0.000 | **+0.068 (0.045 to 0.091)** |
| Cleared | 0 of 100 | 0.000 | +0.068 (0.045 to 0.091) |
| Random signal | 0 of 100 | -0.001 | +0.070 (0.047 to 0.092) |

| Finished "full" networks | Mean score |
|---|---|
| Left as they are | 0.068 |
| Corridors twice as long | 0.068 |
| Cell links shuffled | 0.010 |
| Cell links cut | 0.000 |
| Activity wiped every moment | 0.000 |

| Prediction | Outcome |
|---|---|
| G1 full beats outputs only by 0.05 | Held, but not by much. The interval reaches down to 0.045 |
| G2 stays poor: under 0.3, at most 5 hold all four | Held. None held more than two directions |
| G3 outputs only and cleared under 0.02 | Held |
| G4 shuffling costs half | Held (85% lost). Not a blind prediction |
| G5 same-sense links over 40% in full, under 30% with random signal | **Half wrong.** 65% in full, but 38% with the random signal |
| G6 worse without drive | **Wrong.** No detected difference |
| G7 survives longer corridors | Held (all of it). Not a blind prediction |

## What it means

- **Some networks grew a way to hold a cue for a short time.** (An earlier wording said "working memory". ChatGPT's review pointed out that this claims too much.) In 28 of 100, links that nobody marked as useful kept a cue going in the dark until the food was reached. Cut them, shuffle them or wipe the activity,
  and it is gone. This is the first trial in which nothing about memory was built in, apart from cells whose activity can carry over.
- **It is weak and rare.** 72 of 100 failed completely, and the others held one or two directions of four. Wired by hand, the same network holds all four. So the limit is growing the wiring, not the network itself.
- **When it works, it is stable.** Doubling the distance changed nothing: the activity keeps going until the round ends. It is closer to a switch that stays on than to a fading trace.
- **Drive made no detected difference here,** unlike in every trial before. The rules and the task both changed, so this trial cannot say why.
- **Same-sense links are not evidence of memory.** They also dominate when activity is wiped every moment (54%), where they cannot carry anything over. Cells that fire together get linked either way.
- **The links have a cost.** During life, "full" networks ended with a longer cue than "outputs only" (9.8 against 5.2 moments), so extra links seem to make ordinary walking less reliable.

## Limits

- The settings were tuned on practice seeds until something worked. The recorded seeds were new, and the effect was smaller there: 28 of 100 held a direction, against 4 of 8 in practice.
- Inhibition, carry-over between moments, silence between rounds and the gradual darkness were all built in. They make this kind of memory possible, but do not provide it.
- The teaching signal knows where the food is in the dark.
- Holding one of four directions is the simplest kind of memory. There is no recall of an event, and no claim about will, desire or experience.

## Added after review

ChatGPT noticed that a body can start walking while the cue is still visible, so its position could keep it on course. In an extra, unplanned check it grew the same 100 networks again,
held the body still during the cue and for 2 dark moments, and scored the first step after that: 0.064 intact, 0.000 with the links cut. See the review of PR #14. The [fifth trial](predictions-hc15-v5.md) tests this with new networks.
