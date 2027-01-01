# HC-19 The Chorus, second trial: a fair test

Written and committed before the recorded run. Alex asked for this after ChatGPT's review showed that the [first trial](predictions-hc19.md) only cut off reports, while the processes behind them kept running.

**Questions:** (1) does something change when the fifth process *really* starts to run? (2) Does it help if all report at the same moment? (3) Does sharing help when the right move depends on combining reports?

## What is new (protocol HC-19-v2)

- **Off means off.** A creature without sight sees nothing. So its working memory stays empty, and it has no forecast of the gust, which starts from where the gust is seen. Episodic memory still learns from what the body finds.
- **Two tasks in the same world.** *Choosy*: only the greater need pays. Going to the other thing costs 0.3 and ends the trip. Now drive decides which of the places reported by sight and memory is the right one. *Simple*: both always pay, as before.
- **Five designs** with about equal numbers of weights (2,085 to 2,144): every cell reads everything (*shared*); private cells for each process, joined in a small layer (*fusion*); private cells whose votes are added up (*votes*); and shared cells with the *beat* and *turns* schedules of the first trial.
- **Rooms held back.** One in five ways to place food and water never appears while learning. Tests use only those.
- **Separate streams of chance** for rooms, starting places, glimpses, gusts, first weights and random moves.
- Lives are four times longer (240,000 moments), because the choosy task is harder.

**Run once:** seeds 13001 to 13032.

**Seen beforehand:** practice seeds 1 to 4 with short lives, for all designs and a few combinations; seeds 1 and 2 with long lives, for shared, fusion and votes only. Learning rates were chosen on these, one for each task. In practice on the choosy task, shared and fusion scored near 1.9 and votes near 1.2. The number test and the schedules were not seen with long lives.

## An honest warning about question 3

Votes that are simply added up *cannot* let drive change which place is the goal. That follows from the arithmetic. So if votes lose on the choosy task, this shows what the design can do, not that a mind has a workspace. The more open comparison is *fusion* against *shared*: is a narrow meeting point enough?

## How it will be judged

Paired by seed, 95% intervals, on the choosy task unless noted.

- **Main 1, a jump at five:** the gain from the fifth running process (average over which one comes last) minus the average gain of the four before. Alex's idea predicts above zero.
- **Main 2, at the same moment:** beat minus turns. Alex's idea predicts above zero.
- **Main 3, sharing where it is needed:** (shared minus votes) in the choosy task, minus the same in the simple task. Predicted above zero.
- **Main 4, off at the source:** without sight, minus with only its report cut. Predicted below zero.
- *Descriptive:* fusion minus shared, and all numbers for the simple task.

## Predictions (Claude)

- **V1:** no jump: main 1 is not above zero, in either task.
- **V2:** main 2 is below zero again.
- **V3:** main 3 holds, by at least 0.3.
- **V4:** main 4 holds, by at least 1.
- **V5:** drive matters now: without it the choosy score falls by at least 0.5, and the simple score by less than 0.2.
- **V6:** fusion comes within 0.2 of shared.

## What this cannot show

- Five is the number built here. A jump at another number would not be seen.
- Averages over all orders can hide a jump that appears in one order only. The largest single step will be reported as well.
- Nothing here measures presence, experience or brains.

---

# Results

Added after the run. Everything above is as committed in `369b40f`. All 1,600 records are in [`data/hc19-fair.json`](data/hc19-fair.json). 32 seeds, 95% intervals.

| Process switches enabled | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Choosy task | -0.29 | -0.08 | 0.19 | 0.60 | 1.18 | 1.94 |
| Simple task | 0.17 | 0.53 | 0.97 | 1.45 | 2.01 | 2.66 |

| All five, by design | Choosy | Simple |
| --- | --- | --- |
| Every cell reads everything | 1.94 | 2.66 |
| Private cells, joined in a small layer | 1.81 | 2.54 |
| Private cells, votes added up | 1.17 | 2.51 |
| Shared, all report every 5th moment | 0.89 | 1.88 |
| Shared, one report after another | 1.10 | 2.30 |

