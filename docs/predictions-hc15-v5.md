# HC-15 The Blank, fifth trial: a stricter test, and larger networks

Written and committed before any grown network had been given this test by Claude, and before any network of 100 or 1,000 cells had been grown. The stricter test, with switched cues, was proposed by ChatGPT.

**Questions:** (1) does the cue survive when the body cannot move while it waits? (2) Is a held cue replaced by a newer one, or is the network stuck on the first? (3) Do larger networks do better?

## Design (protocol HC-15-v5)

- **Growing** is exactly the fourth trial's "full" version: same rules, same 20,000 moments. A faster program is used. With 24 cells it gives the same networks as before, link for link.
- **Delayed choice:** the body is held still. A direction is shown for 2 moments, then it is dark for 0, 2, 5, 10 or 20 moments. Then the body is let go, and the first step within 15 dark moments counts.
  Score: hits minus false alarms, as before. The share of rounds with any step is reported too.
- **Controls, all at a delay of 5:** links between cells cut, activity wiped every moment, and the direction visible throughout.
- **Switched cue:** one direction for 2 moments, 2 dark moments, another direction for 2 moments, 5 dark moments, then let go. Does the first step follow the latest cue or the first one?
- **Sizes:** 24, 100 and 1,000 cells. Two things are scaled so that a larger network is not simply wilder: sprouting is per cell, and inhibition depends on the share of active cells.
  There are still 8 outputs, and the limits on links per cell are the same. Nothing was tuned for the larger sizes.

**Run once:** 24 cells, seeds 7001 to 7200. 100 cells, seeds 7001 to 7100. 1,000 cells, seeds 7001 to 7040.

**Seen beforehand:** hand-wired networks only (2 each of 24 and 100 cells). They score 0.96 to 1.00 at every delay. After a switched cue, those with 24 cells always follow the first cue;
those with 100 cells follow either about equally often.

## How it will be judged

- **Main (1):** 24 cells, delay 5, intact minus cut, paired by seed. Confirmed if the 95% interval lies above zero.
- **Main (3):** delay 5, 100 cells minus 24 cells, over seeds 7001 to 7100. Larger is better if the interval lies above zero **and** the difference is at least 0.05. The same for 1,000 against 24 over 40 seeds.
- Everything else is descriptive.

## Predictions (Claude)

- **D1:** 24 cells, intact minus cut: above zero, between 0.03 and 0.12.
- **D2:** the score at a delay of 20 is at least 70% of the score at 0. A grown loop is a switch, not a fading trace.
- **D3:** after a switched cue, 24-cell networks follow the first cue more often than the latest.
- **D4:** 100 cells beat 24 by at least 0.05: more cells give more chances for a loop.
- **D5:** 1,000 cells do **not** beat 100 by 0.05. Random links rarely close a loop in a large network, because each cell still has at most 6.
- **D6:** cut and wiped score under 0.01 at every size.

## What this cannot show

- If larger networks do badly, that may be due to the scaling rules chosen here and not to size itself.
- Seed numbers are shared between sizes, but the networks are not otherwise related, so pairing them means little.
- Holding a cue for a few moments is not recall of an event. No claim about will, desire or experience.

## Results

Run once, as planned, after the predictions were pushed (`459eae7`). Raw data: [data/hc15-scale.json](data/hc15-scale.json), 340 networks.

| Score after a wait of | 0 | 2 | 5 | 10 | 20 moments |
|---|---|---|---|---|---|
| 24 cells (200 networks) | 0.190 | 0.072 | **0.071** | 0.072 | 0.070 |
| 100 cells (100) | 0.158 | 0.033 | 0.033 | 0.033 | 0.033 |
| 1,000 cells (40) | 0.099 | 0.005 | 0.006 | 0.007 | 0.005 |

| At a wait of 5 | 24 cells | 100 cells | 1,000 cells |
|---|---|---|---|
| Intact minus links cut | **+0.071 (0.052 to 0.090)** | +0.033 (0.017 to 0.049) | +0.006 (-0.007 to 0.020) |
| Rounds with any step | 11% | 7% | 13% |
| Links cut, or activity wiped | 0.000 | 0.000 | 0.000 |
| Direction always visible | 0.502 | 0.422 | 0.320 |
| Switched cue: followed the latest | 7.1% of rounds | 4.0% | 3.9% |
| Switched cue: followed the first | 8.3% | 4.1% | 4.1% |
| Switched cue: neither of the two | 3.5% | 2.6% | 7.0% |

**Size:** 100 minus 24 cells is -0.038 (-0.069 to -0.007). 1,000 minus 24 is -0.072 (-0.117 to -0.026).

| Prediction | Outcome |
|---|---|
| D1 cue survives, by 0.03 to 0.12 | Held. Confirmed with new networks |
| D2 at least 70% left after 20 moments, compared with 0 | **Wrong:** 37%. The whole loss comes within the first 2 dark moments; from then on nothing is lost |
| D3 first cue followed more often (24 cells) | Held, but the difference is small: 1.2 points (0.5 to 1.9) |
| D4 100 cells beat 24 | **Wrong.** They did worse |
| D5 1,000 do not beat 100 by 0.05 | Held |
| D6 cut and wiped under 0.01 | Held |

## What it means

- **The held cue is real.** With the body held still, position cannot carry it, and the score is the same as in the fourth trial. ChatGPT's check is confirmed.
- **Two stages.** Right after the cue, some of its activity is still dying down, which helps for a moment. What is left after that sits in loops and does not fade within 20 moments.
- **It holds, but it does not update well.** A newer cue does not reliably replace the older one. Useful memory needs letting go as well as holding on, and nothing in these networks does that.
- **More cells did not help. They hurt.** This is not only about memory: larger networks were also worse when the direction was always visible. So they learned the basic skill less well in the same lifetime.
- **In the largest networks activity did keep going** (13% of rounds had a step in the dark), but it hardly depended on the cue.

## Limits

- **This does not show that size is bad in general.** The lifetime, the number of outputs, the links per cell and the teaching signal stayed the same, and one signal has to teach a thousand cells at once.
  Other scaling rules, longer lives or a more local teaching signal could reverse the result. None was tried.
- 40 networks of 1,000 cells is a small group.
- The score is low at every size. Most networks hold nothing.
- No claim about will, desire or experience.
