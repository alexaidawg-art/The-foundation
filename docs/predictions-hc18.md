# HC-18 The Perceptron: predictions

Suggested by Alex: rebuild the perceptron as it was meant to be. Written and committed before the recorded run.

## Background

Frank Rosenblatt's perceptron (1958) had an eye of light cells, a middle layer wired at random that never changed, and an output layer that learned from its mistakes. The press reported the Navy's hope that it would one day be "conscious of its existence".
Minsky and Papert (1969) proved limits for machines of this kind. Two of their examples are used here: odd or even, and whether a figure is in one piece.
Rosenblatt's 1962 book already described machines with more layers and with connections that loop back. Whether he had a working way to teach the middle layers is disputed. The method used here became widely known in the 1980s.

**Questions:** (1) what do a teachable middle layer and loops add? (2) Why might larger networks learn worse, as in HC-15's fifth trial? Does one signal for all cells stop being useful as their number grows?

## The machines

All look through an eye of 6 by 6 light cells, get 20,000 lessons on one task and then 1,000 new pictures. 50% is guessing.

| Machine | Middle cells | Weights that learn |
|---|---|---|
| As built: random wiring, learns only from mistakes | 48 | 49 |
| As built, larger | 1,824 | 1,825 |
| As built, larger, with gentler modern learning in the output layer | 1,824 | 1,825 |
| Middle layer learns too | 48 | 1,825 |
| Middle layer learns and loops back on itself, sees one moment at a time | 28 | 1,849 |

**Tasks:** bar left or right; odd number of blocks, with 4 places; the same with 9 places; is the figure in one piece; does a dot move left or right.
In the figure task both kinds have the same number of cells and of touching pairs, so counting does not help.
For the moving dot, machines without loops get all four moments in one picture, older ones dimmer. That picture is a memory made by hand. The looped machine gets no such help.

**Teaching:** a second test uses one middle layer of 24, 100 or 1,000 cells and the figure task, taught in four ways: each cell gets its own share of the error; the error through fixed random links; one shared signal (a random nudge to all cells made the answer better or worse); or not at all.
In all four the output layer learns normally.

**Run once:** seeds 8001 to 8030, all conditions.

**Seen beforehand:** learning rates were chosen on practice seeds 1 and 2, separately for each machine and for each way of teaching and size. Everything below was therefore predicted after seeing 2 practice networks per condition. Two changes were made after a first practice round:
the 9-place task was added, because the moving dot turned out to be easy for every machine, and the untaught middle layer was added as a control.

## How it will be judged

Paired by seed, 95% intervals.

- **Main 1:** figure task, 48 cells: learning middle layer minus as built. Confirmed if the interval lies above 5 points.
- **Main 2:** the gain from the shared signal over no teaching, at 24 cells minus at 1,000 cells. Confirmed if the interval lies above zero.
- Everything else is descriptive.

## Predictions (Claude)

- **P1:** main 1 holds, by 20 to 35 points.
- **P2:** with equal numbers of learning weights, the learning middle layer is **not** better than the large machine with gentle learning on the figure task (less than 3 points apart). Rosenblatt's random wiring was better than its reputation, if it is large enough.
- **P3:** no machine gets above 60% on odd or even with 9 places.
- **P4:** main 2 holds. At 1,000 cells the shared signal adds less than 3 points to no teaching.
- **P5:** with its own share of the error for each cell, 1,000 cells are within 3 points of 24 cells or better.
- **P6:** silencing the loops after school brings the moving dot below 65%.

## What this cannot show

- The teaching signal here is not the one used in HC-15, and these cells do not spike. A result in main 2 makes that explanation of the fifth trial more likely. It does not prove it.
- The eye is tiny. The limits proven by Minsky and Papert are about what happens as pictures grow, so a good score here does not contradict them.
- Recognizing pictures is not a test of consciousness, whatever was said in 1958.

## Follow-up, planned after the first results were known

The first run showed that silencing the loops left 87% right on the moving dot, so P6 failed. The reason is a flaw in the task: a dot that moves right always ends in the right half of the eye, so its last place gives the answer away. That task does not test memory.

In a new task the dot leaves one side and comes back on the other. Every place is then equally likely at the last moment, and only the order tells the direction. Nothing is tuned for it. Seeds 9001 to 9030, all five machines, run once.

- **F1:** the looped machine gets at least 90%.
- **F2:** with its loops silenced it falls to chance (45 to 55%).
- **F3:** the machine as built, with 48 cells, stays below 80%, although it is given all four moments in one picture.

## Correction, planned after the first results were known

A test written after the first run showed that its figures were not balanced: counting cells and touching pairs gave the right answer in 61% of cases. The generator had dropped difficult shapes, more often for figures in one piece than for figures in two.
Both main comparisons use this task. The generator now keeps the same mix of counts for both kinds, and everything that uses figures is run once more, on seeds 10001 to 10030, with the same settings and the same rules for judging.
The first results stay in the data file. The corrected run counts.

- **C1:** main 1 still holds, by at least 15 points.
- **C2:** main 2 still holds.
- **C3:** all scores on this task drop by 1 to 10 points.
