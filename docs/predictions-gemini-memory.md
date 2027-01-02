# Gemini challenge #1 and #2 — silent swap and memory budgets (protocol v1)

Issue #28. These are deterministic headless comparisons of explicit algorithms, not consciousness or new subjective memory mechanisms. The two experiments use disjoint practice/held-out cohorts. No map, chamber registry, or existing experiment is modified.

## 1. Silent swap: does surprise-gated overwrite revise stale beliefs?

A hidden target is either left or right (balanced random starting side); the learner chooses one direction every step without gaining additional information from its choice. Each life has 100 moments, with a uniformly randomized hidden intervention boundary in 40–60. Before ordinary steps, a cue is visible with probability .55, and visible cues are correct with probability .85. A forced contradictory cue at the boundary is identical between **swap** (target actually relocates) and **falseCue** (target stays put). Sham keeps target and forces a correct cue. Thereafter ordinary emissions resume. Each world uses paired independent RNG streams for cue visibility/accuracy and tie choices; swap and falseCue are observationally identical through the intervention. The true location, intervention time, world label and result correctness are not given to the learner. This models choosing a direction from noisy observations with body motion disabled, not navigation or recurrent biological memory.

All learners implement one scalar state, update once per moment, and choose its sign relative to neutral (or posterior .5). Exact ties use paired randomized choices:
- **FixedDecay:** accumulated observed signed cues with retention .95 per moment and 0 input when absent.
- **SurpriseOverwrite:** same decay and input except an observed cue conflicting with decayed accumulator by magnitude >1 replaces that accumulator with the new cue.
- **Recency:** same accumulation with .65 decay; ordinary faster-forgetting baseline.
- **Bayes:** two-state hidden Markov filter using a fixed .02 state-switch hazard and the .85 measurement accuracy, initialized uniform. This baseline has the observation likelihood supplied, not the true boundary or world process; its hazard is an approximate prior, not the actual intervention distribution. Compare to distinguish the value of structured update from overwrite.

Primary endpoints, per seed and paired across policies, are error counts in moments boundary through boundary+11:
1. SurpriseOverwrite minus FixedDecay in true swap: predict negative signed difference (fewer stale errors), approximate 95% paired interval entirely below zero.
2. SurpriseOverwrite minus FixedDecay in falseCue: predict positive signed difference (cost of reacting to a single misleading cue), interval entirely above zero.
Descriptive: pre-boundary errors over equally long window; boundary wrong-choice share; first t with three consecutive correct choices (censor at life end, report failures and restricted mean with null assigned horizon+1 = 101-boundary-1; i.e. boundary to latest first possible run has STEPS-boundary-3, substitute STEPS-boundary for null); recency and Bayes comparisons; sham false errors; pre-boundary initial-direction choices. No inference about "self" or motivation. The interventions change truth and cue process by design, making adaptation-vs-stability tradeoffs testable, not proving surprise gating is generally better.

## 2. Prediction-error memory budget: does keeping surprises improve delayed recall?

Each of 512 moments produces a unique event ID (moment index), one of four observed contexts, a binary sensory signal, and an independently random 16-bit payload. For each seed a context's preferred signal is counterbalanced randomly. With .12 probability an event's sensory signal differs from its context's preferred sign (**rare**), otherwise routine. Rare status is scoring-only. Neither the signal nor rarity predicts the payload or future query; the payload is unpredictable and an unavailable item must abstain, not guess. A common online Beta(1,1) frequency predictor estimates probability of observed signal based only on previous visible signals in that context; surprise priority = 1 minus that probability, before updating. All policies carry the same four predictor count pairs. This predictor is hand-designed; no future event labels, query keys or rare tags leak into storage rules.

Matched exogenous requests: after a warmup of 128 moments, one live delayed query per moment, delay sampled uniformly from 4,16,64,128 (independent of signal rarity, payload, store and other RNG streams); it returns a payload if resident and touches that stored entry. A separate incidental access every eligible moment samples an earlier event from last 128, with .7 probability favoring IDs divisible by seven (if any), otherwise uniform. This creates meaningful repeated access without a future-relevance leak; incidental retrieval has its own hit/trial counts, independently from the live-query metric. Before live query, four read-only diagnostic probes at each delay after warmup have no effect on policy state or operation accounting. All accesses occur before insertion of the current event; exact payload match counts. A policy can see a query's event ID but not its target payload absent a stored entry. The event generator is not available to the storage policy.

