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
