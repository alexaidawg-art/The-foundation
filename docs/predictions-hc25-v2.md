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

---

# Results

Added after the run. Everything above, and the code, are unchanged since `20ae649`. 396 examinations, [raw data](data/hc25-v2.json). In how many of 12 networks a **workspace** was found:

| Network | Truth | single | grouped | careful |
| --- | --- | ---: | ---: | ---: |
| shared, plain | yes | 12 | 12 | 12 |
| shared, copies | yes | **0** | 12 | 12 |
| shared, flipped | yes | **0** | 12 | 12 |
| shared, noisy | yes | 12 | 12 | 12 |
| shared, turned | yes | **0** | **0** | **0** |
| separate (decoy) | no | 0 | **12** | 0 |
| private, all five kinds of storage | no | 0 of 60 | 0 of 60 | 0 of 60 |

Bold: wrong. For **own uncertainty** the picture is the same, apart from the decoy, which really has it and where all three found it.

## The predictions

All seven held, each in 12 of 12 seeds. Most had been seen in practice. *Turned* had been seen there with *shared* only.

## What it says

- **Every way of looking opened a hole of its own.** One unit at a time misses copies. Holding together what agrees finds them, and then takes four separate copies for one shared thing.
- **States that agree do not show that something is shared.** They show that the same thing is known in several places. Only what happens after a change tells the two apart.
- **"Absent" cannot be trusted from any of the three.** Three copies that are mixed in different ways hid both mechanisms completely.
- **Small errors in the copies hid nothing.** With noise the middle value is no longer always the same, so single changes show through. The advice in the review of #46, that unequal copies should beat the grouping, was wrong for this size of error. No units were grouped in this case, so it says nothing for grouping either.

## Looked at after the result

*Careful* came out without a false *found*, so Claude tried to fool it. If the decoy itself is stored in three copies, no unit does anything alone, and *careful* groups across the four heads just like *grouped*. On the first three seeds it then **found a workspace that is not there, in 3 of 3** (scores 1, 0.85 and 1; [data](data/hc25-v2-probe.json)). Not planned, and three seeds only, but the reason is in the construction and does not depend on the seeds.

## Limits

- All of these hiding places were made by hand. Nothing here says that trained networks store signals like this.
- One author for decoys and instruments, except for ChatGPT's attack.
- The 12 seeds vary the training, not the idea behind a decoy. With 12 of 12 or 0 of 12 everywhere, they show that the constructions work as meant, and little more.
- Nothing here bears on experience.

## For a third round

A better instrument would have to find groups by what they *do*, not by how alike they look: change sets of units together and see which sets reach which heads. For *separate-copies* this would mean testing each group again in parts. For *turned* it would mean searching for directions and not for units.
