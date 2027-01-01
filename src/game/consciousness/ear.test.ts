import { describe, expect, it } from 'vitest'
import { acquire, BLOCK, BLOCKS, CHANGE_COST, CHANNELS, EarActions, makeEarWorld, NOISE, PAIRS,
  runEar, runEarFamily, SELECTORS, SENSING_COST, shuffleBlockCredit } from './ear'

describe('HC-21 Ear acquisition protocol', () => {
  it('defines exactly 66 unordered, distinct pairs', () => {
    expect(PAIRS).toHaveLength(66)
    expect(new Set(PAIRS.map(p => p.join(','))).size).toBe(66)
    expect(PAIRS.every(([a, b]) => a < b && b < CHANNELS)).toBe(true)
  })
  it('uses identical world randomness and a disjoint, hidden switch', () => {
    const a = makeEarWorld(20001, 'switch')
    const b = makeEarWorld(20001, 'stationary')
    const c = makeEarWorld(20001, 'uninformative')
    expect(a.boundary).toBeGreaterThanOrEqual(180)
    expect(a.boundary).toBeLessThanOrEqual(220)
    expect(PAIRS[a.before].some(ch => PAIRS[a.after].includes(ch))).toBe(false)
    expect(a.target).toEqual(b.target)
    expect(a.target).toEqual(c.target)
    expect(a.raw.slice(0, a.boundary * BLOCK)).toEqual(b.raw.slice(0, a.boundary * BLOCK))
    expect(makeEarWorld(20001, 'switch')).toEqual(a)
    expect(makeEarWorld(20002, 'switch').boundary).not.toBe(a.boundary)
    const mismatch = (start: number, end: number, pair: number) => {
      let n = 0
      for (let t = start; t < end; t++) {
        const x = acquire(a.raw[t], pair)
        n += Number(((x >>> 1) ^ (x & 1)) !== a.target[t])
      }
      return n / (end - start)
    }
    expect(mismatch(0, a.boundary * BLOCK, a.before)).toBeCloseTo(NOISE, 2)
    expect(mismatch(a.boundary * BLOCK, a.raw.length, a.after)).toBeCloseTo(NOISE, 2)
    expect(mismatch(0, a.boundary * BLOCK, a.after)).toBeCloseTo(0.5, 1)
    expect(mismatch(a.boundary * BLOCK, a.raw.length, a.before)).toBeCloseTo(0.5, 1)
    for (let ch = 0; ch < CHANNELS; ch++) {
      const marginal = a.raw.reduce((sum, mask) => sum + ((mask >>> ch) & 1), 0) / a.raw.length
      const accuracy = a.raw.reduce((sum, mask, t) => sum + Number(((mask >>> ch) & 1) === a.target[t]), 0) / a.raw.length
      expect(marginal).toBeCloseTo(0.5, 1)
      expect(accuracy).toBeCloseTo(0.5, 1)
    }
  })
  it('uses only two requested channels and retains per-pair causal feedback', () => {
    expect(acquire((1 << 1) | (1 << 8), 0)).toBe(1)
    expect(acquire((1 << 1) | (1 << 11), 0)).toBe(1)
    const learner = new EarActions()
    learner.learn(0, 1, 0, false)
    expect(learner.estimates[1]).toBeGreaterThan(0.5)
    expect(learner.decide(0, 1, 0.9, 0.1)).toBe(1)
    expect(learner.decide(1, 1, 0.9, 0.1)).toBe(0)
    learner.learn(1, 1, 1, false)
    expect(learner.decide(1, 1, 0.9, 0.9)).toBe(0)
    expect(learner.decide(0, 1, 0.9, 0.1)).toBe(1)
  })
  it('shuffles donor scores within fixed epochs without crossing the phase boundary', () => {
    const sequence = Array.from({ length: 23 }, (_, i) => i)
    const shuffled = shuffleBlockCredit(sequence, 20001, 11)
    expect(shuffled).not.toEqual(sequence)
    expect(shuffleBlockCredit(sequence, 20001, 11)).toEqual(shuffled)
    for (const [start, end] of [[0, 8], [8, 11], [11, 19], [19, 23]]) {
      expect(shuffled.slice(start, end).sort((a, b) => a - b)).toEqual(sequence.slice(start, end))
    }
  })
  it('preserves trial and sensing budgets, costs, and exactly matched blind-yoked changes', () => {
    const family = runEarFamily(20001, 'switch')
    const resource = family.find(r => r.summary.selector === 'resource')!
    const frozen = family.find(r => r.summary.selector === 'frozen')!
    const fixed = family.find(r => r.summary.selector === 'fixed')!
    const yoked = family.find(r => r.summary.selector === 'blind-yoked')!
    expect(family.map(r => r.summary.selector)).toEqual(SELECTORS)
    expect(frozen.blocks.slice(0, frozen.summary.boundary)).toEqual(resource.blocks.slice(0, frozen.summary.boundary))
    expect(new Set(frozen.blocks.slice(frozen.summary.boundary - 1).map(x => x.pair)).size).toBe(1)
    expect(new Set(fixed.blocks.map(x => x.pair)).size).toBe(1)
    expect(yoked.blocks.map(r => r.changed)).toEqual(resource.blocks.map(r => r.changed))
    for (const run of family) {
      expect(run.blocks).toHaveLength(BLOCKS)
      expect(run.blocks.every((r, i) => r.block === i && r.hits >= 0 && r.hits <= BLOCK)).toBe(true)
      expect(run.blocks.every(r => r.net === r.hits - 2 * BLOCK * SENSING_COST - Number(r.changed) * CHANGE_COST)).toBe(true)
      expect(run.summary.postAccuracy).toBeGreaterThanOrEqual(0)
      expect(run.summary.postAccuracy).toBeLessThanOrEqual(1)
    }
  })
  it('has a privileged working oracle, chance uninformative worlds and valid donor input', () => {
    const world = makeEarWorld(20003, 'switch')
    const oracle = runEar(world, 'oracle')
    expect(oracle.summary.postAccuracy).toBeGreaterThan(0.9)
    expect(oracle.summary.postOccupancy).toBe(1)
    expect(runEar(makeEarWorld(20003, 'uninformative'), 'oracle').summary.postAccuracy).toBeCloseTo(0.5, 1)
    expect(() => runEar(world, 'shuffled')).toThrow()
    expect(() => runEar(world, 'blind-yoked')).toThrow()
  })
})
