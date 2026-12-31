# HC-19 Five Processes: predictions

Written and committed before the recorded run.

**Suggested by Alex:** people have a subconscious that does much of the work without attention. And perhaps presence comes from five or more processes running at once: sight, thoughts, feelings, working, short-term and long-term memory. This is a relative of Global Workspace Theory (Baars) and of Minsky's *Society of Mind*.

Presence cannot be measured here. What can be tested is whether a creature starts to *act* differently when enough processes run, when they run at the same moment, and when they can share.

## The creature

It lives in a room of 7 by 7 places. Food and water stay in one place for 150 moments and then move. Two needs grow at different rates. Finding food or water is worth as much as that need had grown. Then the body is put down somewhere else, as it also is after 50 moments without success. A gust crosses the room and costs 0.3 when it hits.

| Process | Reports |
|---|---|
| Sight | food and water within 2 places, in half of all moments, and the gust next to the body |
| Working memory | where each was last seen on this trip |
| Episodic memory | where each was last found on earlier trips |
| Drive | how large both needs are, and which is larger |
| Prediction | where the gust will be next, if it stays on course |

One layer of 40 cells reads all reports and learns by trial, over 60,000 moments, what each of five moves is worth. The rules of the reports are written by hand; only their use is learned. Nothing in the program says how the processes should cooperate.

**Score:** worth per 100 moments in new rooms, without further learning.

## Conditions

1. **Number:** all 32 combinations of processes.
2. **At once or not**, with all five:
   - *together*: all report every moment to one shared layer
   - *beat*: all report at the same moment, every fifth moment
   - *turns*: each reports every fifth moment, one after another. As many reports as *beat*, and on average equally old, but never two at once
   - *apart*: all report every moment, but each has its own private layer. They only add up their votes. About as many weights in total as *together*
3. **Habit:** the finished creature practices in one room that never changes, for 0 to 60,000 moments. A second layer that knows only its place in the room and which need is larger copies how the first one values each move. Then all reports are cut off and the habit steers, at home and in a new room.

**Run once:** seeds 11001 to 11040.

**Seen beforehand:** practice seeds 1 to 4, used for the learning rate and for a rule that was missing (the limit of 50 moments). Practice averages: together 2.5, apart 2.7, turns 2.2, beat 1.7, a player who knows everything 3.1. The number test was seen for a few combinations only. The predictions below are based on this.

## How it will be judged

Paired by seed, 95% intervals.

- **Main 1, a jump at five:** the gain from the fifth process (average over which one comes last) minus the average gain of the four before it. Alex's idea predicts more than zero.
- **Main 2, at the same moment:** beat minus turns. Alex's idea predicts more than zero.
- **Main 3, sharing:** together minus apart. Workspace theories predict more than zero.
- **Main 4, habit:** at home, after 60,000 moments of practice, the habit alone keeps at least half of the whole creature's score (both measured from a creature without practice). Confirmed if the interval of (habit minus half of whole) lies above zero.

## Predictions (Claude)

- **P1:** main 1 is below zero. Each added process brings less than the one before.
- **P2:** main 2 is below zero. Taking turns beats the shared beat, because something is always fresh.
- **P3:** main 3 is below zero: private layers do at least as well.
- **P4:** main 4 holds.
- **P5:** in a new room the habit is worth less than 0.2 per 100 moments. This is expected by design, since it cannot see.
- **P6:** more practice makes the habit better, with most of the gain in the first 5,000 moments.

## What this cannot show

- A negative result speaks about this creature and this task, not about brains. Its processes do not compete, and none can broadcast to the others.
- Five is the number built here. A jump at seven or fifty would not be seen.
- Neither a jump nor its absence is evidence for or against experience.

## Results

Run once, as planned, after the predictions were pushed (`25014cf`). Raw data: [data/hc19-processes.json](data/hc19-processes.json).

| Processes running | 0 | 1 | 2 | 3 | 4 | 5 |
|---|---|---|---|---|---|---|
| Score | 0.08 | 0.86 | 1.55 | 2.06 | 2.37 | 2.51 |
| Added by the last one | | 0.78 | 0.69 | 0.50 | 0.32 | 0.14 |

| All five | Score |
|---|---|
| All at once, shared (*together*) | 2.51 |
| All at once, not shared (*apart*) | 2.61 |
| One after another (*turns*) | 2.23 |
| All at once, every fifth moment (*beat*) | 1.69 |

| Habit alone, reports cut off, after practice of | 0 | 1,000 | 5,000 | 20,000 | 60,000 | Nothing cut off |
|---|---|---|---|---|---|---|
| In the practiced room | -0.49 | 0.80 | 1.47 | 1.75 | **1.95** | 2.64 |
| In a new room | -0.49 | -0.27 | -0.30 | -0.25 | -0.33 | 2.62 |

| Comparison | Result (95% interval) | Outcome |
|---|---|---|
| Main 1, a jump at five | -0.43 (-0.49 to -0.38) | **No jump.** The opposite: ever smaller steps |
| Main 2, at the same moment | -0.54 (-0.64 to -0.44) | **Not supported.** Taking turns was better |
| Main 3, sharing | -0.10 (-0.18 to -0.02) | **Not supported.** Private layers were slightly better |
| Main 4, habit keeps at least half | +0.87 above the mark (0.73 to 1.01) | **Confirmed.** It kept 78% |

All six predictions held. That is less impressive than it sounds: four practice seeds had shown most of the pattern.

What the full creature loses when one process is missing: prediction 0.35, working memory 0.21, episodic memory 0.13, sight 0.03 and drive -0.02 (the last two are not distinguishable from zero).

## What it means

- **No threshold.** The first processes matter most, and none is needed for the others to work.
- **Processes cover for each other.** Sight is the best process on its own, and yet hardly missed when the other four run, because working memory holds what was just seen.
- **Fresh beats simultaneous.** With the same number of reports, it was better that something new arrived every moment than that everything arrived together.
- **Something like a subconscious works.** A skill practiced with all five processes was carried on by a simple layer without sight, memory or drive reports. It held only for the room it was practiced in. Alex's first idea, that much can run without the full system, fits this creature well.

## Limits

- **The task may not need togetherness.** Here votes can simply be added up. A task where the right move depends on combining reports could favor sharing, and would be the fairer test of a workspace. This is the most important next step.
- Scores have a ceiling: a player who knows everything gets about 3.1. This flattens the last steps, though not enough to hide a jump.
- The shared layer had 40 cells whatever the number of processes.
- The habit reads the place and the greater need, so it is not cut off from everything. Its failure in a new room is by design.
- *Beat* and *turns* had reports of the same average age, but not the same spread in age at each moment.
- None of this measures presence.
- Added after the review of HC-18: the rooms used for testing are drawn separately, not held back. There are 2,352 ways to place food and water, and a life meets about 370 of them. In four lives that were checked, 31 of 160 test rooms had come up before. So most, but not all, were new.