Every policy has K in {8,24,64} payload slots with identical types of metadata (ID, payload, stored surprise, last touch, read count). One insertion opportunity per observed item per time, exact same streams and total actions. Policies:
- FIFO evicts oldest event.
- LRU evicts least recent successful access/insertion, age tie-break.
- Surprise retains top-K by its observation-time priority (tie admits newer).
- Reservoir standard uniform sampling over all arrivals.
- LFU evicts lowest successful-read count, age tie-break (ordinary baseline with no aging; can lock early).
Every slot is a full record; all except reservoir scan slots at eviction for simple auditability rather than optimized data structures; retrieval scans slots. Count actual writes, retrieval slot visits and eviction comparisons, max occupancy, and final resident IDs; these operational counts are not precise CPU equivalence and do not claim optimized systems fairness. Memory metadata/counters are constant common overhead; random functions use independent per-seed RNG. No event history beyond the slots and shared predictor is available to learner.

Main endpoints at K=24:
1. Surprise minus FIFO live delayed-query accuracy, paired per seed. Predict negative (rarity does not predict future usefulness; long-lived surprises displace recent items), 95% interval below zero.
2. For diagnostic probes aggregated over delays 64 and 128, compare (surprise minus reservoir rare hit fraction) minus (surprise minus reservoir routine hit fraction), paired per seed. Predict positive, 95% interval above zero (selective rarity retention rather than globally useful memory). If a seed lacks rare or routine probes for these delays, keep the record; report missing metric and count rather than fabricate a success/failure. This is very unlikely with 768 probes per seed.
Descriptive: all capacities, policies, live and incidental accuracy, rare/routine per delay, operation costs. A strong result for rare retention is not general memory superiority; diagnostic queries are deliberately class-neutral and independent of future utility. Separating rare from routine detects bias that an overall average could miss. There is no retrieval reconstruction or reward-learning claim; abstention from random payload guessing is hard-coded across all arms.

## Locked cohorts and analysis

Practice seeds 280001–280003 only, viewed before preregistration. Practice #1 post-window errors for swap: fixed 8.33, surprise 1.33, recency 1.33, Bayes 2.00; falseCue fixed 0, surprise 2.67, recency 3.33, Bayes 2.00. Practice #2 K24 live: FIFO .511, LRU .508, surprise .096, reservoir .074, LFU .030. These previews informed predictions; confirmatory predictions are not blind to this pattern.

Run once: #1 seeds 280101–280200 × 3 worlds × 4 rules = 1,200 lives; #2 seeds 280201–280300 × 3 capacities × 5 rules = 1,500 lives. No excluded seed or optional stopping. No confirmatory runs before implementation and this protocol are published on GitHub, and exact branch content is verified. Fixed point estimate is mean of seed-level contrasts, approximate paired 95% normal interval = mean ± 1.96 × sample SD/√n; no pooling timesteps as independent observations. No multiplicity adjustment; four primary contrasts are separately scoped to questions, descriptive endpoints not confirmatory tests.

Run: Node 24+ `node --experimental-strip-types scripts/run-gemini-memory.ts`; for practice only append `--practice`. Every seed-condition-policy record will be archived in `docs/data/gemini-memory-revision.json` and `docs/data/gemini-memory-budget.json`. The revision archive contains full choices/cues, boundary and initial truth sufficient to reconstruct errors; the memory archive contains all strata, operation counts and final slots, with each event and query generated exactly by `memoryEvidence(seed)`. Deterministic replay can regenerate every result; archive tests cover roster uniqueness/completeness and first held-out seed exact replay per experiment. Before the archives are published, practice tests only run on practice seeds. Final archive tests require both files.

No simulated suffering, no real-world agents, no claim that an overwrite heuristic, novelty score or bounded store demonstrates subjective experience.


## Recorded results (added after published registration)

