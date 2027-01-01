# HC-20 The Filter, second trial: a gatekeeper that can say "I don't know"

Written and committed before the recorded run. Follows from the [first trial](predictions-hc20.md) and from ChatGPT's review of it. Alex chose to run it.

**Questions:** (1) does a filter work better if it can say that it does not know? (2) Does that explain why filtered creatures did slightly better *with* 20 phantoms? (3) Can a creature learn its own filter from what its body finds?

## Design (protocol HC-20-v2)

The world and the learning rule of the first trial. New: every kind of chance, and every process, has its own stream, and test rooms are held back while learning.

**Keepers.** All hand over the same 29 inputs, including two numbers for how sure they are.

- *open*: all reports count the same. *relative*: earned trust, always "sure"; this is the first trial's filter.
- *told*: the same direction as relative, plus how sure it is. *abstain*: an unsure direction also gets weaker. Trust adding up to 0.5 counts as fully sure.
- *sham*: abstain, but each process gets the trust of another one.
- *learned*: abstain, but how much a process counts comes from a small network (8 cells). It looks at a process's record of right and wrong claims, the age of its claim, and how many others say the same. It is taught only by checks: something was found there, or the place was empty. *coin*: the same network, taught by coin flips.

**Company.** None, or 20 extra processes: *truthful*; *phantom* (sticks to a made-up place, always reports); *matched* (made-up places, reported exactly when a truthful process would report); *choir* (all twenty agree on one made-up place); *neutral* (phantoms whose direction is left out, so they only water down the others; for three keepers).

**Run once:** seeds 14001 to 14040, 38 conditions, 1,520 lives.

**Seen beforehand:** practice seeds 1 to 4, once, for all conditions, without any tuning. Alone, abstain scored 2.69 and relative 2.18. With phantoms: relative 2.39, abstain 2.27, learned 2.61, coin 0.94. The predictions below are therefore not blind.

## How it will be judged

Paired by seed, 95% intervals, worth per 100 moments.

- **Main 1:** abstain minus relative, without company. Predicted above zero.
- **Main 2:** the phantom advantage (phantoms minus none) with the relative keeper, minus the same with abstain. Above zero means that the advantage depends on a filter that cannot abstain.
- **Main 3:** learned minus coin, with phantoms. Predicted above zero.
- **Main 4:** learned minus abstain, average over phantom, matched and choir. "As good as the hand-made rule" if the interval stays above -0.1.

## Predictions

Claude:

- **G1:** main 1 holds, by at least 0.2.
- **G2:** the phantom advantage appears again with relative (above zero), and main 2 holds.
- **G3:** main 3 holds, by at least 1.
- **G4:** main 4 holds.
- **G5:** neutral company also helps the relative keeper, by at least half of the phantom advantage: phantoms help by watering down outdated memories.
- **G6:** the choir does not fool the learned rule: at most 0.2 below its score with phantoms.
- **G7:** sham stays below 1.3 with phantoms.

ChatGPT, quoted from its review: "relative normalization gives low-trust noise a disproportionately large effect when real reports are absent; absolute gating should substantially reduce that effect. I am agnostic whether the task reward will improve or worsen."

## What this cannot show

- How sure abstain is follows from its formula. That it is less sure when nobody is right is partly built in.
- The learned rule gets each process's record of right and wrong, kept by a hand-made formula. It learns how to use the record, not how to keep one.
- Only visited places are checked.
- Nothing here measures presence, experience, or any drug or illness.

---

# Results

Added after the run. Everything above is as committed in `dff1bde`. All 1,520 records are in [`data/hc20-gatekeeper.json`](data/hc20-gatekeeper.json). 40 seeds, worth per 100 moments.

| Keeper | Alone | Truthful | Phantoms | Matched | Choir | Neutral |
| --- | --- | --- | --- | --- | --- | --- |
| Open | 1.89 | 2.50 | 0.90 | 0.84 | 1.15 | |
| Relative (first trial) | 2.37 | 2.52 | 2.46 | 2.04 | 2.50 | 2.13 |
| Told how sure | 2.32 | 2.48 | 2.41 | 2.07 | 2.48 | 2.15 |
| Abstain | 2.60 | 2.77 | 2.25 | 2.06 | 2.22 | 2.09 |
| Sham | 1.85 | 2.47 | 0.99 | 0.81 | 1.04 | |
| Learned | 2.51 | 2.54 | 2.34 | 2.20 | 2.44 | |
| Coin | 2.30 | 2.79 | 0.87 | 0.82 | 1.20 | |

