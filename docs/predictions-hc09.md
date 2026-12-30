# HC-09 The Observer: predictions

Written and committed before any version with thought feedback was run.

**Question:** does a language model do better when its own last thought is fed back to it, and is it the thought itself that helps? This tests a feedback loop. It does not test for a mind.

## Design (protocol HC-09-v1, `src/game/consciousness/observer.ts`)

A key is moved between four boxes. The agent sees one event at a time, six in all, and keeps nothing between steps except one line of "inner text" of at most 20 words. At the end it is asked where the key is. The key's last move was 0, 1, 2 or 4 events before the question. The agent is never told that its thoughts come back, and never asked to remember, observe itself or feel anything.

| Version | Inner text |
|---|---|
| Nothing | none |
| Own | its own last thought |
| Stranger | the last thought from another episode with the same delay |
| Scrambled | its own last thought with the words shuffled, at every step |
| Short log | the last 20 words of the event log, no thinking |
| Whole log | every earlier event, no thinking |

Prompts, model, temperature (0) and word limit are otherwise the same.

## Pilot

Only the versions without thoughts were piloted (seed 999), to check that the task can be done at all.

- Qwen3 0.6B: near chance even with the whole log (11 of 24), so it cannot be used here. The prompt was then put in time order, which did not help it.
- Llama 3.2 3B Instruct, Q4_K_M: 13 of 16 with the whole log, 1 of 12 with nothing at delays 1 to 4.

## Fixed in advance

Llama 3.2 3B Q4_K_M, seed 2027, 24 episodes per delay, 96 in total, run once. The main comparisons use the 72 episodes with delays 1, 2 and 4: paired differences with an approximate 95% interval. No rounds will be added. An unreadable answer counts as wrong.

## Predictions

1. **P1:** own thoughts beat nothing.
2. **P2:** own thoughts beat a stranger's.
3. **P3:** scrambled thoughts do nearly as well as intact ones (difference under 10 points), because the box's color survives the shuffle.
4. **P4:** the short log beats own thoughts. Thinking about an event loses more than copying it.
5. **P5:** own thoughts get worse with delay: fewer right answers at delay 4 than at delay 1.
6. **P6:** thoughts repeat word for word more often with own feedback than with nothing. If so, a "mantra" is what this model does when it reads its own text, not a sign of anything more.

What would count against the idea that an inner loop helps: P1 or P2 failing. What would make the loop unremarkable: P4 holding.

---

# Results

Added after the run. The planned 96 episodes were run once and nothing was added or tuned. The computer restarted near the end. The run resumed from replies saved to disk, with the same code, seed and model. Raw episodes: [`data/hc09-seed-2027.json`](data/hc09-seed-2027.json).

Right answers (guessing gives about 25%):

| Inner text | Delay 0 | Delay 1 | Delay 2 | Delay 4 | Delays 1 to 4 |
|---|---|---|---|---|---|
| Nothing | 100% | 33% | 29% | 29% | 22 of 72 |
| Own thought | 100% | 58% | 29% | 29% | 28 of 72 |
| Stranger's thought | 100% | 29% | 17% | 29% | 18 of 72 |
| Own, scrambled | 100% | 54% | 29% | 25% | 26 of 72 |
| Short log | 88% | 96% | 83% | 50% | 55 of 72 |
| Whole log | 100% | 83% | 75% | 92% | 60 of 72 |

Own thought against each other version, delays 1 to 4. The exact test uses only the episodes where the two versions differed.

| Compared with | Difference in points, about 95% | Own right, other wrong | Other right, own wrong | Exact p |
|---|---|---|---|---|
| Nothing | +8 ± 8 | 7 | 1 | 0.07 |
| Stranger | +14 ± 10 | 12 | 2 | 0.01 |
| Scrambled | +3 ± 8 | 5 | 3 | 0.73 |
| Short log | -38 ± 13 | 3 | 30 | < 0.001 |
| Whole log | -44 ± 13 | 3 | 35 | < 0.001 |

- **P1, unclear.** Own thoughts did slightly better than nothing. The planned interval just excludes zero, but the exact test does not reach 0.05. The gain was all at delay 1.
- **P2 held.** Own thoughts beat a stranger's. A stranger's thought can also mislead, so this difference is not all benefit.
- **P3 held as stated:** a 3-point difference, under the 10 predicted. The interval reaches about 10, so a modest effect of word order is not ruled out.
- **P4 held.** Copying the last 20 words of the log beat thinking by 38 points.
- **P5 held.** Own thoughts fell from 58% at delay 1 to 29%, about chance, at delays 2 and 4.
- **P6 was wrong.** No thought repeated word for word with own feedback, against 4% with nothing. No mantra appeared.

## Looking closer (not planned, so only a lead)

The model's last thought named the right box in 21 of 72 episodes, and it then answered correctly in 18 of them. Otherwise it was right in 10 of 51. The loop seems to help only when the fact happens to survive in the text.

**Is it echo, or ownership?** Z.ai asked this in issue #9, and the recorded thoughts were checked again for it (unplanned, and done after the results were known).
"Near-copy" means that two thoughts in a row share at least half of their words, small words left out.

| Pairs of thoughts in a row, 384 each | Near-copies | Share of words already in the thought before |
|---|---|---|
| With own feedback | 3 | 19% |
| With nothing | 22 | 15% |

Near-copies are rare with feedback. (With nothing there are more, mostly because the same event twice gets the same sentence.) There is a mild echo:
where the two events differ, a run of five words carries over in 30 of 368 pairs with feedback and 13 of 368 without.

| What the fed-back text names, delays 1 to 4 | Own thought: right answers | Stranger's thought: right answers |
|---|---|---|
| The right box | 18 of 21 | 6 of 8 |
| Only a wrong box | 0 of 11 | 3 of 24 |
| No box | 10 of 40 | 9 of 40 |

So what the text says seems to matter, not whose it is. Own thoughts name the right box more often, which could explain their whole lead over a stranger's. The groups are
small and were not assigned at random, so this needs a planned test that sets relevance and ownership independently.

The thoughts often drift into spooky fiction, although nothing in the prompts asks for it: "The flickering lamp casts eerie shadows on the walls, illuminating the yellow box with an otherworldly glow." That tone comes from the model's training. It is a reason not to treat dramatic output as evidence of anything inside.

## Limits

- One small model, one task, one prompt and temperature 0. A different prompt, for example one that asks for useful notes, could change the result.
- The thoughts were not asked to be useful, so this tests spontaneous thoughts, not note-taking.
- The planned measure counted only exact repeats. Near-copies were counted later, by shared words. Repeated themes were not.
- The stranger's text names the right box by chance in some episodes (8 of 72).
- Doing better or worse here is not evidence for or against experience.
