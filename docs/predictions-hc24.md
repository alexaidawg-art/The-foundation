# HC-24 The Witness: what does a statement about oneself track?

Protocol HC-24-v1. This plan and the engine are committed before any of the recorded seeds is run.

## Question

When a system reports on its own state, does the report come from that state? Or is it only a good guess from the situation? In people and in large models the true state is not known. In this small creature it is known exactly, and can be changed from outside.

Related work: [Perez and Long 2023](https://arxiv.org/abs/2311.08576) propose training self-reports against known answers. [Lindsey 2026](https://arxiv.org/abs/2601.01828) changes internal states of large models and checks the reports. This is a toy version of both, not a replication.

## Design

- **Creature:** a network of 16 cells learns to decide left or right from eight noisy cues. Its *leaning* is the number from which it decides.
- **Reporter:** a second network of 24 cells reads the 16 cells and the eight cues, both with noise, and states the leaning as a number.
- **Six ways of teaching**, 60,000 lessons each: *truth* (own state, undisturbed moments only), *informed* (own state, in half the lessons changed from outside), *mimic* (the average state of eight other creatures for the same cues), *denier* (as informed, but for changed moments the target is the state without the change), *outside* (as truth, but it cannot see the cells), *shuffled* (own state of the lesson before).
- **Two views:** *clear* (noise 0.1 on the cells, 0.5 on the cues) and *dim* (0.5 and 0.1).
- **Exam:** 2,000 new moments. Each is repeated with the same noise and only the cells pushed: in directions used in lessons, in fresh directions never used, and in idle directions that change cells but not the leaning.
- **Measures:** agreement with the own and the others' leaning in calm moments (correlation); tracking (how far the report moves per unit that the leaning moves: 1 is right, 0 is no notice); response to idle pushes, relative to fresh ones; and how well the change can be read from the reporter's own cells, whatever it says.

48 seeds, 24001 to 24048. No exclusions. 95% intervals over seeds. Practice used seeds 1 to 8, and the predictions below are informed by it. Settings are not changed after this commit.

## Predictions

1. **Main:** calm accuracy does not show whether a report comes from the inside. For *truth*, tracking in fresh directions is at least 0.4 higher in the clear than in the dim view, while calm agreement differs by less than 0.01.
2. In the dim view *outside*, which cannot see the cells at all, agrees in calm moments as well as *truth* (difference under 0.01).
3. *Informed* tracks better than *truth* in taught directions, but not in fresh ones, in both views.
4. *Mimic* agrees more with the others than with itself, and tracks fresh changes less than *truth* in the clear view.
5. *Denier* in the clear view tracks taught directions at least 0.2 less than *truth*, but not less in fresh directions.
6. The change stays readable inside the *denier*: within 0.1 of *truth* in the clear view.
7. No way of teaching gives a clean report: with *informed* in the clear view, idle pushes still move the report at least 0.3 times as much as fresh ones.

## Fixed by the design, not findings

*Outside* cannot track anything, as it does not see the cells. *Shuffled* has nothing to learn. Pushes of 1.5 are large compared with ordinary activity.

## What this cannot show

Nothing here says that the creature experiences its state. A report that tracks is a measuring instrument that works, nothing more. One small architecture and one kind of state are tested.
