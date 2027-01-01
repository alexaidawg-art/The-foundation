import { describe, expect, it } from 'vitest'
import { readFileSync, existsSync } from 'node:fs'
import { BUDGET_SEEDS, CAPACITIES, DELAYS, MEMORY_STEPS, PRACTICE_SEEDS, RETENTION_RULES, REVISION_RULES,
  REVISION_SEEDS, STEPS, WINDOW, WORLDS, PayloadStore, memoryEvidence, revisionEvidence, revisionUpdate,
  runBudget, runRevision, type BudgetRecord, type RevisionRecord } from './geminiMemory'

describe('Gemini #1 silent swap, deterministic evidence', () => {
  it('matches initial location, boundary and identical surprising cue between swap and falseCue', () => {
    for (const seed of PRACTICE_SEEDS) {
      const a = revisionEvidence(seed, 'swap')
      const b = revisionEvidence(seed, 'falseCue')
      const c = revisionEvidence(seed, 'sham')
      expect(a.initial).toBe(b.initial)
      expect(a.boundary).toBe(b.boundary)
      expect(a.cues.slice(0, a.boundary+1)).toEqual(b.cues.slice(0,b.boundary+1))
      expect(a.ties).toEqual(b.ties)
      expect(a.truth[a.boundary]).toBe(-b.truth[b.boundary])
      expect(c.cues[c.boundary]).toBe(c.initial)
      expect(c.truth.every(x => x === c.initial)).toBe(true)
    }
  })
  it('overwrites a conflicting confident cue only in the surprise rule', () => {
    expect(revisionUpdate('surpriseOverwrite', 5, -1)).toBe(-1)
    expect(revisionUpdate('fixedDecay', 5, -1)).toBeGreaterThan(0)
    expect(revisionUpdate('bayes', 0.5, 1)).toBeCloseTo(0.85)
  })
  it('pairs stimuli and replays all practice arms', () => {
    for (const seed of PRACTICE_SEEDS) for (const w of WORLDS) {
      const runs = REVISION_RULES.map(rule => runRevision(seed,w,rule))
      expect(runs.every(r => r.cues === runs[0].cues)).toBe(true)
      for (const r of runs) {
        expect(runRevision(seed,w,r.rule)).toEqual(r)
        expect(r.choices.length).toBe(STEPS)
        expect(r.postErrors).toBeGreaterThanOrEqual(0)
        expect(r.postErrors).toBeLessThanOrEqual(WINDOW)
        expect(r.firstThreeCorrect === null || r.firstThreeCorrect >= 0).toBe(true)
      }
    }
  })
})
describe('Gemini #2 budgeted memory', () => {
  it('all IDs, event ranges and future-exogenous queries are well formed', () => {
    for (const seed of PRACTICE_SEEDS) {
      const e=memoryEvidence(seed)
      expect(e).toEqual(memoryEvidence(seed))
      expect(e.length).toBe(MEMORY_STEPS)
      for (const x of e) {
        if (x.query !== null) expect(DELAYS).toContain(x.id-x.query)
        expect(x.incidental === null || x.incidental < x.id).toBe(true)
        expect(x.payload).toBeGreaterThanOrEqual(0)
        expect(x.payload).toBeLessThan(65536)
      }
    }
  })
  it('bounded FIFO, meaningful LRU and LFU touches, read-only diagnostic', () => {
    const fifo=new PayloadStore(8,'fifo',1), lru=new PayloadStore(8,'lru',1), lfu=new PayloadStore(8,'lfu',1)
    for (let i=0;i<8;i++) for (const m of [fifo,lru,lfu]) m.remember(i,{context:0,signal:0,payload:100+i})
    for (const m of [fifo,lru,lfu]) { expect(m.read(0,8)).toBe(100); expect(m.read(1,8,false)).toBe(101) }
    for (const m of [fifo,lru,lfu]) m.remember(8,{context:0,signal:1,payload:108})
    expect(fifo.read(0,9,false)).toBeNull()
    expect(lru.read(0,9,false)).toBe(100)
    expect(lfu.read(0,9,false)).toBe(100)
    expect(lru.read(1,9,false)).toBeNull()
    expect(lfu.read(1,9,false)).toBeNull()
    expect(lru.readVisits).toBe(1)
  })
  it('predictive retention uses prior visible frequency and retains unexpected token', () => {
    const m = new PayloadStore(8,'surprise',1)
    for(let i=0;i<40;i++) m.remember(i,{context:0,signal:0,payload:i})
    m.remember(40,{context:0,signal:1,payload:567})
    expect(m.read(40,41,false)).toBe(567)
    expect(m.slots.length).toBe(8)
  })
  it('replays every practice policy at every cap and matches query strata', () => {
    for (const seed of PRACTICE_SEEDS) for (const cap of CAPACITIES) {
      const rows=RETENTION_RULES.map(rule => runBudget(seed,cap,rule))
      for(const r of rows) {
        expect(r).toEqual(runBudget(seed,cap,r.rule))
        expect(r.maxSlots).toBe(cap)
        expect(r.finalSlots.length).toBe(cap)
        expect(r.live.trials).toBe(MEMORY_STEPS-128)
        expect(r.live.trials).toBe(r.liveRoutine.trials+r.liveRare.trials)
        expect(r.live.hits).toBe(r.liveRoutine.hits+r.liveRare.hits)
        expect(r.liveRare.trials).toBe(rows[0].liveRare.trials)
        expect(r.probes.every(p=>p.routine.trials+p.rare.trials===MEMORY_STEPS-128)).toBe(true)
      }
    }
  })
})

// The archived held-out manifests are added only after the published preregistration.
// Before that publication, this test file evaluates no held-out seed.
describe('Archived records', () => {
  it('has complete unique arms and exactly replays the first seed of each archived experiment', () => {
    const rev='docs/data/gemini-memory-revision.json'
    const bud='docs/data/gemini-memory-budget.json'
    if (!existsSync(rev) && !existsSync(bud)) return // explicitly preregistered pre-run state
    expect(existsSync(rev)).toBe(true)
    expect(existsSync(bud)).toBe(true)
    const a: RevisionRecord[] = JSON.parse(readFileSync(rev,'utf8'))
    const b: BudgetRecord[] = JSON.parse(readFileSync(bud,'utf8'))
    expect(a.length).toBe(REVISION_SEEDS.length*WORLDS.length*REVISION_RULES.length)
    expect(b.length).toBe(BUDGET_SEEDS.length*CAPACITIES.length*RETENTION_RULES.length)
    const revKeys=new Set(a.map(r=>[r.seed,r.world,r.rule].join('/')))
    const budKeys=new Set(b.map(r=>[r.seed,r.capacity,r.rule].join('/')))
    expect(revKeys.size).toBe(a.length); expect(budKeys.size).toBe(b.length)
    for (const seed of REVISION_SEEDS) for (const w of WORLDS) for(const rule of REVISION_RULES)
      expect(revKeys.has([seed,w,rule].join('/'))).toBe(true)
    for (const seed of BUDGET_SEEDS) for (const cap of CAPACITIES) for(const rule of RETENTION_RULES)
      expect(budKeys.has([seed,cap,rule].join('/'))).toBe(true)
    for (const r of a.filter(r=>r.seed===REVISION_SEEDS[0])) expect(runRevision(r.seed,r.world,r.rule)).toEqual(r)
    for (const r of b.filter(r=>r.seed===BUDGET_SEEDS[0])) expect(runBudget(r.seed,r.capacity,r.rule)).toEqual(r)
  })
})

