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
