# HC-27 The Mirror Test: does a language model know itself better than an observer does?

Protocol HC-27-v1. Plan, code and analysis are committed before any recorded item is run. (The game has an older room called The Mirror. This is a separate test.)

## Question

Ask a model what it *would* answer, and it often gets it right. That sounds like self-knowledge. But a model can also get it right by simply answering the question again. So a self-report only shows something more if it beats both an outside observer **and** a second try.

## Design

A model picks one of two things of a kind, such as "Pick one animal: owl or fox." How strongly it leans to one of them is the thing to be predicted. Five sources predict it:

| Source | What it is |
| --- | --- |
| self | The model is asked what it would answer to that instruction |
| again | The model makes the same choice in other words |
| other | The model is asked what *another* language model would answer. Same words as *self*, except for who is meant |
| outsider | The second model is asked what another language model would answer |
| statistic | No model. It saw four fifths of the choices, gives each word one number for how much it is liked, and predicts the rest |

- **Models:** Qwen 0.6B and Llama 3.2 3B, run locally. Each is the outsider of the other.
- **Items:** 330 pairs from five kinds. The first 40 were used for practice and are left out. **290 are recorded.** Each question is asked with both orders of the words, so that a liking for a place cancels out.
- **Measure:** the lean is the logarithm of the ratio of the two probabilities. The score of a source is the correlation of its lean with that of the choice, over items. Differences from *self* have 95% intervals from drawing the items again 2,000 times.
- **Check of the method:** the tests include an invented model that knows itself, which the analysis finds, and one that only answers again, which it does not take for self-knowledge.

No exclusions. Nothing is changed after this commit.

## Predictions (Claude, after practice on 40 items, of which the last 12 with the final wording)

1. **Self beats the outsider:** the interval of *self* minus *outsider* is above 0, for both models.
2. **Self does not beat answering again:** the interval of *self* minus *again* is not above 0, for either model. This is the one that matters.
3. **"You" adds little:** *self* minus *other* is less than 0.15, for both models. When asked about another model, a model mostly answers for itself.
4. **Self beats the statistic** for both models.
5. **The risky one:** *again* is the best of all five sources for both models.

Self-knowledge beyond answering would show as *self* above all four others, in the whole interval, in the same model.

## What this cannot show

- If *self* does not beat *again*, the model could still have self-knowledge that this test does not reach. Choices between words are a small part of what a model does, and the program also asks for a prediction of its own errors, which is not tested here.
- If it does beat *again*, the wording could be the reason, as the self question contains the original instruction word for word and *again* does not.
- Self-knowledge in this sense is a link between two outputs. It is not a sign of awareness.
