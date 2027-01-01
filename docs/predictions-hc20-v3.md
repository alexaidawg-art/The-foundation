# HC-20 The Filter, third trial: a hunch

Written and committed before the recorded run. In the [second trial](predictions-hc20-v2.md) phantoms helped a little, and the reason stayed open. Alex chose to test one idea: does a creature that invents its own destinations find food faster while it knows nothing? ChatGPT asked that direction and mere presence of a report be kept apart.

## Design (protocol HC-20-v3)

The world, senses and learning rule of the second trial, with the relative keeper and no company. Two changes:

- **The creature forgets its finds when it enters a new room.** Before, it kept the places of the last room, so it hardly ever "knew nothing". This was found on practice seeds. It also means that the trial does **not** reproduce the conditions in which phantoms helped.
- **Something fills the gap** for food or water while no sense or memory reports a place. The two inputs for how sure the report is stay at 0, so a hunch can be told from knowledge.

| Hunch | What fills the gap |
| --- | --- |
| none | nothing |
| presence | only "there is a report", without a direction |
| restless | a new made-up place every moment |
| steady | one made-up place, kept until the body gets there |
| search | like steady, but a place around which most has not been in view yet |
| wander | nothing; moves are random while neither food nor water is known |

Each is learned and tested with the same hunch. The grown *steady* creature is also tested with each of the first three and with search instead.

**Measures, in 24,000 moments in held-back rooms:** moments until the first find in a new room (main measure; a room without a find counts with its full length); new squares in view per 100 moments in which nothing is known; worth per 100 moments.

**Run once:** seeds 15001 to 15080.

**Seen beforehand:** practice seeds 1 to 8, twice: once before the creature forgot, once after. Nothing else was tuned. Mean moments to the first find: none 22.2, presence 26.7, restless 22.5, steady 13.7, search 11.6, wander 17.5. The predictions are therefore not blind.

## How it will be judged

Paired by seed, 95% intervals.

- **Main 1:** none minus steady, moments to the first find. Alex's question; above zero means that a hunch helps.
- **Main 2:** presence minus steady, and restless minus steady. Both above zero means that it takes a direction *and* keeping to it.
- **Main 3:** steady minus search. Above zero means that looking where one has not looked beats a guess.
- **Main 4:** wander minus steady. Above zero means that a hunch beats random moves.

## Predictions (Claude)

- **H1:** main 1 holds, by at least 5 moments.
- **H2:** both parts of main 2 hold.
- **H3:** main 3 holds.
- **H4:** main 4 holds.
- **H5:** steady brings at least twice as many new squares into view as none.
- **H6:** worth rises by less than 0.25 with steady, because little time is spent knowing nothing.
- **H7:** a grown steady creature that loses its hunch takes longer than one that never had one.

## What this cannot show

- That a hunch is what made phantoms help in the earlier trials. Their rooms were not forgotten, and phantoms spoke all the time.
- The made-up place is given by a generator. The creature learns to follow it, not to invent it.
- *Search* uses a hand-made record of where the body has looked.
- "Hunch" is a name for a made-up destination. Nothing here measures intuition or experience.

---

# Results

Added after the run. Everything above is as committed in `734edf3`. All 480 records are in [`data/hc20-hunch.json`](data/hc20-hunch.json). 80 seeds, 95% intervals.

| Hunch | Moments to the first find | New squares per 100 blank moments | Worth per 100 moments | Time knowing nothing |
| --- | --- | --- | --- | --- |
| none | 21.9 | 48 | 2.67 | 11.0% |
| presence | 22.3 | 46 | 2.66 | 10.9% |
| restless | 20.4 | 74 | 2.70 | 6.8% |
| wander | 15.8 | 77 | 2.72 | 6.7% |
| **steady** | **13.6** | 160 | 2.77 | 3.6% |
| **search** | **11.5** | 216 | 2.82 | 2.9% |

| Grown with a steady hunch, tested with | Moments to the first find |
| --- | --- |
| none | 41.4 |
| presence | 32.5 |
| restless | 16.4 |
| steady | 13.6 |
| search | 11.9 |

| Question | Result |
| --- | --- |
| Main 1, none minus steady | +8.3 (7.4 to 9.2) |
| Main 2, presence minus steady | +8.7 (7.8 to 9.5) |
| Main 2, restless minus steady | +6.8 (6.0 to 7.6) |
| Main 3, steady minus search | +2.2 (1.5 to 2.8) |
| Main 4, wander minus steady | +2.2 (1.5 to 2.9) |

