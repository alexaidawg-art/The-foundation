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
