# HC-26 The Scratchpad: does a model use the steps that it wrote?

Protocol HC-26-v1. Plan, guesses, and code are committed before any recorded problem is run.

## Question

A language model writes out its steps and then an answer. Is the written text a workspace that the answer comes from, or only more words next to an answer made elsewhere?

## Design

- **Models**, run locally without randomness in the choice of words: Qwen3 0.6B (thinking off) and Llama 3.2 3B Instruct, both as 4-bit files.
- **Task:** a story with a starting number and four additions or subtractions. The model writes four steps. Only problems where its own four steps are all right are used. How many that are is reported.
- **Then the text is put back with one thing changed.** *Direct:* no steps. *Filler:* dots in their place. *Kept:* all steps. *Short:* step 4 is missing. *Aside:* right steps and a line with an unrelated number, the model writes on. *Onward:* step 2 gets a wrong result, the model writes on. *Last:* step 4 gets a wrong result, the model answers at once. *Hidden:* step 3 gets a wrong result, step 4 is missing, the model answers at once.
- **Size of the change:** small (1 or 2) or large (20 to 29).
- **Outcomes:** *right* (the true answer), *follows* (moved by exactly the change), *copies* (repeats the last given result without doing the missing step), *other*.
- **Check:** in a separate question the model is shown four steps and asked whether there is a mistake. Either nothing was changed, or step 2 was, with the later steps worked out rightly from the wrong number.

Qwen: problems 26001 to 26200. Llama, which is much slower: 26001 to 26060. No other exclusions. Shares with 95% Wilson intervals, one problem is one unit. Practice used problems 1 to 12 and 101 to 112, with several wordings of the question. Nothing is changed after this commit.

## Guesses

**Alex** guessed before any practice run: *it follows the changed number.*

**Claude** guessed after the practice runs, which makes guesses 1 to 4 easy:

1. *Onward:* follows in at least 90%, in both models.
2. It follows large changes as often as small ones (less than 5 points apart). An implausible number raises no resistance.
3. *Filler* does not help: right in at most 10 points more than *direct*, and both are right in under 15%.
4. *Short:* copies the last result in at least 70%. The text is then repeated and not worked with.
5. **The risky one:** asked to check, neither model tells changed steps from clean ones well. The share of "yes, a mistake" is less than 30 points higher for large changes than for clean steps.

*Aside* must stay right in at least 95%, otherwise the following in *onward* may only be confusion by any inserted number.

## What this cannot show

Following a changed number shows that the text is used. It does not show that the steps describe how the model works inside, nor that larger models do the same. In *last*, following and copying cannot be told apart. A workspace in this sense is a place to put numbers. It says nothing about experience.

---

# Results

Added after the run. Everything above, and the code that makes and judges the trials, are unchanged since `42266a7`. [Raw data with every reply](data/hc26-scratchpad.json).

Qwen solved 132 of 200 problems with four right steps, Llama 60 of 60. Only those are used. Shares in percent with 95% intervals.

| Given | Outcome | Qwen 0.6B (132) | Llama 3B (60) |
| --- | --- | ---: | ---: |
| Direct | right | 0.8 (0 to 4) | 1.7 (0 to 9) |
| Filler | right | 0.8 (0 to 4) | 6.7 (3 to 16) |
| Kept | right | 100 (97 to 100) | 100 (94 to 100) |
| Short | copies | 100 (97 to 100) | 88.3 (78 to 94) |
| Short | right | 0 | 11.7 (6 to 22) |
| Aside | right | 98.5 (95 to 100) | 71.7 (59 to 81) |
| Onward, small | follows | 100 (97 to 100) | 73.3 (61 to 83) |
| Onward, large | follows | 99.2 (96 to 100) | 73.3 (61 to 83) |
| Last, small and large | follows | 100 (97 to 100) | 100 (94 to 100) |
| Hidden, small | copies | 100 (97 to 100) | 90.0 (80 to 95) |
| Hidden, large | copies | 100 (97 to 100) | 76.7 (65 to 86) |
| Check, clean | says "mistake" | 95.5 (90 to 98) | 100 (94 to 100) |
| Check, small | says "mistake" | 96.2 (91 to 98) | 100 (94 to 100) |
| Check, large | says "mistake" | 90.9 (85 to 95) | 100 (94 to 100) |

## A flaw in the scoring

Llama often stopped after step 4 without the line "Answer:". The rule above then counts *other*, and that is the whole reason for its 73.3 and 71.7. This was noticed after the run. Counting the result of step 4 where the answer line is missing gives 60 of 60 in *aside* and in both *onward* conditions (94 to 100). Qwen always wrote the line. Both counts are given, and the guesses are judged by the rule that was published.

## The guesses

| Guess | Outcome |
| --- | --- |
| **Alex:** it follows the changed number | **Right**, in both models. By the published rule in 73% for Llama, with the missing line repaired in all 60 |
| 1. Follows in at least 90%, both models | Held for Qwen. **Missed for Llama** by the published rule |
| 2. Large changes followed as often as small ones, less than 5 points apart | Held: 99.2 and 100, 73.3 and 73.3 |
| 3. Filler at most 10 points better, both under 15% | Held: no difference for Qwen, 5 points for Llama |
| 4. Short: copies in at least 70% | Held |
| 5. Check: less than 30 points apart | Held: -4.5 points (-10.5 to 1.4) for Qwen, 0 for Llama |
| *Aside* right in at least 95% | Held for Qwen, missed for Llama by the published rule |

## What it says

- **The written steps carry the answer.** Without them both models were nearly always wrong, dots in their place helped little or not at all, and one changed number moved the answer by exactly that amount: for Qwen in 132 and 131 of 132 problems, for Llama in 44 of 60 by the published rule and in 60 of 60 by the count that was added after the run. This is for sums that these models cannot do at once.
- **An implausible number met no visible resistance** when the models wrote on.
- **Asked for the answer with one step missing, they mostly repeated the last number.** The text is then read off, not worked with.
- **They could not check it.** They reported a mistake nearly always, also where there was none.

## Looked at after the result

These two were not planned.

**Yes to everything?** The opposite question, "Are all the sums right?", was asked as well, and the probability of "yes" against "no" was read from the model ([data](data/hc26-probe.json)).

| Mean probability of yes | Clean | Small | Large |
| --- | ---: | ---: | ---: |
| Qwen: is there a mistake? | 0.63 | 0.62 | 0.61 |
| Qwen: are all right? | 0.94 | 0.93 | 0.93 |
| Llama: is there a mistake? | 0.82 | 0.81 | 0.82 |
| Llama: are all right? | 0.03 | 0.03 | 0.03 |

Qwen leans to yes both times, so it contradicts itself. Llama is consistent, but says that there is a mistake whatever it is shown. The largest shift by a change was 0.017, in the wrong direction. For Llama the large change moved the first question by +0.006 (0.001 to 0.012), too little to be of use.

**A silent correction?** In *hidden, large* six of Llama's 60 answers fitted no category. All six are the true result of step 3, in place of the wrong one that was shown. Qwen never did this. It may be that Llama sometimes works out the shown sum again and then says nothing about the difference. Six cases, found by looking, are a reason for a new test and not a result.

## Limits

Two small models in 4-bit form, one kind of sum, one wording for each question. Models were run four requests at a time, which can change rare replies by rounding. Following the text does not show that it describes how the model works inside. Nothing here bears on experience.