| Question | Result |
| --- | --- |
| Main 1, abstain minus relative, alone | +0.230 (0.156 to 0.305) |
| Main 2, phantom advantage with relative, minus with abstain | +0.445 (0.313 to 0.577) |
| Main 3, learned minus coin, phantoms | +1.478 (1.339 to 1.618) |
| Main 4, learned minus abstain, three kinds of made-up company | +0.152 (0.052 to 0.251) |

| Prediction | Outcome |
| --- | --- |
| G1 abstain helps alone, by at least 0.2 | Held on average; the interval starts at 0.156 |
| G2 phantom advantage again, and main 2 | Held: +0.099 (0.036 to 0.163) with relative, -0.346 (-0.457 to -0.234) with abstain |
| G3 learned beats coin by at least 1 | Held |
| G4 learned as good as the hand-made rule | Held on average over the three kinds, not shown for each: phantoms +0.094 (-0.062 to 0.251), matched +0.139 (-0.014 to 0.291), choir +0.222 (0.094 to 0.350) |
| G5 neutral company helps too | **Wrong.** It harms: -0.238 (-0.345 to -0.130) |
| G6 the choir does not fool the learned rule | Held: +0.093 (-0.057 to 0.243) compared with phantoms |
| G7 sham stays below 1.3 with phantoms | Held: 1.00 |
| ChatGPT: abstaining reduces the effect of low-trust noise | The keeper was much less sure when nobody was right (0.30 instead of 1), which partly follows from its formula. The reward, on which ChatGPT made no prediction, fell by 0.214 (0.108 to 0.321) with phantoms |

## What this says

- **Saying "I don't know" helps in honest company:** alone (+0.23) and with truthful processes (+0.25, 0.19 to 0.31). Being *told* how sure the filter is did not help: -0.04 (-0.15 to 0.06). The report itself, its direction and its presence, had to get weaker.
- **It harms among phantoms and a choir** (-0.21 and -0.29), and makes no clear difference with matched company.
- **The phantom advantage is real but small,** about half of the first trial's.
- **Phantoms without a direction did not keep the advantage.** They did harm, so my prediction was wrong. Phantoms scored 0.337 (0.240 to 0.435) higher than they did. What exactly makes the difference is open (see below).
- **A possible reason, not tested:** a steady made-up destination may be better than none while searching. This would fit that phantoms and the choir always report and help a little, that matched company, which cannot report before a truthful process would have seen something, does not, and that abstaining removes the advantage. A direct test would count new places visited while nothing is known.
- **A creature can learn how to use its own filter.** Taught only by what its body finds, the learned rule repaired most of the damage in all three kinds of made-up company. Agreement among twenty wrong processes did not fool it.
- **No keeper is best everywhere.** Compared with relative, the learned rule is better alone and with matched company, and not clearly different otherwise. With truthful company it is worse than abstain, by 0.232 (0.180 to 0.284).

## Limits

- One small world, one threshold for "sure", one way to abstain.
- The learned rule reads a record kept by a hand-made formula. It is a learned *use* of trust, not trust from nothing.
- The creature learned with its keeper and company, and was tested with the same ones.
- "Searching" was not measured. Nothing here measures presence or experience.

## Added after review

ChatGPT's review of PR #20 led to these corrections. Plan and data were not changed.

1. **The neutral company lost more than its direction.** Its weight counted, but the input that says "there is a report" was left out together with the four directions. So the comparison does not show that the made-up *directions* are what helps. Having a report at all, or what the creature learned from it, may matter too. An earlier version of this page claimed more.
2. **The learned rule was frozen during the test,** while the record of right and wrong went on. The rooms were new, but not the way in which processes were reliable or not.

**For a future trial:** keep presence, weights, history and chance equal, and take away only the direction. Compare a steady made-up direction with one that changes at random. Turn reliability around, and measure the recovery.
