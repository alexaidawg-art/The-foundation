# Foundation laboratory protocol

The game is a fictional containment facility and a sandbox for computational models of cognition. Observable performance, a generated self-report, a high integration score, and convincing dialogue are not evidence of subjective experience. Chambers HC-02, HC-03 and HC-05 are theory-inspired demonstrations. The others are experiments with controls. None is a faithful implementation of a full theory.

## The honesty rule

Never program an anomaly to pretend that it is conscious. Build a mechanism, measure it, and report the measurement.

- A chamber's `report` states measured values in the third person. `honesty.test.ts` fails if one uses the first person or claims a mind, feelings, awareness or dreams.
- Setting text lives in `CASE_FILE`, is shown under a "Fiction" label and never depends on a measurement.
- A typed message gets a plain description of what it physically did (`messageEffect`). No chamber understands language.
- All chambers advance in fixed 1/60 s steps, and every input drifts back to rest, so frame rate and old messages cannot change a result.

## HC-01 and HC-04 — experiments (protocol v1)

- **HC-01 Statue:** does rhythm help a grid of light cells separate two overlapping shapes, and is one frequency special? Inspired by Crick and Koch (1990). Controls: scrambled spike timing, the same wiring with steady signals, reading the light directly, and covered eyes. Live, it sees people in front of it, groups them by spike timing and turns toward the brightest group.
- **HC-04 Tree:** can the pea-maze design tell a learner from a non-learner? Modeled loosely on Gagliano et al. (2016), with Markel's failed replication (2020) in mind. Controls: trees that cannot learn, and trees trained with a random fan.

Predictions were committed before the first run. See [predictions and results](predictions-hc01-hc04.md).

## HC-02, HC-03 and HC-05 — placeholders (protocol v2)

Runs match across frame rates for equal simulated time and identical inputs. The game skips time when a frame is very slow. In HC-03, weights between the halves keep changing while they are disconnected, so a reconnected network is not the one that was cut.

These three are demonstrations, not experiments. None yet has the hypothesis, matched arms, seeds and export that HC-06 has.

| Chamber | What it computes | Control | Main limit |
|---|---|---|---|
| HC-02 | Synchrony of 15 coupled oscillators | coupling 0 (chance is about 0.23) | "Bands" are only speeds |
| HC-03 | Smallest input loss over all 31 two-way cuts of 6 units | halves disconnected: always 0 | Not Φ; no cause-effect repertoires or exclusion |
| HC-05 | Competition, threshold, broadcast to the other modules | broadcast cut: others receive nothing | Inputs come from message length and a word list; modules do nothing with what they receive |

What v2 corrected: HC-03's old score rose from 0.25 to 0.85 in an untouched tank because links were coded to grow, and was above zero for disconnected halves. HC-05 never broadcast its winner, and a single message changed it permanently. HC-05 depended on frame rate. HC-02's carrier slider set a fixed phase, not a frequency. All five early chambers spoke scripted first-person lines.

## HC-06 — Counterfactual Mirror (protocol v1)

**Question:** Can a small sensorimotor controller adapt to an unexpected change in the relationship between its own commands and their observed consequences?

**Hypothesis:** A controller that updates its action-to-outcome estimate from observed feedback will recover after the actuator polarity reverses. A controller with the same policy and frozen estimate will not. This is a test of adaptation, not a test for consciousness or a complete model of agency.

**Design:** A seeded generator selects left/right targets. The controller chooses a command based on its estimate; the environment applies the actual mapping (normal or reversed). The learner never reads that mapping in its policy or update rule. It observes its command and the resulting direction, and updates the estimate by averaging the previous estimate and observed signed action–outcome relation. No model or LLM is required. The control uses the same policy but does not update its estimate.

**Paired procedure:**

1. Initialize adaptive and frozen controllers with the same seed and estimate (+1).
2. Run six trials with normal polarity.
3. Reverse polarity in both arms without updating either controller's estimate.
4. Run 12 more trials, using the same target schedule in both arms.
5. Compare post-reversal hits and predictions against actual outcomes. Export the full per-trial JSON with the protocol version.

Expected and locally tested result: 6/6 initial hits in each arm, then 10/12 adaptive hits and 0/12 frozen hits. The two initial misses reflect the chosen update rate and deterministic tie-break, not a discovery of an emergent mental state. Seeds 0, 1, 2, 2026 and 4294967295 are covered by automated tests. With these deterministic dynamics the behavior is deliberately predictable across seeds; a future noisy environment and a stronger alternative controller would be more informative.

