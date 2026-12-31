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

## Results

All three runs were done once, after their predictions were pushed (`fb23e99`, `f0c709e` and `8c1457e`). The figure column and the teaching table come from the corrected run. Raw data: [data/hc18-perceptron.json](data/hc18-perceptron.json). Share of right answers, 30 seeds each. 50% is guessing.

| Machine | Side | Odd, 4 places | Odd, 9 places | One piece | Moving dot | Dot on a loop (follow-up) |
|---|---|---|---|---|---|---|
| As built, 48 cells | 98.8% | 54.5% | 48.3% | 56.4% | 99.3% | 67.3% |
| As built, 1,824 cells | 99.9% | 86.4% | 50.0% | 81.2% | 100% | 100% |
| The same, gentler learning | 100% | 89.0% | 50.1% | 83.2% | 100% | 100% |
| Middle layer learns, 48 cells | 100% | 96.7% | 49.7% | 82.3% | 100% | 66.4% |
| Middle layer learns and loops, 28 cells | 99.9% | 95.5% | 53.2% | 80.7% | 100% | 100% |
| The same, loops silenced after school | 99.8% | 72.8% | 50.3% | 67.0% | 87.0% | **49.6%** |

| Teaching the middle layer (one piece) | 24 cells | 100 | 1,000 |
|---|---|---|---|
| Each cell its own share of the error | 81.2% | 83.0% | 81.9% |
| The error through random links | 80.1% | 78.5% | 78.8% |
| One signal for all cells | 72.6% | 73.0% | 78.3% |
| Not taught | 62.7% | 68.7% | 79.4% |

- **Main 1 confirmed:** with 48 cells, the learning middle layer is 25.9 points better (24.7 to 27.2). First run: 28.4.
- **Main 2 confirmed:** the shared signal adds 10.0 points to no teaching at 24 cells, 4.3 at 100 and -1.2 at 1,000. The difference is 11.1 points (10.1 to 12.1). First run: 12.4.

| Prediction | Outcome |
|---|---|
| P1 main 1, by 20 to 35 points | Held |
| P2 equal weights: under 3 points apart | Held: -0.8 (-2.6 to 0.9) |
| P3 nobody above 60% with 9 places | Held on average. One looped machine reached 68% |
| P4 shared signal adds under 3 points at 1,000 cells | Held: it adds nothing |
| P5 own share: 1,000 cells not worse than 24 by 3 points | Held |
| P6 silencing the loops: moving dot below 65% | **Wrong:** 87%. The task was flawed, see above |
| F1 looped machine at least 90% | Held: 100% |
| F2 loops silenced: chance | Held |
| F3 as built, 48 cells, below 80% | Held |
| C1, C2 both main results hold with balanced figures | Held |
| C3 all figure scores drop by 1 to 10 points | **Wrong:** most dropped by about 1 point, some rose. The imbalance had hardly been used |

## What it means

- **Rosenblatt's machine was better than its reputation, but wasteful.** Random wiring that never changes gets close to a learning middle layer if there is enough of it. It needs 38 times as many cells for that.
- **It even won once.** On the dot on a loop, large random wiring got everything right and the learning middle layer without loops only 66%. Its learning rate was chosen on other tasks, so a better setting might close that gap.
- **Loops are a memory.** The looped machine sees one moment at a time and is still always right. Without its loops it is a coin toss.
- **Nobody solved the hard puzzle.** Odd or even with 9 places stayed at chance for old and new machines alike, within 20,000 lessons.
- **A shared signal does not teach a large middle layer.** At 1,000 cells it did no better than leaving the layer alone, while an individual signal kept working. This fits our explanation of why larger networks did not gain in HC-15's fifth trial.

## Limits

- Part of main 2 is a ceiling: an untaught layer gets better with size, so there is less left to add. The individual signal's gain shrank too, from 18.6 to 2.5 points. The shared signal is singled out by having no gain left at all.
- Large networks with a shared signal did not get *worse* here, as they did in HC-15. So this explains at most part of that result.
- The gentler teaching methods are close relatives of modern practice, not something Rosenblatt is known to have had.
- The figure task can be solved without following the whole outline: for figures without holes, the number of pieces is cells minus touching pairs plus full squares of four, and each of these can be counted locally. So it does not need a global view, and the good scores do not show one.
- The eye has 36 light cells. The limits proven in 1969 concern growing pictures.
- None of this is about experience. These are scores for sorting small pictures.

## Sources

- Rosenblatt, *Principles of Neurodynamics*, 1962 ([scan](https://papers.baulab.info/papers/Rosenblatt-1962.pdf)). Not read in full for this page.
- [Did Frank Rosenblatt invent deep learning in 1962?](https://websites.umass.edu/comphon/?p=798), on the dispute about training middle layers
- [Professor's perceptron paved the way for AI, 60 years too soon](https://news.cornell.edu/node/313946), Cornell, and [Smithsonian Magazine](https://www.smithsonianmag.com/innovation/early-days-machine-learning-massive-computers-said-george-harrison-was-woman-ai-come-long-way-180988805/) on the press of 1958
- Minsky and Papert, *Perceptrons*, 1969: from general knowledge, not checked against the book

## Added after review

ChatGPT's review of PR #16 found that the exam pictures are not all new, as the design section says. They are drawn separately from the lessons, but a task with few possible pictures repeats them. Neither the data nor the plan was changed. Share of the 1,000 exam pictures that had come up in the 20,000 lessons (seeds 9001 and 9030):

| Side | Odd, 4 places | Odd, 9 places | One piece | Moving dot | Dot on a loop |
|---|---|---|---|---|---|
| 66 to 70% | 55 to 58% | 22 to 23% | 13 to 14% | 100% (36 possible) | 100% (72 possible) |

- Both main comparisons use the figure task, where about 87% of the exam pictures were new.
- **The dot tasks show no transfer to unseen sequences.** The large random machine could have learned all 72 by heart. That loops carry order over time still stands: without them the last picture holds no answer at all.
- "As built" is too strong. The machine is a simplified model inspired by the one of 1958, and was not checked against the original design in detail. The chamber now calls it "1958 style".

A test of real transfer would hold back some rows, starting places or speeds, or use a larger eye.
