# Gemini tests 7 and 9 — zero-shot layout transfer and habit/replan (v1)

Issue #28. Two independent headless navigation experiments, with separate cohorts and measurements. These are toy sensorimotor policies, not awareness, consciousness, an autonomous real robot, or subjective habit. We retain negative outcomes and make no claim of novel algorithms. No map/UI changes in this branch.

## Test 7: fixed policy transfer

An 11×11 bordered grid. Four legal cardinal moves, wait, no wrapping. Common observations: pose, goal beacon coordinates, and four adjacent wall bits. This permits direct goal bearing but does not reveal distant obstacles. Movements cost one step each, including failed moves or waits. Same 150-step cap for every arm, no feedback/parameter updates in any exam. The optimistic and oracle arms may construct plans each step; actual planning cost will be exposed, not claimed equal.

For each paired seed, a local policy receives supervised shortest-route demonstrations on 48 independent open-layout maps with nine uniformly sampled interior walls. Stored feature table counts demonstrated actions by signs of relative goal x/y and local wall mask (144 states × four counts). Freeze after demonstrations; choose most frequent *legal* action, break ties uniformly (unobserved feature = random legal). This is deliberately simple imitation, not a neural policy or unsupervised learning. Every exam arm has the same observations and action cap; baselines differ in prior computation and internal state:
- trained table: fixed counts, only the current observation;
- ordinary greedy: choose legal step minimizing Manhattan distance, no learning or map memory;
- ordinary optimistic planner: update map from the same local wall observations; unknown cells presumed passable; BFS every step;
- privileged oracle: BFS with actual complete wall occupancy, current goal only (not future goal). Positive control, not fair competitor.

Same test cases and random tie stream per seed, separate training/evaluation/decision RNG derived from seed (7001/7002/7003). Held-out map families: open (same generator, independent layout), maze (recursive DFS perfect maze), loop (random rectangular wall ring with two openings, plus three random free cells blocked), moving (same sparse-open generator, new goal location at time step 8; cannot succeed before switch). Start and first goal are connected and separated by at least six Manhattan steps. Moving second goal is connected and separated by at least five Manhattan steps from first goal. Generation resamples the entire case when these constraints fail. All policies observe the current goal coordinates; coordinate shortcuts are therefore common, not evidence of inference. Complete occupancy bitstrings and FNV-1a layout hashes are archived. Verify zero exact-bitstring overlap between all training and test maps before interpreting results; also report shared hash count, which can detect accidental collisions. Never remove individual held-out seeds to improve outcome. Training map families differ structurally from test maze/loop; moving target is a dynamics shift with familiar layout family.

Fixed held-out seeds 37001–37100, 4 families × 4 arms = 1,600 lives. Practice was seeds 101–104; 24 training maps initially tried, then fixed 48 before held-out collection. In four practice open exams, 3 trained policies succeeded; in maze 1 succeeded and in loop 1. No held-out outcomes examined before the public protocol/implementation commit.

Primary: paired difference of trained-minus-open exam success in maze (maze minus open) by independent seed, approximate paired normal 95% interval. Predict negative. Secondary: loop and moving transfer gaps, trained-vs-greedy and trained-vs-optimistic on each family (success, capped steps); predict optimistic maze success > trained. Report per-family success, capped steps (failures cost full cap), movement count, collisions, planning calls, nodes popped and action scores evaluated. Do not compare these operation counts as if a scalar action score equals a BFS node expansion. Capped steps include early waits in moving-goal worlds; no claim of optimality before the change. Caution: comparing a trained local table to a planner is a capability contrast, not exact compute/architecture matching. Conditional successful-path cost may be reported descriptively, with selection bias stated. No causal claim that one specific architectural factor caused transfer failure. Training and exam differ in observation distributions, and a low open-family score limits interpretation.

## Test 9: follow a practiced route or replan after an invisible blockage

Separate sparse-open grid and trial family from test 7. Original grid and shortest goal path supplied equally to all arms; simulate three repeated route traversals before exam. During exam the sole new map evidence is failed contact with a blocked cell; no advance sensor/hidden wall or event-time signal. Select a random interior point (at least two steps into route and at least two before destination) whose removal preserves an alternate route. At the time the original route would enter this point, a wall silently appears or, in matched sham, nothing changes. Therefore the trained route is demonstrably useful during practice. This is a recorded and rehearsed route, not endogenous habit learning.