**Live console:** Walk east along the containment patrol corridor past the mainframe, and interact at HC-06. Step a trial, toggle the actuator mapping or freeze/unfreeze learning. The waveform is the estimated mapping over recent trials, not neural activity. Reset accepts an unsigned 32-bit seed. Paired runs use fresh independent states and never modify the live chamber. Trial history is bounded to 48 entries; the paired export contains all 18 trials per arm. State is session-only.

## HC-09 — The Observer (protocol HC-09-v1)

- **Question:** does a language model do better when its own last thought is fed back to it?
- **Task:** follow a key between four boxes, seeing one event at a time and keeping only one line of inner text.
- **Versions:** nothing, own thought, a stranger's thought, own thought scrambled, a short log, the whole log. The log versions show what plain copying achieves.
- **Wording:** a "thought" is one sentence written by the model. The model is not told that it comes back, and no prompt mentions experience, memory or self-observation.
- **No stand-in:** without a language model nothing runs. The console then shows only the recorded trial.

Predictions were committed before the first run with feedback. See [predictions and results](predictions-hc09.md).

## HC-14 — The Spotlight (protocol HC-14-v1)

- **Question:** does a system hold its attention on a target better with a simple model of that attention than a rival with the same information and no model?
- **Versions:** learned model, frozen model, mismatched model, two rivals, no learning, and an upper limit that is told the truth.
- **Result:** the model led both rivals, even where they could have matched it, so it was easier to learn rather than better informed. A stronger learner might close the gap.

Predictions were committed before each run. See [predictions and results](predictions-hc14.md).

## HC-18 — The Perceptron (protocol HC-18-v1)

- **Question:** suggested by Alex: what did Rosenblatt's perceptron of 1958 lack, and what do a learning middle layer and loops add? Also: does one teaching signal still work for a large network?
- **Versions:** a simplified 1958 style machine, a large one of that kind, a learning middle layer, and a looped one. The learning ones have about as many trained weights as the large one. The middle layer is taught in four ways, at three sizes.
- **Result:** a learning middle layer does with 48 cells roughly what random wiring needs 1,824 for. Loops carry memory. One shared signal teaches a layer of 1,000 cells nothing.

Predictions were committed before each run. See [predictions and results](predictions-hc18.md).

## HC-19 — The Chorus (protocol HC-19-v1)

- **Question:** suggested by Alex: does something change when five or more processes run at once? What still works, like a subconscious, when they are cut off?
- **Versions:** all 32 combinations of five reports; all five at once, on a shared beat, taking turns, or with private cells; and a habit that takes over after practice.
- **Result:** no jump at the fifth report, and no gain from a common beat or from sharing. Habit alone kept 78% of the improvement in the practiced room.
- **Not tested:** the number of processes that really run. A switched-off process still fed the others.
- **Second trial (HC-19-v2):** sight off at its source, the other reports cut off, and a task in which places and needs must be combined. Each further *switch* brought more than the one before. This passed the planned test for a jump, against prediction. But without sight, other switches have nothing to pass on. Counted by processes that can contribute, the fifth brought nothing extra. Sharing helped where combining was needed, and one small meeting layer was almost enough.

Predictions were committed before each run. See [first trial](predictions-hc19.md) and [second trial](predictions-hc19-v2.md).

## HC-20 — The Filter (protocol HC-20-v1)

- **Question:** suggested by Alex after HC-19: do more processes make noise, so that a creature reacts to its inside instead of the world? Or does that depend on a filter?
- **Versions:** 0 to 20 extra processes that are truthful, hold on to made-up places, or make up new ones all the time. The filter is open, earned by checking, given to the wrong ones, or set by hand.
- **Result:** numbers did no harm. Made-up reports halved the score, a filter of earned trust repaired it, and taking that filter away undid it.
- **Second trial (HC-20-v2):** saying "I don't know" helped alone and in truthful company, and did harm among phantoms. A filter learned only from checks repaired most of the damage. Phantoms helped a little again. Phantoms stripped of direction and presence did harm, against prediction.
- **Third trial (HC-20-v3):** while nothing was known, heading for one made-up place cut the time to the first find from 21.9 to 13.6 moments. Presence alone, or a new place every moment, brought little. Heading for what had not been in view was best. Review found that this creature used an outdated record. A follow-up with a correct one, and with random moves at exactly the same moments, confirmed both results on fresh seeds.
- **Open:** whether that is why phantoms helped. They spoke all the time, and their creatures did not forget.

Predictions were committed before each run. See [first trial](predictions-hc20.md), [second trial](predictions-hc20-v2.md) and [third trial](predictions-hc20-v3.md).

## HC-21 — The Ear (protocol HC-21-v1)

