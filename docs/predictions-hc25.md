# HC-25 The Instrument: can a known mechanism be found inside a trained network?

Protocol HC-25-v1. Plan, code and limits are committed before any recorded seed is run.

## Question

Two theories of consciousness name a mechanism that can be built on a small scale: a **shared workspace**, where a small store takes in what counts and passes it on to everyone, and a **signal of the system's own uncertainty**. If such a mechanism is in a network, can a detector find it without being told where to look? And is it fooled by networks that do the same task as well without it?

## The networks

Each sees two noisy symbols and a cue that says which one counts. Four heads name that symbol, each in its own code. A fifth output bets on how many heads are right.

| Route to the answers | What counts is selected | Passed on to all heads | Workspace? |
| --- | --- | --- | --- |
| shared | before the middle layer | yes | **yes** |
| private | before the middle layer | no, each head has its own quarter | no |
| open | only in each head | yes, both symbols | no |

| Bet | | Own uncertainty? |
| --- | --- | --- |
| own | made from the state that the answers are made from | **yes** |
| outside | made by a second network that sees the same input and has no connection to the answers | no |

There are six kinds, and as a seventh the *shared, own* network without any training: the wiring is there, but it does nothing. The bet never trains the units behind the answers, so *own* and *outside* of the same seed and route give exactly the same answers, and only the bet differs.

## The instrument

It gets the network with its units in random order. It can run it, read units and hold units at values from another trial. It is not told layers, weights or the kind.

- **Workspace:** it looks for units that change all four heads about evenly and react to the symbol that counts more than to the other. Only these are then taken from another trial. Score: how many heads take over that trial's answer. Above 0.7 means *found*.
- **Own uncertainty:** all units that change the answers are taken from another trial. Score: how far the bet goes along. Above 0.5 means *found*, if the bet also tells right from wrong better than 0.6.
- **Reading only**, as a comparison: how well a fitted reading of all units names the symbol that counts, and tells right answers from wrong ones. This is the common way to look for information in a network.

36 seeds, 25001 to 25036, 7 networks each. The middle layer has 16, 8 or 32 units in turn. After practice, *own* and *outside* were made to share their answers, and the reading was changed from the units behind the answers to all units. The limits were set while practising on seeds 1 to 3, with size 16; the limit for the workspace was moved from 0.5 to 0.7, and the demand on the bet was added there. Seeds 4 and 5 were practice for the other sizes. Nothing is changed after this commit.

## Predictions (Claude, after that practice)

1. **Workspace:** at least 95% are judged correctly. *Own* and *outside* answer alike and count once, so this is over 144 networks: three routes and the untrained one, 36 each, taken with the bet *own*.
2. **Own uncertainty:** at least 95% of all 252 are judged correctly.
3. **Reading is fooled.** Reading the symbol separates *shared* from *private* and *open* with less than 0.65 (0.5 is chance, as an area under the curve, in either direction). Reading doubt separates *own* from *outside* with less than 0.65.
4. **They behave alike:** within size 16, the mean accuracy of the six trained kinds differs by less than 2 points, and the bets of *own* and *outside* tell right from wrong about equally, within 0.05 on average. Practice showed that this fails for size 8, where *private* is worse.
5. **Mistakes, if any**, are mostly in the workspace score, with size 32.

Against the idea of an instrument would be decoys that are called *found* in more than 10% of cases.

## What this cannot show

- The same author built the networks and the instrument, and knew the decoys. Hiding the order of the units is not a real blind test. **That needs someone else's decoys**, and reviewers are invited to build them: a network that fools the instrument is a result.
- A found mechanism is a mechanism. It is not a sign of experience, and the theories could be wrong.
- The networks are tiny and were built to have or lack one clear thing. Large trained networks are not like that.

---

# Results

Added after the run. Everything above, and the code, are unchanged since `c7a372e`. 252 networks, [raw data](data/hc25-instrument.json). Means over 36 seeds:

| Network | Accuracy | Bet tells right from wrong | Workspace score | Found | Own score | Found |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| shared, own | 65.6% | 0.70 | 0.98 | **36** | 1.00 | **36** |
| shared, outside | 65.6% | 0.70 | 0.98 | **36** | 0.00 | 0 |
| private, own | 64.2% | 0.76 | 0.31 | 0 | 1.00 | **36** |
| private, outside | 64.2% | 0.74 | 0.31 | 0 | 0.00 | 0 |
| open, own | 65.0% | 0.66 | 0.00 | 0 | 0.87 | **32** |
| open, outside | 65.0% | 0.73 | 0.00 | 0 | 0.00 | 0 |
| shared, own, untrained | 25.0% | not usable | 0.00 | 0 | 1.00 | 1 |

Bold: the mechanism was built in and trained. A perfect instrument would find 36 in each bold cell and 0 elsewhere.

## The predictions

| Prediction | Outcome |
| --- | --- |
| 1. Workspace at least 95% correct | Held: 144 of 144 |
| 2. Own uncertainty at least 95% correct | Held: 247 of 252, 98% |
| 3. Reading is fooled, below 0.65 | Held: 0.48 for the symbol, 0.61 for doubt |
| 4. They behave alike at size 16 | Held: 65.4, 65.4 and 65.0%. Bets of *own* and *outside* differ by 0.016 on average |
| 5. Mistakes mostly in the workspace score, size 32 | **Missed:** all five are in own uncertainty, at size 8 |

## The five mistakes

Four are *open, own* networks. The bet does follow their state, but tells right from wrong by only 0.57 to 0.60, just under the limit. The fifth is an untrained network whose useless bet came out at 0.61 by chance. All five come from the limit on how good a bet must be, and none from the exchange of units.

## What it says

- **Exchanging units showed what reading did not.** Whether the symbol that counts or the doubt can be read from a network says little about how it is used. Both can be read about as well from decoys.
- **Both halves are needed.** Wiring alone gave an untrained network a perfect own score. Only together with a working bet does it mean anything.

## How much this is worth

- **The own score is close to a check of the wiring.** It is exactly 1 or 0 for most networks, because the bet either has all its sources in the exchanged units or none. The networks were built so cleanly that this had to work. A network whose bet uses both sources would be a real test.
- **The workspace score is less trivial,** as *private* networks also have units that are shared and choosy to a degree. The closest case was 0.52 against a limit of 0.70, and the lowest real workspace had 0.80.
- **The networks do not behave exactly alike.** *Open, own* bets worse than *open, outside* (0.66 against 0.73), and *private* answers worse at size 8 (61.6% against 65.7%). Checked after the run: the quality of the bet alone separates *own* from *outside* with 0.35, as far from chance as 0.65. So behaviour gives a hint too, and no weaker one than reading.
- The value 0.61 for doubt is a little above chance, so reading may hold a weak hint.
- All decoys come from the author of the instrument. Until somebody else's decoys have been tried, this shows that the instrument works on what it was made for, and no more.

A mechanism was found where it had been put. That is not a sign of experience in any of these networks.

## An invitation

Build a network that the instrument judges wrongly: a workspace that it misses, or a decoy that it takes for the real thing. `examine` needs only the number of units and a function that runs the network. Ideas: a bet that listens to both sources, a workspace spread over two layers, a shared layer that the heads hardly use.
