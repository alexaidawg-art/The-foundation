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
