# HC-15 The Blank, third trial: hidden food and its own memories

Written and committed before any version except "own" had been run. The idea is Alex's: a blank network with memories of its own. ChatGPT asked for this control set.

**Question:** when food is hidden after a glimpse, do records that the network's own body made help it to find the food?
The second trial could not ask this, because its food was always in view and its memories came from a donor.

## Design (protocol HC-15-v3)

- **Hidden food:** food shows itself for 3 moments when it appears and for 3 moments in every 20 after that. In between it cannot be sensed.
- **Own records:** while the food is visible, the body notes the view, which output fired and how the view changed. The latest 200 notes are kept. No donor.
- **Recall:** while the food is hidden, the senses receive the last glimpse. After each output, that picture is moved on by the most similar note for the same output.
- Network, body, wiring rules, 5,000 moments of life and drive are as before. Every version gets the same rule for the teaching signal, the plain "that was closer" signal (0.58).
- **Test:** five new rooms of 100 moments, with wiring and records frozen. Wired by hand, always-visible food gives about 80 meals.

| Version | What the senses receive while food is hidden |
|---|---|
| Open | The real view. Food is never hidden (upper limit) |
| Own | Last glimpse, moved on by its own records |
| Scrambled | Last glimpse, moved on by a randomly drawn record |
| Sham | A random old glimpse, moved on by its own records |
| Held | Last glimpse, unchanged |
| None | Nothing |
| Own, no drive | As "own", without reward for eating or hunger-paced growth |

**Run once:** seeds 5001 to 5200, all versions. Each finished "own" network is then also tested with every other kind of recall, with its wiring untouched.

**Seen beforehand:** only "own", on seeds 1 to 12: 4 2 0 0 76 1 0 64 0 1 62 41 meals. Nothing was tuned afterwards.
The same 12 bodies wired by hand and given those records ate 28 to 87.

## How it will be judged

Main comparison: mean meals, own minus scrambled, paired by seed. The records earn credit if the 95% interval lies above zero **and** the difference is at least 5 meals.
All other comparisons are descriptive. "Learned" still means at least 25 meals.

## Predictions (Claude)

- **H1:** own beats scrambled by at least 5 meals.
- **H2:** own beats none by at least 5 meals.
- **H3:** own beats held, but by less than it beats scrambled.
- **H4:** sham does worse than own by at least 5 meals: moving on a wrong picture does not help.
- **H5:** open beats own by at least 10 meals.
- **H6:** without drive, own eats at least 5 meals fewer.
- **H7:** taking the memory away from finished "own" networks (tested with none) costs at least half of their meals.

## What this cannot show

- The memory store and the way it is used are built in. Only the wiring to the outputs is grown. So this tests whether such records are *useful*, not whether a network invents memory.
- The teaching signal still comes from the experimenter, who knows where the food is, even while it is hidden. That helps every version learn, but it reaches no version's senses.
- No claim about will, desire or experience.