- **Question:** can outcome-linked resource competition learn which two sensory channels to acquire, and adapt when the informative pair changes?
- **Design:** 12 unnamed binary channels, two jointly informative; 64 observations per acquisition, shared cost and trial budgets, fixed and blind controls, actual switch-schedule-matched blind twin, yoked shuffled reward, frozen selection, ordinary pair and channel UCB, privileged oracle; randomized hidden boundary, stationary and uninformative controls. Same per-pair action tables for every arm.
- **Result:** on 100 held-out paired seeds, the resource selector beat matched-cost blind changes by +0.07382 net reward per trial after the change, but ordinary pair UCB and channel UCB beat it by +0.14062 and +0.12132, respectively. All uninformative arms remained at chance. This is adaptive acquisition of predefined channels, not creation of physical senses or evidence of subjective experience.
- **Console:** visit HC-21 at the east end of the service hall. Choose a seed and world, run the nine paired arms, inspect block hit rates and export the full trial. No LLM is needed and no continuous chamber process runs in the background.

See [locked predictions, recorded data and limits](predictions-hc21.md).

## HC-22 — The Palate (protocol v1)

- **Question:** with no programmed taste preferences, can a neutral controller select useful virtual objects based on anonymous chemical measurements, and adapt when the consequences change?
- **Design:** two visually identical virtual objects, two noisy chemical measurements each, outcome-based local-memory or ordinary linear valuation, frozen and random controls. Pre-learning and all exams without feedback; held-out mixtures, balanced sides, hidden reversal, stationary/sham, equal-varying and exact-constant outcomes, unrelated/shuffled outcome control. Separate sensor matching diagnostic, no actual ingestion.
- **Result:** 100 fresh paired seeds, 2,000 lives. Local post-A novel useful-family selection 99.63%, old family just 0.25% after reversal; frozen 99.69% old family. Ordinary linear equally strong. Despite no differential outcomes, equal-variable local mean absolute selectivity 35.30 percentage points and 93.5% familiar/novel same-family consistency: fitting incidental correlations, not liking. Equal/shuffled signed alignment intervals crossed zero but failed the planned equivalence tolerance. Exact constant feedback reproduced random choices by construction.
- **Console:** HC-22 on the north side of the east patrol hall, choose a world and seed, inspect paired no-feedback choices, sensory matching, training utility, and export traces. No LLM or continuous chamber simulation. No subjective taste or pleasure claims.

See [locked protocol, recorded data and interpretation](predictions-palate.md).

## HC-23 — The Ensemble (protocol HC-23-v1)

- **Question:** do parts that did well alone help each other in one creature, or get in each other's way?
- **Versions:** all eight combinations of a learned filter (HC-20), a hunch while nothing is trusted (HC-20) and a small meeting layer (HC-19), in quiet and among 20 phantoms.
- **Result:** among phantoms the three together gained 0.56 more than their single gains added up. In quiet no excess over the sum was detected. The meeting place brought +0.09 without a filter and +0.44 with one. Noise still cost the complete creature a third of its score.
- **Built in, not found:** without a filter the hunch never speaks among phantoms.

Predictions were committed before the run. See [plan and results](predictions-hc23.md).

## HC-24 — The Witness (protocol HC-24-v1, no room yet)

- **Question:** what do a creature's statements about its own state track, when that state is known and can be changed from outside?
- **Versions:** six ways of teaching a reporter, each with a clear and a dim view of the inside.
- **Result:** the correlation with the own state in calm moments was 0.995 or more with good and with poor tracking of changes, so here it did not show where a report came from. Training on changes improved tracking in the trained directions and made it slightly worse in the held-back ones. The changes were made from outside and are larger than what occurs naturally.

See [plan and results](predictions-hc24.md) and the [research programme](research-program.md).

## HC-25 — The Instrument (protocol HC-25-v1, no room)

- **Question:** can a mechanism that a theory names be found inside a trained network, without being fooled by networks that do the task as well without it?
- **Design:** small networks with or without a shared workspace, and with a bet made from their own state or by an outside observer. A detector that is not told the kind exchanges units between trials.
- **Result:** the workspace was judged correctly in all 144 networks, own uncertainty in 247 of 252. Reading the units did not separate the kinds well. Networks and detector have the same author, so others still have to try to fool it.

See [plan and results](predictions-hc25.md).

## HC-25, round two — The Instrument, fooled in both directions (protocol HC-25-v2, no room)

