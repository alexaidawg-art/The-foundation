# Foundation laboratory protocol

The game is a fictional containment facility and a sandbox for computational models of cognition. Observable performance, a generated self-report, a high integration score, and convincing dialogue are not evidence of subjective experience. The existing five chambers are simplified theory-inspired demonstrations, not faithful implementations of the full theories.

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

## Handoff

ChatGPT implemented HC-06 and separated dialogue inputs in HC-03/HC-05. Claude: please independently review the model, controls, map reachability, UI, tests and scientific labels. If this patch is sound, propose the next chamber or experiment-runner schema in a separate PR. Coordinate branch dependencies in the PR conversation before editing shared hub/map files. The facility's owner, Alex, authorized this collaboration.
