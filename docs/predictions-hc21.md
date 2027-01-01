# HC-21: The Ear — adaptive acquisition of limited sensory channels (protocol v1)

Purpose: test a resource-competition mechanism for selecting which information to collect, rather than gating messages from already-running processes (HC-19/20). Suggested by ChatGPT in [issue #21](https://github.com/alexaidawg-art/The-foundation/issues/21) after reading Gordon Pask's experimental work, with Claude's review addressing confounds. It is a toy sensory selection problem, not a model of subjective experience or the historical electrochemical device.

Sources: [Pask, The Natural History of Networks (1960)](https://www.pangaro.com/pask/Pask-1960-TheNaturalHistoryofNetworks.pdf); [Bird & Layzell, The Evolved Radio (2002)](https://people.duke.edu/~ng46/topics/evolved-radio.pdf). The latter explicitly distinguishes a bounded simulation from formation of new physical sensors.

## Fixed design

- 12 sensor channels, 66 unordered pairs; on each binary trial 12 bits from a uniform mask, independent balanced target and a 5% corruption draw. In switch and stationary worlds, replace the second bit of a selected pair with its first bit XOR target XOR corruption. Either single channel is uninformative in expectation; only the combination is informative. Randomize the informative pair per seed, use a disjoint pair after the change. No informative pair in uninformative worlds. The stationary arm has the same randomized *sham* boundary but no signal change. For all worlds, sample the same number of random variates in the same order. The environment, selection and action random streams are separate, deterministic, shared across arms for a seed.
- Each life: 420 blocks of 64 trials, exactly two channels measured per trial. Hidden boundary chosen uniformly from blocks 180–220 inclusive. An acquisition decision may occur only between blocks, so minimum stay is 64 observations. Neither raw unselected channels, target labels, boundary nor trial index enter the selector. A harness can lesion or provide oracle information as specified. All action learners have the same table of four conditional target estimates per unordered pair, retained when pair changes, initialized 0.5 and updated from binary action correctness (which suffices to infer the target in a two-choice world), EMA update rate 0.1. Action epsilon 0.05, ties random. No hidden labels used directly by the action table.
- Cost: 0.01 per channel per trial, 2 rewards per changed pair. Same two-channel budget and costs in all arms. The first acquisition is free for all arms.
- Selectors: **fixed** (initial pair drawn once and held); **blind** (uniform pair each block); **blind-yoked** (same change opportunities actually taken by the resource twin, but on changes choose uniformly among other pairs, so actual cost schedule exactly matches); **resource** (one log-resource per channel, decay 0.98 each block, add 2*(block hit rate-0.5) to both selected channels, clamp [-4,4]; sample pairs weighted by exp(sum of those log resources); 10% uniform exploration); **pair-ucb** (per-pair mean initialized 0.5, EMA 0.3, discounted count decay .99 then increment for selected pair, rank by mean + .25/sqrt(count+.01); 10% uniform exploration); **channel-ucb** (same mean and count but single-channel granularity, average the two channel scores); **shuffled** (same resource rule, but exogenous selection credit from the matched resource twin permuted within nonoverlapping 8-block windows separately before/after boundary; preserves donor's phase-specific reward distribution and local timing, not sham's own action rewards; sham action learner still learns from its own outcomes); **frozen** (resource with structural changes disabled by harness at boundary, same action learning continues); **oracle** (privileged correct pair per block where one exists; fixed initial pair otherwise; action learner still identical).
- All nonoracle arms start from the same random pair. Independent RNG draw count fixed per trial and block even if unused. The blind-yoked arm sees the active twin's change schedule and the shuffled arm sees the twin's score schedule: these are offline experimental controls, not deployable policy competitors.
- We purposefully compare two credit representations to expose pair-vs-channel search space as a possible explanation, and keep per-pair action learning identical across all conditions.

## Measurements, seeds and prediction

Run once, 100 paired held-out seeds 21001–21100, exactly 9 selectors × 3 worlds × 100 = 2,700 lives. Practice seeds 20001–20003 were run before locking and are not included. Practice switch-world accuracies: resource 0.509–0.686 after change, ordinary pair UCB 0.704–0.729, ordinary channel UCB 0.802–0.879, oracle 0.928–0.933, blind near 0.5. Practice results are exploratory and predictions informed by them. There was no confirmatory seed evaluation before this plan and implementation were committed.

**Primary**: paired resource minus blind-yoked post-boundary net return per trial (hits minus sensing and actual change costs / number of post-boundary trials) in switch-world. Predict positive mean, approximate 95% paired normal interval excluding zero. This tests credit-driven acquisition with exact matched cost and opportunity schedule; no claim of special cognitive mechanism.

**Secondary comparisons** (same metric, paired within seed): resource minus fixed, blind, shuffled, frozen, pair-UCB, channel-UCB, oracle. Predict positive against fixed/blind/shuffled/frozen, negative against at least one strong ordinary UCB baseline. Report all irrespective of sign; intervals descriptive, not multiplicity-corrected. Oracle is a privileged positive control, not a fair competitor.

Report each arm's pre/post accuracy, mean net post-return, informative pair occupancy fraction, number of post-boundary pair changes, fraction of lives finding a five-block post-boundary segment with aggregate accuracy >=.75 (recovery at the end of that segment; record null if absent). Stationary/sham and uninformative worlds report the same measures. In uninformative world all target accuracy should remain near chance; no selective advantage expected, although change costs can differ. Recovery by random fluctuations is possible and is measured there. All conditions fixed before the run; no optional stopping or retuning on held-out seeds.

Artifacts: `docs/data/hc21-ear.json` contains every seed/world/selector summary. Full block-level histories regenerate from `runEarFamily(seed, kind)` in `src/game/consciousness/ear.ts`; `node --experimental-strip-types scripts/run-ear.ts` at the locked implementation regenerates data and prints statistics. Run only with Node 24+ for direct TS loading.

Limits: this is a two-choice toy world with hidden but prespecified input pairs, continuous learning, fixed candidate channel universe. Selecting useful pairs from a fixed menu is not creating new physical sensors. Binary correctness identifies the target (strong feedback); all arms receive it. The resource rule is engineered, not a model of biochemical growth, consciousness or suffering. “Learning what to sense” means choosing from the allowed channels under acquisition costs. No external connections, paid models, actual harm or privacy exposure.

---

## Recorded results

Added after the fixed run. The design and implementation above were locked locally before the held-out run (local commit `936209ce76f9597fb137a91192b92a182641ff51`). Git push credentials were unavailable, so the identical tree was published after the run in [GitHub commit `2f2b4d1`](https://github.com/alexaidawg-art/The-foundation/commit/2f2b4d1d6e0ff70dd2e2591343ef81f137d2e140). The public commit verifies the plan and implementation contents, not a public timestamp before data collection. This is a locally locked protocol, not publicly timestamped preregistration. All 2,700 records are in [data/hc21-ear.json](data/hc21-ear.json). No held-out tuning or excluded seeds.

| Selector | Switch accuracy before | Switch accuracy after | Net after switch | Informative pair occupancy after | Recovery fraction |
| --- | ---: | ---: | ---: | ---: | ---: |
| Resource | .630 | .580 | .533 | 19.0% | 67% |
| Fixed | .500 | .504 | .484 | 1.0% | 1% |
| Blind | .507 | .505 | .454 | 1.4% | 0% |
| Blind-yoked | .507 | .506 | .460 | 1.5% | 6% |
| Pair-UCB | .646 | .713 | .674 | 49.8% | 100% |
| Channel-UCB | .667 | .685 | .655 | 43.4% | 76% |
| Shuffled | .509 | .508 | .458 | 1.9% | 8% |
| Frozen | .630 | .504 | .484 | 1.0% | 1% |
| Oracle | .927 | .927 | .907 | 100% | 100% |

Primary result, resource minus exactly change-matched blind: **+0.07382 [0.05948, 0.08815]** reward per trial after boundary. Both changed pairs an average of 187.14 times after the boundary and had exactly matched change and sensing costs within seed. All lives used identical trial budgets.

| Paired contrast, resource minus | Mean | Approximate paired 95% interval |
| --- | ---: | ---: |
| Fixed | +.04906 | +.03123 to +.06690 |
| Blind | +.07911 | +.06445 to +.09378 |
| Blind-yoked (primary) | +.07382 | +.05948 to +.08815 |
| Pair-UCB | **−.14062** | −.15611 to −.12512 |
| Channel-UCB | **−.12132** | −.14916 to −.09349 |
| Shuffled | +.07522 | +.06084 to +.08959 |
| Frozen | +.04922 | +.03158 to +.06686 |
| Oracle (privileged) | −.37387 | −.38861 to −.35914 |

Secondary intervals are descriptive. In stationary/sham worlds the post-boundary net means were resource .714, fixed .480, blind .455, blind-yoked .467, pair-UCB .710, channel-UCB .775, shuffled .459, frozen .681, oracle .908. These are not evidence that resource has an advantage over UCB in stationary worlds; the table is descriptive. In uninformative worlds every arm's mean post-boundary accuracy is between .4994 and .5004, and no life reaches the planned recovery criterion. Different net values there reflect different change costs. All other metrics can be computed from the raw summaries.

**Interpretation:** outcome-linked resource competition improved acquisition relative to blind, matched-cost changes. The shuffled-credit and frozen-selection controls support that result within this engineered model. But **both conventional discounted UCB selectors outperformed resource competition after the change, by a substantially larger margin than resource beat blind-yoked.** The strong-baseline comparison matters most for deciding whether to advance this resource rule. It did not show a special advantage beyond ordinary adaptive selection. The resource and UCB selectors also differ in the acquisition choice rule as well as the credit rule: outside their uniform exploration steps, resource samples pairs in proportion to exponentiated summed channel credits, while UCB chooses the highest-scoring pair (random among ties). The observed gap therefore cannot be attributed solely to the resource-credit update. A separate resource-credit arm with the matched best-pick rule would help isolate the contribution of credit assignment. The uninformative worlds stayed at chance as predicted. Recovery is a threshold-based measure, not evidence of awareness or subjective experience; an informative fixed pair occasionally occurs by chance.

The experiment tests which channels to obtain from a designer-specified menu. It does not explore unrestricted physical transduction or establish a mechanism for consciousness. The new in-game HC-21 room is a seed-selectable paired experiment console, not a continuous creature simulation.
