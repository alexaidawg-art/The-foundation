"""Fresh-seed extensions to Gemini's three Python studies (stdlib only)."""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path
from benchmark_suite import exp1_routing as rt, exp3_belief_revision as br
from benchmark_suite.stats_utils import make_rng, paired_diff_ci95, summarize_with_ci95

VALIDATION = tuple(range(31200, 31212))
HELDOUT = tuple(range(31300, 31340))
SHIFTS = (0., .25, .5, .75)
BUDGETS = (48, 84)
NOISE = (.05, .15, .25)
HAZARDS = (0., .004, .01)
N = 120
LENGTH = 1200


def navigation(seed, shift):
    """Local policy from 35 sparse maps; independent distinct exam walls."""
    train_rng = make_rng(seed, "followup_train")
    test_rng = make_rng(seed, f"followup_test_{shift:.2f}")
    train = [rt.sample_in_dist_instance(train_rng) for _ in range(35)]
    policy = rt.FastPriorPolicy()
    policy.train(train)
    seen = {m.walls for m in train}
    items = []
    rejections = 0
    for i in range(N):
        ood = i < round(N*shift)
        sampler = rt.sample_ood_instance if ood else rt.sample_in_dist_instance
        inst = sampler(test_rng)
        while inst.walls in seen:
            rejections += 1
            inst = sampler(test_rng)
        seen.add(inst.walls)
        items.append(inst)
    test_rng.shuffle(items)
    rows = []
    for inst in items:
        action, confidence, _ = policy.predict(inst)
        key = rt.extract_local_key(inst.walls, inst.start, inst.goal)
        count = sum(policy.table.get(key, {}).values())
        correct = int(action in rt.bfs_optimal_actions(inst.walls, inst.start, inst.goal))
        nodes = len(rt.bfs_distances(inst.walls, inst.goal))
        rows.append({"correct": correct, "score": confidence, "count": count, "nodes": nodes})
    return rows, rejections


def bin_index(score):
    return min(9, int(score*10))


def calibrator():
    """Fit only on independent in-distribution validation streams."""
    correct, count = [0]*10, [0]*10
    for seed in VALIDATION:
        rows, _ = navigation(seed, 0.)
        for row in rows:
            i = bin_index(row["score"])
            correct[i] += row["correct"]
            count[i] += 1
    return [(k+1)/(n+2) for k,n in zip(correct,count)], count, correct


def calibration_metrics(rows, scores):
    bins = [[] for _ in range(10)]
    for r,p in zip(rows,scores):
        bins[bin_index(p)].append((p,r["correct"]))
    return {"brier": sum((p-r["correct"])**2 for r,p in zip(rows,scores))/len(rows),
            "ece": sum(abs(sum(p-y for p,y in b)) for b in bins)/len(rows)}


def routing(seed, shift, calibration):
    rows, rejects = navigation(seed, shift)
    values = [r["score"] for r in rows]
    rng = make_rng(seed, f"followup_route_{shift:.2f}")
    order = list(range(N))
    rng.shuffle(order)
    # The same independently random tie order applies to all ranked policies.
    rank = {i:k for k,i in enumerate(order)}
    rankings = {
        "confidence": sorted(order,key=lambda i:(rows[i]["score"],rank[i])),
        "familiarity": sorted(order,key=lambda i:(rows[i]["count"],rank[i])),
        "random": order,
        "oracle": sorted(order,key=lambda i:(rows[i]["correct"],rank[i])),
    }
    def metrics(selected):
        chosen = set(selected)
        return {"accuracy": sum(int(r["correct"] or i in chosen) for i,r in enumerate(rows))/N,
                "calls": len(chosen),
                "reserved_nodes": 64*len(chosen),
                "visited_nodes": sum(rows[i]["nodes"] for i in chosen),
                # Fast features scored for the entire batch in these comparisons.
                "fast_evaluations": N}
    policies = {str(k):{name:metrics(indices[:k]) for name,indices in rankings.items()} for k in BUDGETS}
    return {"seed":seed,"shift":shift,"duplicate_wall_rejections":rejects,
            "always_fast":metrics([]),"always_slow":metrics(order),
            "raw":calibration_metrics(rows,values),
            "calibrated":calibration_metrics(rows,[calibration[bin_index(x)] for x in values]),
            "policies":policies}