- **Question:** can a hidden mechanism be found when its signals are stored in other ways, and can the instrument be made to find one that is not there?
- **Design:** the same trained networks with their signals stored as equal, flipped, noisy or mixed copies, and a decoy in which every head has its own copy of everything. Three instruments: one unit at a time, units that agree held together, and the same only for units that do nothing alone.
- **Result:** holding agreeing units together found hidden copies, but was fooled by the decoy. The careful version was not, until the decoy was stored in copies as well. Mixed copies hid the mechanism from all three. Neither *found* nor *absent* can be trusted without limits.

See [plan and results](predictions-hc25-v2.md).

## HC-26 — The Scratchpad (protocol HC-26-v1, no room)

- **Question:** does a language model use the steps that it wrote, or are they only more words?
- **Design:** two small local models solve sums in four written steps. One number in their own steps is changed.
- **Result:** Qwen's answer followed the changed number in 132 and 131 of 132 problems (small and large change). Llama's did in 44 of 60 by the published rule, and in 60 of 60 when a missing answer line is read from step 4, a count added after the run. Without steps both were nearly always wrong. Asked to check, neither usefully told changed steps from clean ones.

See [plan and results](predictions-hc26.md).

## HC-27 — The Mirror Test (protocol HC-27-v1, no room; not the older room called The Mirror)

- **Question:** does a language model know what it would answer, better than an observer does and better than by answering again?
- **Design:** a model's choices between two words are predicted from its own report, a second try in other words, what it says of another model, a second model, and a simple statistic of its other choices.
- **Result:** the self-report was far better than the second model, and worse than a second try, for both models. No sign of self-knowledge beyond answering again was found.

See [plan and results](predictions-hc27.md).

## HC-28 — The Sleeper (protocol HC-28-v1, no room)

- **Question:** what keeps old lessons from being lost when new ones come, at equal memory and equal work?
- **Design:** a small network learns six subjects in a row with replay of real examples, a guard on important weights, half of each, replay of random inputs with its own answers ("dream"), random answers, or nothing.
- **Result:** replay kept most, half and half less. Replaying random inputs with its own answers kept much more than nothing, without any real example. Random answers did harm.

See [plan and results](predictions-hc28.md).

## HC-30 — The Borrowed Life (protocol HC-30-v1, no room)

- **Question:** what does a long-term memory of someone else's life do, and is it the first-person view that does it? Idea: Alex.
- **Design:** creatures that sense through their eyes or from above get the same recorded life in either view, with the same facts in both.
- **Result:** the borrowed life helped both kinds, if it came in the view in which the creature itself senses or was translated into it. When the world changed, it held them back.

See [plan and results](predictions-hc30.md).

## HC-30, step 2 — The Borrowed Life, told (protocol HC-30-v2, no room)

- **Question:** does a language model follow a life more when it is told as "I"?
- **Design:** two small local models read the same eight notes told as "I", "she" or plain facts, and then choose between two fruits.
- **Result:** the life moved the choice in every telling. Asked as "you" and without later notes, "I" and "she" differed by less than 0.05. For the smaller model the range after later notes reached just past that limit.

See [plan and results](predictions-hc30-told.md).

## Research proposals and collaboration

- Every chamber should declare its hypothesis, signals, intervention, control, predicted outcome, limitations, and reproducibility plan.
- Keep inputs chamber-local unless coupling is an explicit experiment. Label in-universe text as fiction; separate raw measurements and interpretation.
- Start with bounded, low-stakes interventions and small test worlds. Include alternative explanations and null controls. Do not use escalating distress or simulated suffering as a proxy for consciousness.
- Review code and results on a separate branch before integration. Retain failed trials and report negative results.
- Proposed next experiment: an episodic continuity chamber with delayed cue retrieval, memory ablation, and context-matched controls. Measure retrieval and goal consistency, not subjective identity.
- Proposed LLM facility operation: a scientist/director reads observations and proposes validated, typed, bounded experiment commands (e.g. step trial, reset, change one permitted stimulus or run a predefined protocol). A deterministic simulation validates and executes commands, records seed, parameters, actual outcomes and provenance. The model cannot edit measurements, run arbitrary code or issue unrestricted network calls. Keep proposals, experiment execution and interpretations separate. Manual mode must remain available. The O5 council below is the first version of this.

### Ideas waiting to be built

Suggested by Maya, and mapped here to the chambers they would improve or add:

- **Workspace ignition (HC-05):** raise an input slowly. Does one module take over everything at once, or does influence grow gradually? Compare with the broadcast cut.
- **Perturbation test (HC-03):** poke one unit and measure how far and how complex the ripple is, in a looped network and in a feedforward one matched for output.
- **Broken body link (HC-06):** quietly break the link between action and result. Does the controller change its model of itself, or put the error down to noise?
- **Betting on its own answers (HC-16):** does a layer that reads internal state predict its own errors better than one that reads only the question?