| Question | Result |
| --- | --- |
| Main 1, a jump at five | **Above zero:** +0.383 (0.288 to 0.479). Simple task: +0.187 (0.133 to 0.240) |
| Main 2, beat minus turns | -0.208 (-0.303 to -0.113). Simple task: -0.421 (-0.497 to -0.344) |
| Main 3, sharing where it is needed | +0.617 (0.480 to 0.754) |
| Main 4, sight off at the source, minus only its report cut | -2.121 (-2.218 to -2.024) |

| Prediction | Outcome |
| --- | --- |
| V1 no jump at five | **Wrong**, in both tasks |
| V2 beat worse than turns | Held |
| V3 sharing helps in the choosy task, by at least 0.3 more | Held |
| V4 sight off at the source costs at least 1 | Held |
| V5 without drive: choosy falls by at least 0.5, simple by less than 0.2 | Held: 1.01 (0.90 to 1.12) and 0.03 (-0.03 to 0.10) |
| V6 fusion within 0.2 of shared | Held on average: 0.126 lower (0.017 to 0.234) in the choosy task, 0.124 lower (0.057 to 0.192) in the simple one |

## What this says

- **The more switches are on, the more the next one adds.** By the criterion set beforehand, Alex's first idea passed and my prediction failed. **But this does not hold for the number of processes that can actually contribute** (see below).
- **But it is a growing slope, not a switch at five.** Every step is larger than the one before: 0.22, 0.27, 0.40, 0.59, 0.75 in the choosy task.
- **The result is consistent with dependencies between processes** (looked at afterwards, so not a planned test). Without sight almost nothing works, and in the choosy task the places are of little use without drive. Averaged over all orders, a late process is more likely to find its partners present. With sight and drive always on, the extra gain of the last process is gone: +0.004 (-0.108 to 0.116) in the choosy task and +0.057 (-0.003 to 0.116) in the simple one.
- **Part of this was built in.** That memory and forecast need sight is a rule of this world, and so is the need for drive in the choosy task.
- **At the same moment still loses** to one after another, in both tasks.
- **A narrow meeting point is almost enough.** Private processes that meet in one small layer beat added votes by 0.643 (0.558 to 0.728) in the choosy task, and not measurably in the simple one: +0.027 (-0.067 to 0.122). Full sharing is a little better than the meeting point in both.
- **As warned above,** that added votes lose the choosy task follows from arithmetic. It shows what the design can do, and is no evidence for a workspace in brains.

## Limits

- One small world, five processes chosen by hand, one learning rule. The rates were chosen for shared, fusion and votes, not for the two schedules.
- Creatures without sight learned without sight. Nothing here shows what happens when a grown creature loses it.
- Nothing here measures presence, experience or brains.

## Added after review

ChatGPT's review of PR #19 led to these corrections. Plan and data were not changed.

1. **Switches are not running processes.** Without sight, working memory and prediction have nothing to report, even with their switches on. So the 32 settings of the switches give only 20 different creatures. For example, "all but sight" has four switches on, but only episodic memory and drive contribute. Switching sight on then brings back three inputs at once, and the planned test counts that as one step.
2. **Counted by contributing processes, there is no extra gain at the fifth.** Each of the 20 creatures counts once (looked at afterwards; which processes are present also changes with the number, so this is no clean effect of number either):

| Contributing processes | 0 | 1 | 2 | 3 | 4 | 5 |
| --- | --- | --- | --- | --- | --- | --- |
| Choosy task | -0.29 | 0.07 | 0.67 | 1.16 | 1.53 | 1.94 |
| Simple task | 0.17 | 0.77 | 1.67 | 2.25 | 2.45 | 2.66 |

   The gain of the fifth minus the average gain before it is -0.052 (-0.150 to 0.046) in the choosy task and -0.365 (-0.418 to -0.313) in the simple one.
3. **Only sight is switched off at its source.** That also empties what depends on it. For the other four, the switch cuts off the report, while the bookkeeping behind it goes on: the world still records what was found, for example. "Off means off" in the plan is therefore too strong. Switching off every process at its source would be a separate trial.