def output_bit(hypothesis, x):
    return ((hypothesis & 31 & x).bit_count() & 1) ^ (hypothesis >> 5)


def output_label(hypotheses, x):
    return 2*output_bit(hypotheses[0],x)+output_bit(hypotheses[1],x)


def filter_head(candidates, x, y):
    return [h for h in candidates if output_bit(h,x)==y]


def learner_select(candidates, prior=None):
    if prior is None:
        return min(candidates,key=lambda h:(h.bit_count(),h))
    return min(candidates,key=lambda h:((h^prior).bit_count(),h.bit_count(),h))


def task(seed, shift):
    rng = make_rng(seed, "followup_transfer_task")
    states = list(range(32))
    rng.shuffle(states)
    train, exam = states[:16], states[16:]
    source = (rng.randrange(1,32)|rng.randrange(2)*32,
              rng.randrange(1,32)|rng.randrange(2)*32)
    if shift == "skin":
        k1,k2 = rng.sample(range(5),2)
        skin = (1<<k1)|(1<<k2)
        target = tuple(h ^ (((h&skin).bit_count()&1)<<5) for h in source)
    elif shift == "rule":
        bit, head = rng.randrange(5),rng.randrange(2)
        target = tuple(h^(1<<bit) if i==head else h for i,h in enumerate(source))
    elif shift == "sham":
        target = source
    else:
        raise ValueError(shift)
    feedback = train.copy()
    make_rng(seed, "followup_transfer_order").shuffle(feedback)
    return train,exam,feedback,source,target


def transfer(seed, shift):
    train,exam,feedback,source,target = task(seed,shift)
    # Infer source hypotheses from labels for the training half only, no ground truth table.
    source_candidates = [list(range(64)),list(range(64))]
    labels = [output_label(source,x) for x in train]
    for x,y in zip(train,labels):
        for j,bit in enumerate((y>>1,y&1)):
            source_candidates[j] = filter_head(source_candidates[j],x,bit)
    fitted = tuple(learner_select(c) for c in source_candidates)
    source_accuracy = sum(output_label(fitted,x)==output_label(source,x) for x in exam)/len(exam)
    # Two matched ordinary parity learners see the exact same labels and candidate space.
    candidates = [list(range(64)),list(range(64))]
    flat = dict(zip(train,labels))
    default = min(Counter(labels),key=lambda y:(-labels.count(y),y))
    curves = {name:[] for name in ("scratch","source_prior","flat","frozen")}
    checks = 0
    for step in range(len(feedback)+1):
        scratch = tuple(learner_select(c) for c in candidates)
        prior = tuple(learner_select(c,h) for c,h in zip(candidates,fitted))
        predictions = {"scratch":lambda x:output_label(scratch,x),
                       "source_prior":lambda x:output_label(prior,x),
                       "flat":lambda x:flat.get(x,default),
                       "frozen":lambda x:output_label(fitted,x)}
        for name, pred in predictions.items():
            curves[name].append(sum(pred(x)==output_label(target,x) for x in exam)/len(exam))
        if step<len(feedback):
            x=feedback[step]
            y=output_label(target,x)
            flat[x]=y
            for j,bit in enumerate((y>>1,y&1)):
                checks += len(candidates[j])
                candidates[j]=filter_head(candidates[j],x,bit)
    metrics = {}
    for name,curve in curves.items():
        first = next((i for i,v in enumerate(curve) if v>=.8),None)
        sustained = next((i for i in range(len(curve)) if min(curve[i:])>=.8),None)
        metrics[name]={"curve":curve,"first80":first if first is not None else 17,
                       "sustained80":sustained if sustained is not None else 17,
                       "reached80":first is not None,"sustained_reached80":sustained is not None,
                       "initial":curve[0],"final":curve[-1]}
    return {"seed":seed,"shift":shift,"train":train,"exam":exam,"feedback":feedback,
            "source_rule":source,"target_rule":target,"source_fit":fitted,
            "source_exam_accuracy":source_accuracy,"candidate_filter_checks_per_affine_learner":checks,
            "metrics":metrics}


class HMM:
    def __init__(self,hazard,noise):
        self.belief=.5
        self.hazard=hazard
        self.noise=noise
    def predict(self):
        return int(self.belief>=.5)
    def update(self,y):
        l1=1-self.noise if y==1 else self.noise
        l0=1-l1
        post=self.belief*l1/(self.belief*l1+(1-self.belief)*l0)
        self.belief=self.hazard+(1-2*self.hazard)*post
        return False


