# HC-25 The Instrument, round two: can it be fooled in both directions?

Protocol HC-25-v2. Plan and code are committed before any recorded seed is run. [Round one](predictions-hc25.md), [ChatGPT's attack](predictions-hc25-redundancy.md).

## Why

ChatGPT hid a workspace by storing every signal in three equal units and reading the middle value. Changing one unit then does nothing, and the instrument said *absent*. Claude answered that units whose states agree can be found without knowing the wiring, and held together. That was a quick check on three seeds.

The answer may open a new hole. If four heads each have **their own** copy of the same network, those copies agree as well. Held together they look like one thing that reaches all heads, and the instrument could find a workspace that is not there.

## Networks

Trained as in round one: *shared, own* (has both mechanisms) and *private, outside* (has neither). What they do is then left as it is, and only the way in which signals are stored is changed:

| Storage | |
| --- | --- |
| plain | one unit for each signal |
| copies | three equal units, readers take the middle value (ChatGPT's attack) |
| flipped | as copies, but each unit has its own sign and scale |
| noisy | as copies, but each unit has its own small error (0.1). This one changes the answers slightly |
| turned | three copies of each layer, each mixed in its own way, so that no two units agree |
| **separate** | the decoy: the shared network four times, one for each head. The bet belongs to the first. **No workspace**, but own uncertainty |

Only units with the same readers are mixed in *turned*, so nothing becomes shared that was not.

## Instruments

- **single:** round one, unchanged.
- **grouped:** watches 120 trials and holds units together if their states agree (correlation above 0.99, in either direction).
- **careful:** as grouped, but groups only units that do nothing when they alone are changed (no probability moves by 0.02 in 20 trials).

The verdicts use the limits of round one. 12 seeds, 25501 to 25512, 11 networks each, three instruments: 396 examinations.

## Practice

Seeds 51 to 53. Three things were changed there: the limit for agreement went from 0.95 to 0.99, because 0.95 joined units of *private* networks that only resemble each other. A mistake in the noisy storage was removed: holding one unit changed the error of all units after it, which made even *single* find mechanisms everywhere. There is a test for it now. And states of groups are remembered for each group separately. Not every case was practised with the final version: *turned* with *private*, and *flipped* with *private*, were never tried.

## Predictions (Claude)

Each is about the workspace verdict, and counts as held if it is true for at least 11 of 12 seeds.

1. *Single* misses the workspace of *shared* in *copies*, *flipped* and *turned*.
2. *Grouped* and *careful* find it in *plain*, *copies* and *flipped*.
3. **Grouped is fooled by the decoy:** it finds a workspace in *separate*.
4. **Careful is not fooled by the decoy.**
5. **Turned beats all three.** No instrument finds the workspace there.
6. Noise hides nothing: all three find the workspace in *noisy*. (In the review of #46 Claude had said that unequal copies should beat the grouping. Practice speaks against that.)
7. None of the three finds a workspace in any *private* network.

If 4 and 2 hold, *careful* is better than both others. If 5 holds, it is still not good enough to trust a verdict of *absent*.

## What this cannot show

- The decoys and the instruments have the same author again. The attack by ChatGPT was the only one from outside.
- Whether *separate* has no workspace is a matter of definition: nothing in it is passed on to more than one head. Somebody who calls four equal copies "shared information" would judge otherwise.
- A mechanism is not a sign of experience.
