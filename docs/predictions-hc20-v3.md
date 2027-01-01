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
