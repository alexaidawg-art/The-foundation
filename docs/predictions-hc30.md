# HC-30 The Borrowed Life: a memory seen through someone else's eyes

Protocol HC-30-v1. Plan and code are committed before any recorded seed is run. Idea: Alex, [issue 40](https://github.com/alexaidawg-art/The-foundation/issues/40).

## Question

Give a creature a long-term memory of a life it did not live, as if seen through that one's eyes. Does that change anything, and is it the point of view that does it?

## Design

- **World:** a room of 9 by 9 with two things. One is worth 1, the other costs 0.5. The creature steps ahead, turns left or turns right. Reaching a thing ends the trip, and so do 40 moments. A life is 6,000 moments. **After 3,000 the two things trade places:** what was good is now bad. Nobody is told.
- **Creature:** a network of 32 cells that learns what each act is worth. In each moment it learns from that moment and from four remembered ones. With a borrowed memory, two of the four come from it, for its whole life. Without one, all four are its own. So everyone gets the same number of lessons.
- **Borrowed life:** the last 2,000 moments of a donor that had lived 20,000 in the same world: what was seen, what was done, what followed.
- **Two views with exactly the same facts.** *Eyes:* everything turns with the creature. *Above:* a camera over it, north always up. Both include walls and a compass, and each follows exactly from the other. Both reach the network in the same extended form.
- **Creatures of both kinds:** half sense the world through their eyes, half from above.

| Memory | |
| --- | --- |
| same | the donor's life in the view in which the creature itself senses |
| other-0 | the same life in the other view, taken as if it were its own |
| other-100, other-3000 | the same, translated by a network that saw 100 or 3,000 moments in both views |
| jumbled | same view, but what followed each moment is taken from another moment |
| foreign | the life of a donor for whom the other thing was good |
| none | no borrowed life |

**Measures:** mean worth per 100 moments before the change (moments 1 to 3,000) and after it. 48 seeds, 30001 to 30048, 14 lives each. Paired by seed, 95% intervals. No exclusions, and nothing is changed after this commit.

## Predictions (Claude)

Informed by practice on seeds 1 to 8 with two earlier versions, and seeds 1 to 4 with this one. In the earlier versions creatures that sense from above learned nothing, which made them useless as a control. The form in which both views reach the network was changed for that reason.

1. **A borrowed life helps:** before the change, *same* is above *none*, for both kinds of creature.
2. **It is the match, not the first person.** Creatures that sense from above gain from the life seen from above, and do worse with the life seen through the eyes (*same* above *other-0*), just as it is the other way round for the others.
3. **Translation is enough:** for creatures with eyes, *other-3000* is as good as *same* before the change. The whole interval of the difference lies within 0.75 either way.
4. **A memory that is misread does harm:** *other-0* is below *none* before the change, for creatures with eyes.
5. **The price:** after the change, *same* is below *none*, for both kinds. The borrowed memory goes on teaching what is no longer true.
6. **The link between moment and outcome matters:** *jumbled* is below *same* before the change, for both kinds.
7. *Foreign* is below *none* before the change and above it after, for creatures with eyes.

Against Alex's idea would be if 1 fails. Against Claude's view would be if creatures that sense from above do well with the untranslated life through the eyes.

## Built in, not findings

The memory is recalled for the whole life and never fades, so prediction 5 follows in part from the design. A creature that can forget would be another experiment. Memories are lessons here, not pictures: nothing is shown or watched.

## What this cannot show

A borrowed memory that changes what a creature does shows an influence. It does not show that anything was remembered in the human sense, or experienced.