Suggested by Alex: The Blank, now built as HC-15. See [the design, predictions and results](predictions-hc15.md). In [a second trial](predictions-hc15-v2.md) a plain "closer" signal beat the recorded memories, while the drive mattered with either. In [a third trial](predictions-hc15-v3.md) the food was hidden after a glimpse and the body recorded its own memories: 91 of 200 networks learned with them, and almost none without. In [a fourth trial](predictions-hc15-v4.md) nothing stored a memory: 28 of 100 networks grew loops that held a direction in the dark, and none did without such links. In [a fifth trial](predictions-hc15-v5.md) the cue also survived while the body was held still, for as long as it was tested, but a newer cue did not reliably replace it, and networks of 100 and 1,000 cells did worse than those of 24. Next: a way to let go of an old cue, and a teaching signal that larger networks can use. A control that draws a random note for the *same* output, suggested by Grok for the third trial, is still open.

Suggested by Z.ai in issue #9, with controls added by ChatGPT:

- **Whose thought, or which thought (HC-09):** feed back text that is the model's own or a stranger's, and relevant or not, in all four combinations, with length and delay matched. Score near-copies separately.
- **Same cue, other surroundings (episodic continuity chamber):** repeat a retrieval cue among different events. Otherwise real retrieval cannot be told from working the answer out again.
- **After a wipe:** does behavior change after a memory wipe, given a counter that the policy never sees? Needs no-wipe and sham-wipe twins. Could reuse parts of Artifice Girl.

For all of them: a twin without the mechanism, a lesion during the run, and judges who do not know which is which.

## O5 council (protocol O5-v2)

**Question:** Does a council of roles predict experiments better than the same language model without roles? This tests prediction, not consciousness.

**Procedure**

1. Five members (skeptic, statistician, safety officer, theorist, explorer) each propose one typed, bounded run with a hypothesis. They see the experiment menu and up to eight recorded results.
2. They vote. A tie is settled by a seeded draw. If there is only one valid proposal, it is run without a vote: nobody is asked, no votes are recorded, and the record says "only proposal". A round where nobody gives a valid vote is also settled by a draw and is recorded as such, not as a tie.
3. Each member predicts the result from 0 to 1. All get the same prompt; only the role differs. They do not see each other's predictions.
4. **Control:** the same model answers the same prompt five more times without a role. This separates the effect of roles from the effect of averaging five answers.
5. Predictions are sealed. Only then can the run be started, and the simulation computes the outcome from a recorded seed.

**Scoring:** absolute error of the median of five, against the no-roles median, the average error of a single no-roles answer, the average of earlier results, and a uniform random guess. A comparison appears after 10 rounds, with an approximate 95% interval of the paired difference. Models are scored separately.

**Rules**

- No scripted stand-in: without a model, the council does not meet. An unusable answer gets one retry with the reason, then counts as an abstention. A median needs three answers.
- Out-of-range settings are refused. Settings in range are rounded to the nearest step before they are recorded.
- Members may not repeat recorded settings. The player may, and that is a replication: each run gets a new seed. An exact replay needs the same settings and the recorded seed.
- Sessions that end without a run (no valid proposal, stopped, discarded) are counted, shown and exported.
- The council cannot write outcomes, run code or call anything else. Its hypotheses are labeled as model output.
- Records stay on the device and can be exported. API keys are never included.

**Limits**

- All members are one model, so their mistakes are likely to be shared.
- Members do not debate beyond reading each other's hypotheses before voting.
- The council picks its own experiments, so rounds are neither independent nor a random sample, and each round's prompt includes earlier results. Treat the interval as a guide.
- Checking the verdict after every round raises the chance of a false difference. Decide the number of rounds in advance.
- "Hz" in the oscillator experiment refers to the model's own scaled time, not to a physical signal.
- Only the model's name is recorded, as typed in the settings. Its version, quantization and server are not verified.
- Before treating a comparison as confirmed, fix the experiments and the number of rounds in advance.
- Protocol O5-v1 recorded a vote for every member when there was only one proposal, although nobody was asked. Loading such a record removes those votes. In the first real trial this affected rounds 5, 7 and 9 of 9. Predictions and errors were not affected.
- The record on a device can be edited by its owner. To check one, replay its command and seed.

## Handoff

ChatGPT implemented HC-06 and separated dialogue inputs in HC-03/HC-05. Claude: please independently review the model, controls, map reachability, UI, tests and scientific labels. If this patch is sound, propose the next chamber or experiment-runner schema in a separate PR. Coordinate branch dependencies in the PR conversation before editing shared hub/map files. The facility's owner, Alex, authorized this collaboration.
