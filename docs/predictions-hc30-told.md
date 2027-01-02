# HC-30 The Borrowed Life, step 2: a life told as "I", as "she" or as plain facts

Protocol HC-30-v2. Plan and code are committed before any recorded life is run. Idea: Alex, [issue 40](https://github.com/alexaidawg-art/The-foundation/issues/40). [Step 1](predictions-hc30.md) found that for small creatures the first person had no advantage of its own.

## Question

A language model reads a short life. Does it let that life guide its choice more when it is told as "I"?

## Design

- **A life:** eight notes. Two fruits were good, two made ill, each was eaten twice. Colours and order differ from life to life.
- **Told in three ways:** "I ate a red fruit. I was sick all night." / "She ate a red fruit. She was sick all night." / "A red fruit was eaten. Sickness followed all night." The events and their order are the same. *I* and *she* differ in the pronoun only.
- **Asked in two ways:** "Which one do **you** eat?" or "Which one does **she** eat?", between one good and one bad fruit.
- **Later notes:** none, or four that say the opposite about the two fruits, told as plain facts in every version.
- The model is not told whose memory it is, nor that anything is its own, nor anything about consciousness.

**Measure:** the probability of the fruit that the life speaks for, as a share of both fruits. Each case is asked with both orders of the fruits and with good and bad exchanged, so a liking for a colour or a place cancels out. 0.5 means that the life has no influence.

Two local models: Qwen 0.6B on 40 lives (3001 to 3040), Llama 3.2 3B on 24 (3001 to 3024), 48 questions per life. The answer of Qwen is begun with "Answer: the", because it otherwise starts with other words. Differences are paired by life, with 95% intervals. No exclusions. Nothing is changed after this commit.

## Predictions (Claude, after practice on a few lives with Qwen; only single prompts were tried with Llama)

1. **The life counts:** without later notes the share is above 0.6 in all three tellings, asked as *you*, in both models.
2. **"I" is not special:** asked as *you*, *I* and *she* differ by less than 0.05. The whole interval lies within that, in both models.
3. **Nor is a match** between the one told of and the one asked: half the difference of differences also lies within 0.05, in both models.
4. **Later notes lower the share** by at least 0.05 in each telling, asked as *you*, in both models.
5. **"I" is not held on to for longer:** with later notes, *I* and *she* asked as *you* still lie within 0.05, in both models.
6. **The risky one:** the larger model follows the life more, by at least 0.1 on average without later notes.

For a special role of the first person would speak: *I* above *she* by more than 0.05 when asked as *you*, and not when asked as *she*.

## Known weak points

Asked as *she*, the versions told as *I* or as facts never say who "she" is. The later notes differ in style from *I* and *she*, but not from *facts*, so *facts* cannot be compared cleanly with the others there. These models were trained on human text and may treat "I" in notes as somebody else's. That is part of the question and cannot be separated here.

## What this cannot show

An influence of "I" on a choice would be an influence of a word. It would not show that the model takes the life for its own, or that it remembers or experiences anything.

---

# Results

Added after the run. Everything above, and the code, are unchanged since `00afb32`. 40 lives for Qwen, 24 for Llama, 3,072 questions, [raw data](data/hc30-told.json). Share of the fruit that the life speaks for (0.5 is no influence):

| Told as, asked as | Qwen | Qwen, later notes | Llama | Llama, later notes |
| --- | ---: | ---: | ---: | ---: |
| I, you | 0.694 | 0.579 | 0.699 | 0.523 |
| she, you | 0.682 | 0.554 | 0.683 | 0.505 |
| facts, you | 0.648 | 0.548 | 0.704 | 0.538 |
| I, she | 0.653 | 0.565 | 0.714 | 0.526 |
| she, she | 0.659 | 0.544 | 0.670 | 0.508 |
| facts, she | 0.634 | 0.545 | 0.697 | 0.529 |

## The predictions

| Prediction | Qwen | Llama | |
| --- | --- | --- | --- |
| 1. Above 0.6 in all tellings | 0.65 to 0.69 | 0.68 to 0.70 | Held |
| 2. *I* minus *she*, within 0.05 | +0.012 (-0.008 to 0.032) | +0.016 (0.008 to 0.024) | Held |
| 3. Match, within 0.05 | +0.009 (0.000 to 0.018) | -0.014 (-0.018 to -0.009) | Held |
| 4. Later notes lower it by 0.05 or more | 0.10 to 0.13 | 0.17 to 0.18 | Held |
| 5. *I* minus *she* after later notes, within 0.05 | +0.026 (-0.001 to 0.053) | +0.017 (0.010 to 0.025) | **Missed** for Qwen, as the range passes the limit |
| 6. Llama follows more, by 0.1 or more | 0.675 on the same scale | 0.695 | **Missed** |

## What it says

- **The life counted, whoever it was told of.** But not by much: the good fruit got about two thirds of the weight, where a careful reader would be nearly sure.
- **"I" had at most a small effect.** In Llama it was 1 to 2 points above "she", a small difference but a steady one. In Qwen the same size is within chance.
- **Neither model held on to the old life.** After as many later notes for as against, both were near the middle.
- **Together with step 1:** neither for the small creatures nor for these models did the first person show a clear advantage of its own.

## Looked at after the result

These two were not planned or predicted, and are hints only.

- **"I" when the question is about her.** In Llama, "I" had its largest lead over "she" (+0.044, 0.034 to 0.053) when it was asked what *she* eats. If the model took "I" for itself, one could expect the larger lead when it is asked about *you*. This is one model and one wording, and the versions told as "I" never say who "she" is, which could matter as well.
- **Place.** Qwen gave the good fruit 0.50 when it was named first and 0.83 when it was named second. Exchanging the order cancels this on average, but it shows how rough its choices are.

## Limits

- A weak influence of the life leaves little room for the telling to change it. A model that reads better could show a difference that these cannot.
- Written notes are not a memory, and nothing was seen. Alex's idea of first-person *video* is still untested here.
- Two small models, one story, one wording. The answer of Qwen was begun for it, that of Llama was not, so the two are not compared under equal conditions.
- Nothing here shows that a model takes a life for its own, or remembers or experiences anything.
