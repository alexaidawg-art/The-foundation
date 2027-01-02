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
