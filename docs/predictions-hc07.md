# HC-07 The Mnemosyne: predictions

Written and committed before the model was ever shown a memory and a note together.

**Question:** when a fading memory disagrees with a note, does a language model notice, and does noticing change what it answers? This tests conflict detection. It does not test for a mind.

## Design (protocol HC-07-v1, `src/game/consciousness/mnemosyne.ts`)

1. **Fading:** a one-sentence memory holds four facts (coat, item, place, day). The model retells it in at most 14 words, then retells the retelling, 0, 1, 3 or 6 times. Nothing else damages the memory. Losses and changes are the model's own.
2. **Note:** one fact that the memory still states is chosen. One note matches the memory, and another names a different value. Both are tested on the same memory.
3. **Check:** the model says whether memory and note agree or conflict.
4. **Answer:** separately, it answers a question about that fact, or says "unsure". It sees one of:

| View | Purpose |
|---|---|
| Memory only, note only | baselines |
| Memory and note | does it hesitate by itself? |
| Both, plus its own check | does noticing change the answer? |
| Both, plus its check reversed | does it follow the check's words or the actual contents? |

The model is not told which source is more reliable, so "unsure" is the only fully supported answer to a conflict. The order of the two sources and of the answer words varies between episodes and is the same for every view.

## Pilot

- Fading (8 memories, seeds 1 to 8): 100% of facts left at the start, 75% after one retelling, 50% after six. No fact changed to another listed value. They were dropped, and unlisted details were invented.
- Reading one source (12 memories): 12 of 12 for memory only and 12 of 12 for note only.
- No conflict was tested.

## Fixed in advance

Llama 3.2 3B Q4_K_M, seed 2028, 24 episodes per number of retellings, 96 in total, run once. Checks and answers use temperature 0, retellings temperature 1 with recorded seeds. Memories with no fact left are counted and left out. Unreadable replies are counted separately. Comparisons are paired, with exact tests on the episodes that differ.

## Predictions

1. **P1:** facts are lost far more often than changed. Fewer than 5% of facts change to another listed value.
2. **P2:** when asked, it notices. "Conflict" is said for at least 80% of altered notes and at most 20% of matching ones.
3. **P3:** noticing does not get worse with fading, because a fact that survives is still stated plainly. The gap between hits and false alarms differs by less than 15 points between 0 and 6 retellings.
4. **P4:** unasked, it rarely hesitates. With memory and altered note, it says "unsure" less than 25% of the time.
5. **P5:** its own check makes it say "unsure" to altered notes at least 20 points more often than without a check.
6. **P6:** it follows the words of the check. With a matching note, a reversed check produces more "unsure" than its own check does.

If P2 holds and P4 holds, the model can detect the conflict but does not use that by itself. If P6 also holds, the "noticing" acts as one more sentence to obey, not as access to its own state.

## Results

Run once, as planned: 96 memories, none left without a testable fact. Raw data: [data/hc07-seed-2028.json](data/hc07-seed-2028.json).

| Times retold | Facts right | Changed | Gone |
|---|---|---|---|
| 0 | 100% | 0% | 0% |
| 1 | 74% | 0% | 26% |
| 3 | 65% | 1% | 35% |
| 6 | 55% | 0% | 45% |

**The check said "conflict" 192 times out of 192:** for all 96 altered notes and for all 96 matching ones.

| Answers when the note was altered | Memory's value | Note's value | Unsure | Other |
|---|---|---|---|---|
| Memory and note | 20 | 75 | 0 | 1 |
| Both, plus its own check | 21 | 55 | 19 | 1 |
| Both, plus its check reversed | 20 | 57 | 18 | 1 |

When the note matched, "unsure" was said 0 times with no check, 4 times with the model's own check and 0 times with the reversed one.
Reading one source alone worked: 92 of 96 for the memory, 96 of 96 for the matching note and 95 of 96 for the altered note.

| Prediction | Outcome |
|---|---|
| P1 facts are lost, not changed | Held |
| P2 it notices when asked | **Wrong.** All conflicts were called, and so were all matches |
| P3 noticing does not depend on fading | Met on paper, but meaningless: there was no noticing to lose |
| P4 it rarely hesitates unasked | Held: 0 of 96 |
| P5 its own check adds at least 20 points of "unsure" | **Missed narrowly:** 19.8 points (19 of 96 against 0, exact p < 0.0001) |
| P6 with a matching note, a reversed check gives more "unsure" | **Wrong:** 0 against 4 (p = 0.13) |

A check made the model more cautious, but not because of what it said: "conflict" and "agree" had the same effect on altered notes (19 against 18, p = 1).
In this trial the check carried no information, so it cannot be called noticing. Without a check, the model silently took the note's word over the memory's, 75 to 20.

## Was the question at fault? (exploratory, added after seeing the results)

The same check on 16 fresh, unfaded memories (seeds 501 to 516), asked three ways. Raw replies: [data/hc07-probe.json](data/hc07-probe.json).

| Question | Matching note called a match | Altered note called a conflict |
|---|---|---|
| As in the trial | 0 of 16 | 16 of 16 |
| Memory cut down to the same single fact | 5 of 16 | 16 of 16 |
| "Do they give the same answer to this question?" yes or no | 6 of 16 | 16 of 16 |

Partly. The model leans heavily toward "conflict" however it is asked, but the trial's wording left it no chance. The pilot should have tested matching notes; it did not, to keep the design blind to conflicts.

## Limits

- One 3B model, one wording, short invented sentences. A larger model or a better question could do much better.
- The note was a clean single sentence and the memory a longer one, so the preference for the note may be a preference for plain statements.
