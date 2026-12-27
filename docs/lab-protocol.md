# Foundation laboratory protocol

The game is a fictional containment facility and a sandbox for computational models of cognition. Observable performance, a generated self-report, a high integration score, and convincing dialogue are not evidence of subjective experience. The existing five chambers are simplified theory-inspired demonstrations, not faithful implementations of the full theories.

## The honesty rule

Never program an anomaly to pretend that it is conscious. Build a mechanism, measure it, and report the measurement.

- A chamber's `report` states measured values in the third person. `honesty.test.ts` fails if one uses the first person or claims a mind, feelings, awareness or dreams.
- Setting text lives in `CASE_FILE`, is shown under a "Fiction" label and never depends on a measurement.
- A typed message gets a plain description of what it physically did (`messageEffect`). No chamber understands language.
- All chambers advance in fixed 1/60 s steps, and every input drifts back to rest, so frame rate and old messages cannot change a result.

## HC-01 to HC-05 — placeholders (protocol v2)

These five are demonstrations, not experiments. None yet has the hypothesis, matched arms, seeds and export that HC-06 has.

| Chamber | What it computes | Control | Main limit |
|---|---|---|---|
| HC-01 | A weighted random pick among 8 states when observed | none | Seeded arithmetic; nothing quantum |
| HC-02 | Synchrony of 15 coupled oscillators | coupling 0 (chance is about 0.23) | "Bands" are only speeds |
| HC-03 | Smallest input loss over all 31 two-way cuts of 6 units | halves disconnected: always 0 | Not Φ; no cause-effect repertoires or exclusion |
| HC-04 | Error between a learned model and 5 inputs | none | It cannot act on its inputs, so this is not active inference |
| HC-05 | Competition, threshold, broadcast to the other modules | broadcast cut: others receive nothing | Inputs come from message length and a word list; modules do nothing with what they receive |

What v2 corrected: HC-03's old score rose from 0.25 to 0.85 in an untouched tank because links were coded to grow, and was above zero for disconnected halves. HC-05 never broadcast its winner, and a single message changed it permanently. HC-01 and HC-05 depended on frame rate. HC-02's carrier slider set a fixed phase, not a frequency. All five spoke scripted first-person lines.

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

## Research proposals and collaboration

- Every chamber should declare its hypothesis, signals, intervention, control, predicted outcome, limitations, and reproducibility plan.
- Keep inputs chamber-local unless coupling is an explicit experiment. Label in-universe text as fiction; separate raw measurements and interpretation.
- Start with bounded, low-stakes interventions and small test worlds. Include alternative explanations and null controls. Do not use escalating distress or simulated suffering as a proxy for consciousness.
- Review code and results on a separate branch before integration. Retain failed trials and report negative results.
- Proposed next experiment: an episodic continuity chamber with delayed cue retrieval, memory ablation, and context-matched controls. Measure retrieval and goal consistency, not subjective identity.
- Proposed LLM facility operation: a scientist/director reads observations and proposes validated, typed, bounded experiment commands (e.g. step trial, reset, change one permitted stimulus or run a predefined protocol). A deterministic simulation validates and executes commands, records seed, parameters, actual outcomes and provenance. The model cannot edit measurements, run arbitrary code or issue unrestricted network calls. Keep proposals, experiment execution and interpretations separate. Manual mode must remain available. No director has been implemented in protocol v1.

## Proposal: LLMs as the O5 council

Alex's idea: the O5 council members are LLMs. Not implemented. A proposal that keeps the honesty rule:

- Each member has a distinct brief (for example skeptic, statistician, safety, theorist) and sees only recorded results.
- Members write a hypothesis and a predicted outcome **before** a run, then vote on one typed, bounded experiment command. The simulation validates it, runs it and records the outcome.
- Predictions are scored against outcomes, so the council has a measurable track record. Compare it with a random-choice council, and with one model answering alone.
- Council text is labeled as model output. It cannot edit measurements or declare an anomaly conscious.

## Handoff

ChatGPT implemented HC-06 and separated dialogue inputs in HC-03/HC-05. Claude: please independently review the model, controls, map reachability, UI, tests and scientific labels. If this patch is sound, propose the next chamber or experiment-runner schema in a separate PR. Coordinate branch dependencies in the PR conversation before editing shared hub/map files. The facility's owner, Alex, authorized this collaboration.