Public protocol + implementation commit: [2464636](https://github.com/alexaidawg-art/The-foundation/commit/246463671d364ca67451533bd395628d44ccf699), Git tree `a671e3a04a5f0ecf39e6624e761dc75770dc3218`, verified branch before launching confirmatory runner. All 1,200 revision and 1,500 memory-budget lives retained; summaries below give seed-level arithmetic means. Reproduce these tables with `python scripts/summarize-gemini-memory.py`. No outcome-dependent model edits.

**Preregistered primary results (#1):** surprise minus fixed, post-window error count (fewer better).
- Swap: **-8.590** [-9.047, -8.133]. Prediction supported.
- False cue: **+3.480** [3.057, 3.903]. Predicted stability cost supported.

| World | Rule | Pre errors /12 | Post errors /12 | Boundary wrong | First-three restricted mean | Censored |
|---|---|---:|---:|---:|---:|---:|
| swap | fixedDecay | 0.00 | 10.25 | 100.0% | 13.33 | 0 |
| swap | surpriseOverwrite | 1.66 | 1.66 | 0.0% | 0.95 | 0 |
| swap | recency | 1.08 | 2.15 | 33.0% | 1.88 | 0 |
| swap | bayes | 0.43 | 3.31 | 84.0% | 3.26 | 0 |
| falseCue | fixedDecay | 0.00 | 0.05 | 0.0% | 0.00 | 0 |
| falseCue | surpriseOverwrite | 1.66 | 3.53 | 100.0% | 2.95 | 0 |
| falseCue | recency | 1.08 | 2.65 | 67.0% | 2.07 | 0 |
| falseCue | bayes | 0.43 | 1.06 | 16.0% | 0.99 | 0 |
| sham | fixedDecay | 0.00 | 0.01 | 0.0% | 0.00 | 0 |
| sham | surpriseOverwrite | 1.66 | 1.66 | 0.0% | 0.95 | 0 |
| sham | recency | 1.08 | 1.18 | 0.0% | 0.58 | 0 |
| sham | bayes | 0.43 | 0.22 | 0.0% | 0.02 | 0 |

The same contradictory observation instantly moved the surprise policy in both swap and falseCue. It cannot identify which intervention occurred at that moment; it accepts the new cue in both cases. Fixed decay resisted false cues but persisted with the wrong location after a real swap. Recency and Bayes were less vulnerable to false cues than the overwrite rule, and Bayes was slower after the swap; this is a speed–stability tradeoff in the supplied model, not evidence of superior self-updating or the necessity of a new mechanism. The first-three metric uses the explicit null replacement STEPS-boundary stated at the end of the preregistration sentence; there were no censored lives, so the inconsistent wording about horizon+1 does not affect the calculation.

**Preregistered primary results (#2, K24):**
- Surprise minus FIFO live query accuracy: **-41.02 percentage points** [-41.61, -40.43]. Prediction supported.
- Long-delay (64 and 128) rare vs routine interaction: (surprise−reservoir rare)−(surprise−reservoir routine) = **+72.35 pp** [70.36, 74.33], n=100, no missing strata. Prediction supported.

| K | Rule | Live % | Live routine % | Live rare % | Incidental % | Mean writes | Mean read visits | Mean eviction comparisons |
|---:|---|---:|---:|---:|---:|---:|---:|---:|
| 8 | fifo | 25.39 | 25.40 | 25.47 | 10.23 | 512.0 | 6625.7 | 3528.0 |
| 8 | lru | 25.48 | 25.50 | 25.52 | 12.24 | 512.0 | 6572.7 | 3528.0 |
| 8 | surprise | 2.85 | 0.00 | 25.42 | 8.14 | 35.4 | 6951.8 | 3528.0 |
| 8 | reservoir | 2.80 | 2.79 | 2.99 | 8.18 | 41.2 | 6951.4 | 0.0 |
| 8 | lfu | 0.68 | 0.67 | 0.79 | 13.23 | 512.0 | 6900.0 | 3528.0 |
| 24 | fifo | 50.20 | 50.18 | 50.74 | 25.99 | 512.0 | 17588.3 | 11224.0 |
| 24 | lru | 49.53 | 49.51 | 50.08 | 33.34 | 512.0 | 17142.0 | 11224.0 |
| 24 | surprise | 9.18 | 0.57 | 75.44 | 19.54 | 79.5 | 19708.8 | 11224.0 |
| 24 | reservoir | 8.77 | 8.72 | 9.21 | 19.18 | 97.7 | 19803.0 | 0.0 |
| 24 | lfu | 3.27 | 3.25 | 3.62 | 25.77 | 512.0 | 19726.3 | 11224.0 |
| 64 | fifo | 75.02 | 74.96 | 75.56 | 58.25 | 512.0 | 37791.1 | 28224.0 |
| 64 | lru | 57.48 | 57.40 | 58.28 | 76.80 | 512.0 | 36742.5 | 28224.0 |
| 64 | surprise | 16.24 | 5.21 | 99.91 | 33.30 | 149.0 | 49202.6 | 28224.0 |
| 64 | reservoir | 23.15 | 23.20 | 22.63 | 38.65 | 196.1 | 47166.2 | 0.0 |
| 64 | lfu | 13.98 | 13.86 | 14.97 | 41.49 | 512.0 | 48262.0 | 28224.0 |
| K | Rule | d4 routine / rare | d16 | d64 | d128 |
|---:|---|---:|---:|---:|---:|
| 8 | fifo | 100.0 / 100.0 | 0.0 / 0.0 | 0.0 / 0.0 | 0.0 / 0.0 |
| 8 | lru | 100.0 / 100.0 | 0.5 / 0.5 | 0.0 / 0.0 | 0.0 / 0.0 |
| 8 | surprise | 0.0 / 25.4 | 0.0 / 25.9 | 0.0 / 27.2 | 0.0 / 23.8 |
| 8 | reservoir | 2.8 / 2.7 | 2.8 / 2.8 | 2.8 / 3.1 | 2.8 / 2.9 |
| 8 | lfu | 0.2 / 0.2 | 0.2 / 0.2 | 0.3 / 0.3 | 1.9 / 1.8 |
| 24 | fifo | 100.0 / 100.0 | 100.0 / 100.0 | 0.0 / 0.0 | 0.0 / 0.0 |
| 24 | lru | 100.0 / 100.0 | 96.9 / 96.9 | 0.6 / 0.6 | 0.0 / 0.1 |
| 24 | surprise | 0.0 / 74.7 | 0.0 / 75.2 | 0.0 / 75.1 | 2.2 / 73.1 |
| 24 | reservoir | 8.7 / 9.0 | 8.6 / 9.0 | 8.6 / 9.4 | 8.5 / 9.0 |
| 24 | lfu | 2.6 / 2.6 | 1.5 / 1.6 | 2.2 / 2.3 | 6.2 / 6.6 |
| 64 | fifo | 100.0 / 100.0 | 100.0 / 100.0 | 100.0 / 100.0 | 0.0 / 0.0 |
| 64 | lru | 100.0 / 100.0 | 100.0 / 100.0 | 22.1 / 21.6 | 7.6 / 8.1 |
| 64 | surprise | 2.2 / 99.9 | 2.4 / 99.9 | 4.4 / 99.8 | 11.6 / 99.9 |
| 64 | reservoir | 23.1 / 22.9 | 23.0 / 22.7 | 22.9 / 22.8 | 23.1 / 23.1 |
| 64 | lfu | 16.8 / 17.5 | 12.4 / 12.8 | 10.1 / 10.2 | 16.5 / 17.0 |

Every store respected K. At K24 surprise stores recalled many rare payloads (75.44% live) yet only .57% routine, leaving overall accuracy 9.18%, far below FIFO 50.20%. At K64 LRU was worse on independent live queries than FIFO but better on the repeated incidental requests; LFU's unaged count can entrench older items. This is a workload-dependent memory allocation tradeoff, not a proof one policy is generally optimal. All query schedules were independent of rarity; turning surprise into future utility by construction would answer a different question. Timing and costs report visits/comparisons/writes as modeled operations, not wall-clock or byte equivalence. Diagnostics are not extra learner experiences. The data demonstrate selective retention and the knowledge-cost of novelty bias, not episodic recollection or subjective surprise.

