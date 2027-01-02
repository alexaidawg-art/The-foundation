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
