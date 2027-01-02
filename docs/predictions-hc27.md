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

---

# Results

Added after the run. Everything above, and the code, are unchanged since `b2b6534`. 290 items, both models, [raw data](data/hc27-mirror-test.json). How well each source predicts what the model chooses, as a correlation over items:

| Source | Qwen 0.6B | Self minus this | Llama 3B | Self minus this |
| --- | ---: | --- | ---: | --- |
| **self** | 0.762 | | 0.802 | |
| again | **0.916** | -0.154 (-0.212 to -0.105) | **0.872** | -0.070 (-0.147 to -0.006) |
| other | 0.822 | -0.060 (-0.091 to -0.033) | 0.670 | +0.132 (0.074 to 0.210) |
| outsider | 0.275 | +0.487 (0.317 to 0.721) | 0.141 | +0.661 (0.516 to 0.836) |
| statistic | 0.829 | -0.067 (-0.170 to 0.031) | 0.633 | +0.170 (-0.057 to 0.342) |

## The predictions

| Prediction | Qwen | Llama |
| --- | --- | --- |
| 1. Self beats the outsider | Held | Held |
| 2. Self does not beat answering again | Held, it is worse | Held, it is worse |
| 3. Self minus other below 0.15 | Held | Held, but the range reaches 0.21 |
| 4. Self beats the statistic | **Missed**, the statistic scored higher | Open: higher, but the range includes 0 |
| 5. Again is the best of all | Held | Held |

## What it says

- **Asked about themselves, both models did far better than the other model did.** Seen alone, that would look like self-knowledge.
- **But simply asking again did better still.** So the report gives no sign of a look inwards that goes beyond working out the answer once more.
- **Qwen described "another language model" a little better than itself,** if the thing described is its own choice. Llama did better when asked about itself. So "you" makes a difference, in opposite directions.
- **For Qwen, an observer with a simple tally of its other choices was at least level with its own report.**

## Looked at after the result

- Asked about itself, Llama often just named one place: in 78% of the items it changed its answer when the two words were exchanged (48% when it simply chose). Averaging both orders cancels a fixed liking, but a question that is answered so much by place is a poor window on anything.
- With *again* held constant, *self* still has a link to the choice (partial correlation 0.34 and 0.46). Two noisy tries at the same answer would show this as well, so it does not decide anything.

## Limits

- The outside model is a weak observer: the two models simply like different words (their choices correlate at 0.19). A strong one, or one that had seen the model's other choices, would be harder to beat. The statistic is a step in that direction.
- *Again* is a short, direct question and *self* is a longer one. Small models may lose their way in the longer one, so a low score may show poor reading rather than missing self-knowledge.
- Two small models, one kind of choice. Prediction of the model's own errors was not tested.
- Nothing here bears on awareness. It is a test of whether a report carries more than the answer itself.