Three policies:
- pure habit: follow learned/replayed action sequence; retry the current prescribed move after failure, never plan;
- full replan: BFS over original known map plus accumulated contact failures at every decision;
- hybrid: same pure habit until **3 consecutive failed moves**, then BFS once and follow cached route; replan only when cache exhausted/invalidated. Same prior map and contact information available; hybrid is not told the blockage time. All arms update their map estimate on failed attempts, but habit ignores it for policy.

100 attempted-step cap, all decisions counted. Practice cost recorded separately (three route traversals; shared initial supervised path computation excluded from exam planning cost). Route is sampled by actual planner and not hidden from any arm. The trigger N=3 was chosen before held-out collection. Separate seeds 39001–39100, 2 worlds × 3 policies = 600 exams. Practice only 101–104; pure habit failed in each practice disrupted world, hybrid used one planning call and two more failed moves than full replanning. No tuning on confirmatory seeds.

Primary paired contrast disrupted hybrid-minus-pure-habit success (predict positive), and sham hybrid-minus-habit (predict zero). Secondary: disrupted hybrid minus full replan capped steps (predict hybrid takes longer); full replan minus hybrid planning calls and BFS node pops (predict positive); sham step differences, trigger latency, blocked contacts. Record no-find/no-recovery as failures with all attempted steps costed; no dropping failed seeds. The one-cell block is selected to preserve solvability; no claim about arbitrary disruptions. Report same evidence and step cap, but different planning budgets by design. A cost tradeoff is not an absolute ranking. Distinct trials can be replayed from recorded seed, arm and world in `geminiTransfer.ts`.

## Archived runs

The public plan and code precede the confirmatory data. Use Node 24+: `node --experimental-strip-types scripts/run-gemini-transfer.ts`. All rows retained in the JSON files; no subjective awareness/intuition claim.

---

## Results added after the fixed runs