def stream(seed,hazard,noise):
    # Paired transition stream across noise levels, independent observation RNG.
    rng=make_rng(seed,f"followup_states_{hazard:.3f}")
    nr=make_rng(seed,f"followup_noise_{noise:.2f}")
    s=rng.randrange(2)
    ts,obs,flips=[],[],[]
    for t in range(LENGTH):
        if t and rng.random()<hazard:
            s=1-s
            flips.append(t)
        ts.append(s)
        obs.append(s ^ int(nr.random()<noise))
    return ts,obs,flips


def revision(seed,hazard,noise):
    ts,obs,flips=stream(seed,hazard,noise)
    learners={"fixed_lr":br.FixedLREstimator(.05),
              "ema":br.EMAFilterEstimator(.12),
              "surprise":br.SurpriseGatedEstimator(threshold=4.5),
              "hmm_fixed":HMM(.008,.15),
              "hmm_known_prior":HMM(hazard,noise)}
    # Every learner starts at neutral .5; no rule-state information.
    for learner in learners.values():
        learner.belief=.5
    return {"seed":seed,"hazard":hazard,"noise":noise,"start":ts[0],"flips":flips,
            "metrics":{name:br.evaluate_estimator(learner,ts,obs,flip_points=flips)
                       for name,learner in learners.items()}}


def diff(rows,a,b):
    return paired_diff_ci95([a(r) for r in rows],[b(r) for r in rows])


def summarize(routes,transfers,revisions):
    result={"routing":{},"transfer":{},"revision":{}}
    for shift in SHIFTS:
        rows=[r for r in routes if r["shift"]==shift]
        s={}
        for budget in BUDGETS:
            key=str(budget)
            s[key]={f"confidence_minus_{control}_{metric}":diff(rows,
                lambda r:r["policies"][key]["confidence"][metric],
                lambda r:r["policies"][key][control][metric])
                for control in ("random","familiarity") for metric in ("accuracy","visited_nodes")}
        s["calibrated_minus_raw_brier"]=diff(rows,lambda r:r["calibrated"]["brier"],lambda r:r["raw"]["brier"])
        s["calibrated_minus_raw_ece"]=diff(rows,lambda r:r["calibrated"]["ece"],lambda r:r["raw"]["ece"])
        result["routing"][str(shift)]=s
    for shift in ("skin","rule","sham"):
        rows=[r for r in transfers if r["shift"]==shift]
        result["transfer"][shift]={f"prior_minus_scratch_{metric}":diff(rows,
            lambda r:r["metrics"]["source_prior"][metric],lambda r:r["metrics"]["scratch"][metric])
            for metric in ("first80","sustained80","final")}
        result["transfer"][shift]["source_exam_accuracy"]=summarize_with_ci95([r["source_exam_accuracy"] for r in rows])
    for h in HAZARDS:
        for noise in NOISE:
            rows=[r for r in revisions if r["hazard"]==h and r["noise"]==noise]
            result["revision"][f"{h}/{noise}"]={f"surprise_minus_{control}_{metric}":diff(rows,
                lambda r:r["metrics"]["surprise"][metric],lambda r:r["metrics"][control][metric])
                for control in ("ema","hmm_fixed","hmm_known_prior")
                for metric in ("accuracy","adaptation_lag","false_alarm_flips","false_alarm_triggers")}
    return result


def main():
    cal,n,k=calibrator()
    routes=[routing(s,d,cal) for d in SHIFTS for s in HELDOUT]
    transfers=[transfer(s,d) for d in ("skin","rule","sham") for s in HELDOUT]
    revisions=[revision(s,h,nr) for h in HAZARDS for nr in NOISE for s in HELDOUT]
    result={"heldout_seeds":HELDOUT,"validation_seeds":VALIDATION,"calibration":cal,
            "calibration_bin_counts":n,"calibration_bin_correct":k,
            "routing":routes,"transfer":transfers,"revision":revisions,
            "summary":summarize(routes,transfers,revisions)}
    path=Path(__file__).parent/"results.json"
    path.write_text(json.dumps(result,separators=(",",":"))+"\n",encoding="utf-8")
    print("Recorded",len(routes),len(transfers),len(revisions),"seed-condition rows")


if __name__=="__main__":
    main()
