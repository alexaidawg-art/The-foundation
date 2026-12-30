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