The preregistration and exact implementation were publicly published and verified at commit [a4e63c7](https://github.com/alexaidawg-art/The-foundation/commit/a4e63c7a1974dea4eeab24808542452501121637) (tree `4b8ad22897760b0d3b64e6855f653f2c52385de6`) before executing either held-out cohort. All 100 seeds per trial were retained. Complete [transfer archive](data/gemini-transfer.json) and [habit archive](data/gemini-habit.json). Reproduction uses the original implementation and script; focused test replays both full cohorts exactly.

### Test 7: zero-shot layout transfer

4,800 distinct training occupancy bitstrings and 400 distinct exam bitstrings: **zero overlap**, independently confirmed by the layout hashes as well (4,800 and 400 distinct hashes, zero shared). We assessed all seeds jointly, not just the corresponding seed's training layouts.

| Test family | Policy | Success | Capped steps | Moves | BFS calls | Nodes popped | Candidate action scores |
|---|---|---:|---:|---:|---:|---:|---:|
| Open | Trained | 79% | 39.09 | 39.09 | 0 | 0 | 113.01 |
| | Greedy | 97% | 14.52 | 14.52 | 0 | 0 | 42.01 |
| | Optimistic | 100% | 8.98 | 8.98 | 8.98 | 317.52 | 0 |
| | Oracle (privileged) | 100% | 8.42 | 8.42 | 8.42 | 267.74 | 0 |
| Maze | Trained | 17% | 128.51 | 128.51 | 0 | 0 | 250.06 |
| | Greedy | 18% | 124.88 | 124.88 | 0 | 0 | 233.22 |
| | Optimistic | 100% | 27.43 | 27.43 | 27.43 | 1,012.71 | 0 |
| | Oracle (privileged) | 100% | 18.19 | 18.19 | 18.19 | 440.79 | 0 |
| Loop | Trained | 43% | 92.48 | 92.48 | 0 | 0 | 241.38 |
| | Greedy | 55% | 74.97 | 74.97 | 0 | 0 | 186.53 |
| | Optimistic | 100% | 15.73 | 15.73 | 15.73 | 598.43 | 0 |
| | Oracle (privileged) | 100% | 10.53 | 10.53 | 10.53 | 255.81 | 0 |
| Moving | Trained | 81% | 41.59 | 41.18 | 0 | 0 | 121.22 |
| | Greedy | 98% | 19.98 | 19.53 | 0 | 0 | 64.30 |
| | Optimistic | 100% | 15.74 | 15.28 | 15.28 | 523.37 | 0 |
| | Oracle (privileged) | 100% | 15.43 | 14.88 | 14.88 | 456.05 | 0 |

No collisions (all arms can see the next cell). Capped steps include failures. Oracle knows the current goal, not the future moving goal. Nodes popped and candidate scores are different units, not a compute-matched comparison.

| Trained success difference (paired seed) | Mean | Approximate 95% interval |
|---|---:|---:|
| **Maze − open (primary)** | **−62 pp** | −72.34 to −51.66 pp |
| Loop − open | −36 pp | −48.62 to −23.38 pp |
| Moving − open | +2 pp | −8.78 to +12.78 pp |
| Open − greedy | −18 pp | −26.06 to −9.94 pp |
| Maze − greedy | −1 pp | −6.91 to +4.91 pp |
| Loop − greedy | −12 pp | −21.76 to −2.24 pp |
| Moving − greedy | −17 pp | −24.91 to −9.09 pp |
| Open − optimistic | −21 pp | −29.02 to −12.98 pp |
| Maze − optimistic | −83 pp | −90.40 to −75.60 pp |
| Loop − optimistic | −57 pp | −66.75 to −47.25 pp |
| Moving − optimistic | −19 pp | −26.73 to −11.27 pp |

The predicted structural transfer failure is observed for maze and loop. But the local table is not a strong policy even on independently drawn open rooms (79% vs ordinary greedy 97%); frozen supervised action counts may be a poor design outright. Moving the known goal beacon without changing structural family did not measurably hurt the table: no evidence for a general moving-goal weakness in this design. The ordinary optimistic planner with the **same locally observed wall bits, pose, and current-goal beacon** succeeded on all 400 tested layouts; it retains a map and searches, which requires more computation. Its maze/loop paths were longer than the privileged oracle's, as expected when unknown walls are optimistically open. These data identify sensitivity to changed layout structure, not a generalizable intelligence deficit or a unique cognitive mechanism. A recurrent/local-map learner that is compute-matched to the optimistic planner would make a stronger mechanistic comparison.

### Test 9: habit-to-replan switch

| Event | Policy | Success | Capped steps | Moves | Failed contacts | BFS calls | Nodes popped |
|---|---|---:|---:|---:|---:|---:|---:|
| Sham | Habit | 100% | 8.77 | 8.77 | 0 | 0 | 0 |
| | Full replan | 100% | 8.77 | 8.77 | 0 | 8.77 | 280.54 |
| | Hybrid | 100% | 8.77 | 8.77 | 0 | 0 | 0 |
| Blocked | Habit | 0% | 100.00 | 3.68 | 96.32 | 0 | 0 |
| | Full replan | 100% | 11.17 | 10.17 | 1.00 | 11.17 | 367.94 |
| | Hybrid | 100% | 13.17 | 10.17 | 3.00 | 1.00 | 40.41 |

| Paired contrast | Mean | Approximate 95% interval |
|---|---:|---:|
| **Blocked hybrid − habit success** | +100 pp | +100 to +100 pp |
| Sham hybrid − habit success | 0 pp | 0 to 0 pp |
| Blocked hybrid − full replan capped steps | +2 | +2 to +2 |
| Blocked full replan − hybrid BFS calls | +10.17 | +9.65 to +10.69 |
| Blocked full replan − hybrid nodes popped | +327.53 | +296.43 to +358.63 |
| Sham full replan − hybrid BFS calls | +8.77 | +8.32 to +9.22 |
| Sham full replan − hybrid nodes popped | +280.54 | +252.94 to +308.14 |

All blocked hybrids first replanned exactly 3 trials after their first failed movement, all full replanners first planned at time zero, and pure habit never planned. The hybrid's two-step disadvantage is exactly the two extra failed contact attempts forced by N=3; the mean successful route length (10.17 moves) was identical to full replanning. In the sham, hybrid and habit have identical trajectories and no exam planning calls. Under these particular conditions the trigger saves ~89% of disrupted planning-node pops at a cost of two attempted moves. Full replan may be wasteful because it searches every step; a stronger comparator could replan immediately at the **first contact error** and then cache the route. That alternative is an obvious improvement worth registering next, rather than claiming novelty from beating this intentionally expensive baseline. The all-zero-width intervals describe identical observed paired values and the deterministic estimand; they are not population guarantees. One planned obstacle, known old map, guaranteed detour and contact feedback limit all conclusions. No evidence of subjective habit, thought, or awareness.

Build-only correction: after the held-out run, the wall-mask reducer received an explicit TypeScript generic annotation `reduce<number>` to satisfy the build. This is erased at runtime and does not change the executable protocol; both complete archives replay byte-for-byte with it.
