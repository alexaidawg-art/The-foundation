# HC-28 The Sleeper: learning new things without losing the old ones

Protocol HC-28-v1. Plan, code and settings are committed before any recorded seed is run.

## Question

A network that learns one subject after another tends to lose the earlier ones. What keeps them, if everyone has the same memory and does the same amount of work?

## Design

- **Six subjects in a row.** In each, 16 senses tell four kinds of things apart, and the same four answers are used in every subject. 1,000 moments each. The network has 32 cells, and nobody tells it which subject it is in.
- **Work:** four lessons in every moment. One is the new example. The other three come from the arm's memory.
- **Memory:** what is kept from one subject to the next may take up two numbers for every weight, 1,352 in all.

| Arm | What it keeps |
| --- | --- |
| rest | Nothing. The three lessons repeat the new example |
| replay | 79 real examples, a fair sample of everything seen |
| guard | For every weight its old value and how much it mattered. The weights are held back there |
| both | 39 real examples, and the guard on half of the weights |
| dream | 67 *random* inputs, each with the answer that the creature itself gave to it after the last subject |
| noise | 79 random inputs with random answers |
| together | Not a competitor: all subjects mixed from the start, to show what the network can do |

**Measures:** *kept* is the share of right answers over all six subjects at the end (0.25 is guessing). *Learned* is the score in each subject right after its lessons, *lost* the fall from there to the end.

**Settings:** every arm got the learning rate that kept most on 20 practice seeds, out of five. Guard and both also chose the strength of the guard, out of seven, so they had more chances. 100 recorded seeds, 28001 to 28100. Paired by seed, 95% intervals. No exclusions. Nothing is changed after this commit.

## Predictions (Claude, after the practice)

1. **Replay keeps much more than rest:** at least 0.15 more.
2. **Replay is the best competitor.** It keeps more than guard, both and dream.
3. **Half and half is no gain:** both keeps less than replay.
4. **Dreaming works.** Dream keeps at least 0.1 more than rest, without one real example in its memory.
5. **Noise does not.** It keeps less than rest. If random replay helped as much as real replay, the idea of replay would have failed.
6. **The close one:** dream keeps more than guard.

An interval on the right side of the limit counts as held.

## What is known already

None of these methods is new. Replay, guarding weights by their importance (elastic weight consolidation) and replaying random inputs with the network's own answers (pseudorehearsal) come from the literature. New here is only the comparison at equal memory in this small world.

## What this cannot show

- *Dream* is a name for a method. Nothing here sleeps or dreams in the human sense, and nothing bears on experience.
- Guard, both, dream and noise are told when a subject ends. Replay is not, and needs no such signal.
- The guard does some extra work to find out what matters, and needs room for it while it learns. That is not counted in its memory.
- A store of 79 examples is large for a world this small. With real senses the balance could be different.
