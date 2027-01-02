"""Independent descriptive audit of Gemini's supplied benchmark on its original seeds.

This is a post-hoc replay, not a preregistered additional experiment.
Run from the suite directory: python3 audit_replay.py
"""
from __future__ import annotations

import json
from pathlib import Path
from collections import defaultdict
from benchmark_suite import exp1_routing as routing, exp2_transfer as transfer
from benchmark_suite import exp3_belief_revision as revision
from benchmark_suite.stats_utils import make_rng, paired_diff_ci95, summarize_with_ci95

SEEDS = list(range(1000, 1020))
VAL_SEEDS = list(range(9000, 9005))


def confidence_metrics(pairs):
    """Confidence is treated as a proposed probability of an optimal action."""
    bins = defaultdict(list)
    for confidence, correct in pairs:
        bins[min(9, int(confidence * 10))].append((confidence, correct))
    n = len(pairs)
    ece = sum(abs(sum(p-y for p, y in bucket)) for bucket in bins.values()) / n
    brier = sum((p-y)**2 for p, y in pairs) / n
    pos = [p for p, y in pairs if y]
    neg = [p for p, y in pairs if not y]
    auc = (sum((a>b) + 0.5*(a==b) for a in pos for b in neg)/(len(pos)*len(neg))
           if pos and neg else None)
    return {"ece_10": ece, "brier": brier, "auroc_correct": auc}


def routing_audit(seed, shift):
    original = routing.run_seed(seed, shift)
    train_rng = make_rng(seed, "exp1_train")
    test_rng = make_rng(seed, f"exp1_test_{shift:.2f}")
    route_rng = make_rng(seed, f"exp1_randroute_{shift:.2f}")
    policy = routing.FastPriorPolicy()
    policy.train([routing.sample_in_dist_instance(train_rng) for _ in range(35)])
    instances = [routing.sample_ood_instance(test_rng) if i < round(120*shift)
                 else routing.sample_in_dist_instance(test_rng) for i in range(120)]
    test_rng.shuffle(instances)
    pairs, sizes, gates = [], [], []
    for inst in instances:
        action, conf, _ = policy.predict(inst)
        ok = int(action in routing.bfs_optimal_actions(inst.walls, inst.start, inst.goal))
        pairs.append((conf, ok))
        sizes.append(len(routing.bfs_distances(inst.walls, inst.goal)))
        gates.append(conf < .65)
    chosen = set(route_rng.sample(range(120), sum(gates))) if any(gates) else set()
    def accuracy(selection):
        return sum(y or selected for (_, y), selected in zip(pairs, selection))/120
    assert accuracy(gates) == original["policies"]["confidence_gated"]["accuracy"]
    assert accuracy([i in chosen for i in range(120)]) == original["policies"]["random_route"]["accuracy"]
    assert sum(gates)/120 == original["policies"]["confidence_gated"]["slow_rate"]
    return {**original, **confidence_metrics(pairs),
            "selected_slow_bfs_nodes_per_decision": {
                "gate": sum(s for s, g in zip(sizes, gates) if g)/120,
                "random": sum(sizes[i] for i in chosen)/120},
            "gate_additive_cost_proxy": 1+10*sum(gates)/120,
            "gate_fast_action_errors_caught": sum(not y and g for (_, y), g in zip(pairs, gates)),
            "random_fast_action_errors_caught": sum(not pairs[i][1] for i in chosen)}


def transfer_audit(seed, shift):
    original = transfer.run_seed(seed, shift)
    skin = transfer.make_env_mapping(make_rng(seed, f"exp2_env_{shift}"))
    rule = transfer.build_rule_table()
    rng = make_rng(seed, f"exp2_env_{shift}")
    target_skin = transfer.make_env_mapping(rng, True, skin) if shift == "surface_skin" else skin
    target_rule = transfer.build_rule_table(shift == "single_rule_flip")
    stream_rng = make_rng(seed, f"exp2_stream_{shift}")
    states = list(transfer.LATENT_STATES)
    surface_states = [transfer.encode_obs(s, skin) for s in states]
    old_table = {transfer.encode_obs(s, skin): rule[s] for s in states}
    structured = transfer.StructureTransferLearner(skin, rule)
    permutations = [[tuple(skin[i][1-skin[i].index(token)] if b[i] else token
                           for i, token in enumerate(obs)) for obs in surface_states]
                    for b in transfer.ALL_BINDINGS]
    candidates = [dict(zip(surface_states, (old_table[o] for o in perm))) for perm in permutations]
    # Flat-table remapping baseline: same known coordinate relabeling prior, no latent model.
    chosen, history, overrides = 0, [], {}
    disagreements = 0
    for _ in range(5):
        block = list(states)
        stream_rng.shuffle(block)
        for lat in block:
            obs, label = transfer.encode_obs(lat, target_skin), target_rule[lat]
            disagreements += sum(structured.predict(o) != overrides.get(o, candidates[chosen][o]) for o in surface_states)
            structured.update(obs, label)
            history.append((obs, label))
            scores = [sum(table[o] == y for o,y in history) for table in candidates]
            best = max(scores)
            chosen = chosen if scores[chosen] == best else scores.index(best)
            overrides = {o:y for o,y in history if candidates[chosen][o] != y}
    disagreements += sum(structured.predict(o) != overrides.get(o,candidates[chosen][o]) for o in surface_states)
    return {**original, "flat_remapping_prediction_disagreements": disagreements}


