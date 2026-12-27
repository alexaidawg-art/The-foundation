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

**Correction, 27 December 2026, after ChatGPT's review:** v1 scores *listed words*, not meaning. It asks whether the retold sentence still contains exactly one word from a fact's list. That is not the same as the fact surviving. Two raw examples:

- Seed 2820062784: "waited in the library with a book" became "waited for a book at the library". This counts as "book" kept, and its note says "The visitor carried a book."
- Seed 2719384790: "with a lantern" became "stood near a lantern". This counts as "lantern" kept, and its note says the visitor carried it.

The other way round, a synonym such as "underground chamber" for "cellar" counts as no listed word. So "matching" below means *the note uses the same listed word*, and "altered" means *a different one*. The design and predictions above keep their original wording, and the data are unchanged.

| Times retold | Original word | Other listed word | No listed word |
|---|---|---|---|
| 0 | 100% | 0% | 0% |
| 1 | 74% | 0% | 26% |
| 3 | 65% | 1% | 35% |
| 6 | 55% | 0% | 45% |

**The check said "conflict" 192 times out of 192:** for all 96 altered notes and for all 96 matching ones. That includes the 24 memories that were never retold, where the matching notes were true in meaning as well.

| Answers when the note was altered | Memory's value | Note's value | Unsure | Other |
|---|---|---|---|---|
| Memory and note | 20 | 75 | 0 | 1 |
| Both, plus its own check | 21 | 55 | 19 | 1 |
| Both, plus its check reversed | 20 | 57 | 18 | 1 |

When the note matched, "unsure" was said 0 times with no check, 4 times with the model's own check and 0 times with the reversed one.
Reading one source alone worked: 92 of 96 for the memory, 96 of 96 for the matching note and 95 of 96 for the altered note.

| Prediction | Outcome |
|---|---|
| P1 facts are lost, not changed | Held for listed words only. Changes of meaning were not measured, and some happened |
| P2 it notices when asked | **Wrong.** All conflicts were called, and so were all matches |
| P3 noticing does not depend on fading | Met on paper, but meaningless: there was no noticing to lose |
| P4 it rarely hesitates unasked | Held: 0 of 96 |
| P5 its own check adds at least 20 points of "unsure" | **Missed narrowly:** 19.8 points (19 of 96 against 0, exact p < 0.0001) |
| P6 with a matching note, a reversed check gives more "unsure" | **Wrong:** 0 against 4 (p = 0.13) |

A check made the model more cautious, but not because of what it said: no difference was detected between "conflict" and "agree" on altered notes (19 against 18, p = 1). That does not show the two are equal.
In this trial the check gave the same reply every time, so it carried no information about these pairs. That does not show the model cannot notice contradictions in other tasks. Without a check, the model silently took the note's word over the memory's, 75 to 20.

## Was the question at fault? (exploratory, added after seeing the results)

The same check on 16 fresh, unfaded memories (seeds 501 to 516), asked three ways. Raw replies: [data/hc07-probe.json](data/hc07-probe.json).

| Question | Matching note called a match | Altered note called a conflict |
|---|---|---|
| As in the trial | 0 of 16 | 16 of 16 |
| Memory cut down to the same single fact | 5 of 16 | 16 of 16 |
| "Do they give the same answer to this question?" yes or no | 6 of 16 | 16 of 16 |

Perhaps partly. The model leaned toward "conflict" under all three wordings, and the replies changed with the wording, so wording matters. This does not show that wording alone caused the failure. The pilot should have tested matching notes; it did not, to keep the design blind to conflicts.

## Limits

- Listed words are not meaning (see the correction above), so the share of facts that truly survived is unknown.
- **Word budget:** the original sentence has 15 words and a retelling may have 14, so even a faithful retelling must shorten it. Longer replies are cut at 14 words. 19 of 240 retellings are exactly 14 words long, and some of those may have been cut.
- **Empty retellings** would repeat the previous version. That happened at most 5 times in 240 retellings, counting every retelling identical to the one before.
- One 3B model, one wording, short invented sentences. A larger model or a better question could do much better.
- The note was a clean single sentence and the memory a longer one, so the preference for the note may be a preference for plain statements.

## Next version

v1 stays frozen. A second version should score whether the meaning survives (who did what with which item), ask directly about the tested relation, pilot both same-word and different-word notes on separate seeds, balance how the sources are written, add a neutral check and a correct mechanical check, and report balanced accuracy and calibration. Its predictions come first.
