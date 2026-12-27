# HC-01 and HC-04: predictions written before the first run

Written on 2026-12-26, before either experiment had been executed. Model constants are in `statue.ts` and `tree.ts`.

## HC-01 Statue — does rhythm help it tell two overlapping shapes apart?

- **P1.** Rhythm separates shapes better than the same spikes with scrambled timing at some frequencies. *Wrong if* they are equal everywhere.
- **P2.** No frequency is special by itself: the best one falls when the wiring delay grows. *Wrong if* the best frequency stays put (which would favor a special frequency such as 40 Hz).
- **P3.** Rhythm does not beat the same wiring with steady signals. *Wrong if* rhythm wins at its best frequency.

## HC-04 Tree — can the pea-maze experiment tell a learner from a non-learner?

- **P4.** With the test fan opposite the last light, trees that cannot learn are rarely declared learners (under 5%). *Wrong if* false alarms exceed 5%.
- **P5.** With the test fan on the same side as the last light, comparing with a coin flip declares non-learners to be learners far too often, and comparing with a random-fan group does not. *Wrong if* both stay under 5%, or both fail.
- **P6.** At 26 trees per group, a real learner is missed more often than not. *Wrong if* it is detected at least half the time.

---

# Results

Added after the runs. Nothing in the models was tuned between writing the predictions and these numbers. An exploratory run came first (40 pictures, 1,500 repeats). The table is a second run with a new seed, 424242, 60 pictures and 3,000 repeats. It agreed with the first.

## HC-01, separation score (0.5 is guessing, 1 is perfect; 95% margins at most 0.03)

| Wiring delay | 4 Hz | 8 Hz | 15 Hz | 25 Hz | 40 Hz | 60 Hz | 80 Hz |
|---|---|---|---|---|---|---|---|
| 0 ms | 0.60 | 0.68 | 0.74 | **0.75** | 0.69 | 0.60 | 0.57 |
| 4 ms | 0.58 | 0.65 | **0.68** | 0.66 | 0.58 | 0.51 | 0.49 |
| 8 ms | 0.57 | 0.62 | **0.65** | 0.57 | 0.48 | 0.48 | 0.49 |
| 12 ms | 0.56 | **0.59** | 0.58 | 0.49 | 0.48 | 0.51 | 0.57 |

Scrambled timing: 0.49 to 0.50 everywhere. Reading the light directly: 0.75. Same wiring with steady signals: **0.91**.

- **P1 held.** Timing carries information, and scrambling removes it.
- **P2 held.** The best frequency fell from 15-25 Hz to 8-15 Hz as the delay grew. 40 Hz was never best. At 12 ms the score rises again at 80 Hz, where one cycle takes about as long as the delay.
- **P3 held.** Steady signals through the same wiring did much better, and the best rhythm only matched reading the light directly.

## HC-04, how often learning was announced (p < 0.05), 26 trees per group

| Test fan | Compared with | Can learn | Cannot learn (false alarm) |
|---|---|---|---|
| Opposite the last light | coin flip | 40% | 0.1% |
| Opposite the last light | random-fan trees | 65% | 2.7% |
| Same side as the last light | coin flip | 99.6% | **44%** |
| Same side as the last light | random-fan trees | 53% | 3.0% |

- **P4 held.** False alarms stayed under 5%.
- **P5 held.** A leftover lean toward the last light looked like learning in 44% of experiments, and comparing with a random-fan group fixed it.
- **P6 was wrong** for the better comparison: with a random-fan group, 26 trees detected a learner 65% of the time. It held only for the coin-flip comparison (40%).

## Limits

- These results describe these models. The best frequency depends on constants chosen here (delay, 4 ms reading window, noise, pull), so nothing here measures brains.
- The steady version shares the wiring and viewing time, but also differs in its dynamics, noise and lack of delay. It is an alternative baseline, not a test that changes timing alone.
- The separation score compares pairs of cells. It is not the accuracy of the groups the live statue shows.
- Some neighboring frequencies differ by less than the sampling error, so "best frequency" describes these runs only.
- The statue's view of the room is a grid of brightness readings. It does not account for one person standing behind another.
- HC-04 is a simulation of an experiment, with an invented learning rate and growth noise. It does not say whether real peas learn, or that Gagliano's or Markel's study had this flaw.
- Neither experiment measures consciousness.
