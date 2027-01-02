"""Reproduce the preregistered Gemini #1/#2 tables and paired intervals."""
from pathlib import Path
import json
import math
import statistics as stats

ROOT = Path(__file__).resolve().parents[1] / 'docs' / 'data'
rev = json.loads((ROOT / 'gemini-memory-revision.json').read_text())
bud = json.loads((ROOT / 'gemini-memory-budget.json').read_text())
R = {(x['seed'], x['world'], x['rule']): x for x in rev}
B = {(x['seed'], x['capacity'], x['rule']): x for x in bud}
RS = range(280101, 280201)
BS = range(280201, 280301)
worlds = ['swap', 'falseCue', 'sham']
rrules = ['fixedDecay', 'surpriseOverwrite', 'recency', 'bayes']
brules = ['fifo', 'lru', 'surprise', 'reservoir', 'lfu']
assert len(R) == len(rev) == 1200 and len(B) == len(bud) == 1500
assert all((s,w,r) in R for s in RS for w in worlds for r in rrules)
assert all((s,k,r) in B for s in BS for k in [8,24,64] for r in brules)

def mean(xs):
    return stats.mean(xs)

def ci(xs):
    m = mean(xs)
    c = 1.96 * stats.stdev(xs) / math.sqrt(len(xs))
    return m, m-c, m+c

def fmt(xs):
    return '%.4f [%.4f, %.4f]' % ci(xs)

def rate(x):
    return x['hits'] / x['trials'] if x['trials'] else None

def long_rate(row, kind):
    p = [q[kind] for q in row['probes'] if q['delay'] in [64,128]]
    trials = sum(x['trials'] for x in p)
    if not trials:
        return None
    return sum(x['hits'] for x in p) / trials

print('Revision primary paired contrasts (postErrors):')
for world in ['swap','falseCue']:
    print(world, fmt([R[s,world,'surpriseOverwrite']['postErrors']-R[s,world,'fixedDecay']['postErrors'] for s in RS]))
print('| World | Rule | Pre errors /12 | Post errors /12 | Boundary wrong | First-three restricted mean | Censored |')
print('|---|---|---:|---:|---:|---:|---:|')
for w in worlds:
    for r in rrules:
        a=[R[s,w,r] for s in RS]
        print('| %s | %s | %.2f | %.2f | %.1f%% | %.2f | %d |' % (w,r,
            mean(x['preErrors'] for x in a),mean(x['postErrors'] for x in a),
            100*mean(x['boundaryWrong'] for x in a),
            mean(x['firstThreeCorrect'] if x['firstThreeCorrect'] is not None else 100-x['boundary'] for x in a),
            sum(x['firstThreeCorrect'] is None for x in a)))
print('Budget primary, K24:')
print('live surprise-fifo',fmt([rate(B[s,24,'surprise']['live'])-rate(B[s,24,'fifo']['live']) for s in BS]))
d=[]
for s in BS:
    x,y=B[s,24,'surprise'],B[s,24,'reservoir']
    vals=[long_rate(x,'rare'),long_rate(y,'rare'),long_rate(x,'routine'),long_rate(y,'routine')]
    if None not in vals:
        d.append((vals[0]-vals[1])-(vals[2]-vals[3]))
print('long rare-vs-routine interaction surprise-reservoir:',fmt(d),'n=',len(d), 'missing=',100-len(d))
print('| K | Rule | Live % | Live routine % | Live rare % | Incidental % | Mean writes | Mean read visits | Mean eviction comparisons |')
print('|---:|---|---:|---:|---:|---:|---:|---:|---:|')
for k in [8,24,64]:
    for r in brules:
        a=[B[s,k,r] for s in BS]
        def avg(field):
            return 100*mean(rate(x[field]) for x in a if rate(x[field]) is not None)
        print('| %d | %s | %.2f | %.2f | %.2f | %.2f | %.1f | %.1f | %.1f |' % (k,r,avg('live'),avg('liveRoutine'),avg('liveRare'),avg('incidental'),
            mean(x['writes'] for x in a),mean(x['readVisits'] for x in a),mean(x['evictionVisits'] for x in a)))
print('| K | Rule | d4 routine / rare | d16 | d64 | d128 |')
print('|---:|---|---:|---:|---:|---:|')
for k in [8,24,64]:
    for r in brules:
        a=[B[s,k,r] for s in BS]
        parts=[]
        for i in range(4):
            vals=[100*mean(rate(x['probes'][i][kind]) for x in a if rate(x['probes'][i][kind]) is not None) for kind in ['routine','rare']]
            parts.append('%.1f / %.1f' % tuple(vals))
        print('| %d | %s | %s |' % (k,r,' | '.join(parts)))
print('Matched budgets', all(x['maxSlots']==x['capacity'] for x in bud))

