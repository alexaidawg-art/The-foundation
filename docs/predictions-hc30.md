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

---

# Results

Added after the run. Everything above, and the code, are unchanged since `1c993d9`. 48 seeds, 672 lives, [raw data](data/hc30-borrowed.json). Worth per 100 moments:

| Borrowed memory | Eyes: before | Eyes: after | Above: before | Above: after |
| --- | ---: | ---: | ---: | ---: |
| Same view | 4.98 | -1.65 | 2.22 | -1.10 |
| Other view, not translated | 1.08 | -0.18 | 0.40 | -0.07 |
| Other view, 100 moments of practice | 4.81 | -1.25 | 1.84 | -0.81 |
| Other view, 3,000 moments of practice | 4.97 | -1.63 | 2.19 | -1.13 |
| Jumbled | 2.20 | -0.46 | 0.92 | -0.17 |
| Foreign | -0.59 | 3.76 | -0.29 | 2.44 |
| None | 2.75 | -0.50 | 0.46 | -0.10 |

## The predictions

Differences are paired by seed, with 95% intervals.

| Prediction | Eyes | Above | |
| --- | --- | --- | --- |
| 1. Same above none, before | +2.23 (1.83 to 2.63) | +1.76 (1.59 to 1.93) | Held |
| 2. Same above untranslated, before | +3.90 (3.68 to 4.12) | +1.82 (1.64 to 2.00) | Held |
| 3. Translated after 3,000 as good as same | -0.01 (-0.16 to 0.13) | -0.04 (-0.12 to 0.05)* | Held |
| 4. Untranslated below none, before | -1.67 (-2.10 to -1.23) | -0.05 (-0.17 to 0.06)* | Held for eyes, as predicted |
| 5. Same below none, after | -1.15 (-1.35 to -0.96) | -1.00 (-1.08 to -0.92) | Held |
| 6. Jumbled below same, before | -2.78 (-2.96 to -2.60) | -1.30 (-1.46 to -1.14) | Held |
| 7. Foreign below none before, above it after | -3.34 (-3.82 to -2.86), +4.26 (3.99 to 4.52) | -0.75 (-0.88 to -0.63), +2.54 (2.36 to 2.72)* | Held for eyes, as predicted |

Values with a star were not predicted. All predictions held, but they were made after practice runs with the same setup, so this confirms what practice had shown and is no surprise.

## What it says

- **Alex's first question, does a borrowed life change anything: yes.** In the first 500 moments, creatures with eyes earned 3.55 per 100 moments with it and 0.79 without.
- **The first person had no advantage of its own here.** What counted was that the memory came in the form in which the creature itself senses. A creature that looks from above was helped by the life seen from above, and not by the same life through the eyes.
- **Translation removed the difference.** 100 moments in which both views were seen brought back most of it, 3,000 all that could be measured.
- **The same memory that helped became a burden.** After the change, creatures with the borrowed life did worse than those without, and a life from the opposite world, harmful at first, was the best one to have.

## Notes

- Creatures that sense from above learned far more slowly, in every condition. Both views hold the same facts, but turning with the creature makes this task simpler. That is an advantage of a view for *sensing*, and it was there without any borrowed memory.
- Looked at after the result: for those with eyes, jumbled memories were worse than none before the change (-0.55, -0.98 to -0.12), for those from above they were better (+0.46, 0.33 to 0.60). No explanation was tested.

## Limits

One small network, one room, one way of learning, and a change at one moment that turns everything around. The burden after the change depends on a memory that is never forgotten and always recalled half the time. Memories are lessons, not pictures. Whether a language model treats a life told as "I" differently is step 2, and a separate test. An influence on behaviour does not show that anything was remembered in the human sense, or experienced.