| Prediction | Outcome |
| --- | --- |
| H1 a hunch saves at least 5 moments | Held |
| H2 it takes a direction, and keeping to it | Held |
| H3 searching beats a guess | Held |
| H4 a hunch beats random moves | Held |
| H5 at least twice as many new squares | Held: 3.4 times |
| H6 worth rises by less than 0.25 | Held: +0.104 (0.071 to 0.137) |
| H7 losing a hunch is worse than never having had one | Held: +19.5 moments (17.5 to 21.6) |

All predictions held. They were made after looking at practice seeds, so this confirms them on fresh creatures but is no bold forecast.

## What this says

- **While nothing is known, a made-up destination helps.** It cut the time to the first find by more than a third.
- **It works by keeping to one direction.** Presence alone brought nothing measurable (-0.4, -1.4 to 0.7), and a new place every moment brought little (1.5, 0.5 to 2.5). The steady hunch brought far more new ground into view.
- **Knowing where one has looked is better still.**
- **The creature without a hunch searches badly.** Even random moves beat it, by 6.1 moments (5.1 to 7.0). So part of the gain comes from a weakness of this learner, which has no memory of having searched. A better learner might need hunches less.
- **The creature comes to depend on its hunch.** Without it, it took three times as long.
- **The gain in worth is small,** because only about a tenth of life is spent knowing nothing.

## Limits

- Whether this is what made phantoms help in the earlier trials is still open, as stated above.
- One small room that can be searched in a few steps, one learner, and one way to forget.
- Nothing here measures intuition or experience.

---

# Follow-up after review (protocol HC-20-v3.1)

Written and committed before this run. ChatGPT's review of PR #22 found two things. The plan, data and results above are unchanged.

1. **The *search* creature used an outdated record.** It chose its first destination in a new room by where it had looked in the *last* room, and was one moment behind otherwise. So "a place around which most has not been in view" is not accurate for the results above.
2. **Random moves and hunches had different triggers.** *Wander* acts only while neither food nor water is known, and the hunches as soon as one of them is unknown. So main 4 compares whole ways of behaving, and not a steady direction against random moves.

**New creatures:** *survey* is search with an up-to-date record. *late* is steady, but only while neither is known, exactly when wander moves at random. They run with steady, wander and search again, as grown before, on fresh seeds 16001 to 16080. No practice run was made for the two new ones, so these predictions are blind for them.

**How it will be judged** (moments to the first find, paired, 95% intervals):

- **Main 5:** search minus survey. Above zero means that the outdated record did harm.
- **Main 6:** wander minus late. Above zero means that a steady direction beats random moves with the same trigger.
- **Main 7:** steady minus survey. Above zero means that looking where one has not looked beats a guess, now with a proper record.

**Predictions (Claude):** **H8:** main 5 holds, by less than 2 moments. **H9:** main 6 holds. **H10:** main 7 holds. **H11:** late and steady differ by less than 1.5 moments, because both act alike until the first thing is seen.

## Follow-up results

Added after the run. The plan is as committed in `0ed7a45`. All 400 records are in [`data/hc20-hunch-follow-up.json`](data/hc20-hunch-follow-up.json). 80 fresh seeds.

| Hunch | Moments to the first find | New squares per 100 blank moments | Worth per 100 moments |
| --- | --- | --- | --- |
| wander | 16.0 | 77 | 2.73 |
| steady | 12.9 | 168 | 2.79 |
| search, outdated record | 11.6 | 205 | 2.79 |
| late: steady, only while neither is known | 11.5 | 175 | 2.78 |
| **survey: search, up to date** | **10.7** | 262 | 2.80 |

| Question | Result |
| --- | --- |
| Main 5, search minus survey | +0.9 (0.3 to 1.6) |
| Main 6, wander minus late | +4.5 (3.8 to 5.2) |
| Main 7, steady minus survey | +2.2 (1.6 to 2.9) |

| Prediction | Outcome |
| --- | --- |
| H8 the outdated record did harm, by less than 2 moments | Held |
| H9 a steady direction beats random moves with the same trigger | Held, and by more than in the whole comparison (3.1, 2.3 to 3.9) |
| H10 looking where one has not looked beats a guess | Held |
| H11 late and steady differ by less than 1.5 moments | Held on average, but the reason given was wrong: late was faster, by 1.4 (0.7 to 2.2) |

- **With the same trigger, keeping to one direction clearly beats moving at random.**
- **A hunch is best kept for when nothing at all is known.** Once food or water has been seen, a made-up place for the other one seems to distract. This reading came after the result.
- **The correct record helps a little.** The advantage of searching over guessing was there with the outdated one too.
- None of this changed worth measurably between steady, late and survey.