def revision_audit(seed, noise, tune):
    ts, obs = revision.generate_stream(seed, noise)
    def estimators():
        return {"fixed_lr": revision.FixedLREstimator(),
                "ema_filter": revision.EMAFilterEstimator(tune["ema_alpha"]),
                "surprise_gated": revision.SurpriseGatedEstimator(threshold=tune["surprise_threshold"])}
    original = {k: revision.evaluate_estimator(est, ts, obs) for k, est in estimators().items()}
    matched = estimators()
    for est in matched.values():
        est.belief = .5
    equal_initial = {k: revision.evaluate_estimator(est, ts, obs) for k, est in matched.items()}
    return {"seed": seed, "noise_rate": noise, "original": original, "equal_initial_belief": equal_initial}


def main():
    route_rows = [routing_audit(seed, shift) for shift in (0., .25, .5, .75) for seed in SEEDS]
    transfer_rows = [transfer_audit(seed, s) for s in ("surface_skin", "single_rule_flip") for seed in SEEDS]
    tuned = revision.tune_on_validation(VAL_SEEDS)
    revision_rows = [revision_audit(seed, noise, tuned) for noise in revision.NOISE_LEVELS.values() for seed in SEEDS]
    summary = {"routing": {}, "transfer": {}, "revision": {}}
    for shift in (0., .25, .5, .75):
        rows = [r for r in route_rows if r["shift_level"] == shift]
        summary["routing"][str(shift)] = {k: summarize_with_ci95([r[k] for r in rows if r[k] is not None])
                                        for k in ("ece_10", "brier", "auroc_correct", "gate_additive_cost_proxy")}
        for key in ("gate", "random"):
            summary["routing"][str(shift)][f"{key}_bfs_nodes"] = summarize_with_ci95(
                [r["selected_slow_bfs_nodes_per_decision"][key] for r in rows])
    for shift in ("surface_skin", "single_rule_flip"):
        rows = [r for r in transfer_rows if r["shift_type"] == shift]
        summary["transfer"][shift] = {
            "structure_minus_naive_shots": paired_diff_ci95(
                [r["metrics"]["structure_transfer"]["shots_to_80"] for r in rows],
                [r["metrics"]["naive_transfer"]["shots_to_80"] for r in rows]),
            "flat_remapping_disagreements": sum(r["flat_remapping_prediction_disagreements"] for r in rows)}
    for name, noise in revision.NOISE_LEVELS.items():
        rows = [r for r in revision_rows if r["noise_rate"] == noise]
        summary["revision"][name] = {}
        for arm in ("original", "equal_initial_belief"):
            summary["revision"][name][arm] = {
                k: paired_diff_ci95([r[arm]["surprise_gated"][k] for r in rows],
                                    [r[arm]["ema_filter"][k] for r in rows])
                for k in ("accuracy", "adaptation_lag", "false_alarm_flips")}
    result = {"provenance": "post-hoc replay on original seeds; no new held-out cohort",
              "seeds": SEEDS, "validation_seeds": VAL_SEEDS, "tuned": tuned, "summary": summary,
              "routing": route_rows, "transfer": transfer_rows, "revision": revision_rows}
    path = Path(__file__).parent/"results"/"independent_audit.json"
    path.write_text(json.dumps(result, separators=(',', ':'))+"\n", encoding="utf-8")
    print(json.dumps(summary, indent=2))


if __name__ == "__main__":
    main()
