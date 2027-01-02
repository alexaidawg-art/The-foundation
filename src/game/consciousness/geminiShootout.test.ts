import { describe, expect, it } from 'vitest'
import { BLOCK, BLOCKS, CHANNELS, PAIRS, makeEarWorld, runEar } from './ear'
import { runSpotlight } from './spotlight'
import { attentionShootout, candidateSet, earShootout, SHOOTOUT_EAR_ARMS, UPDATE_MULTIPLIES, UPDATE_DIVISIONS } from './geminiShootout'

const PRACTICE = 27901
describe('Gemini #10 bounded work comparison', () => {
  it('samples deterministic unique candidate sets, with all candidates in canonical order at full budget', () => {
    for (const cap of [8, 33, 66]) {
      const s = candidateSet(PRACTICE, 20, cap)
      expect(s).toEqual(candidateSet(PRACTICE, 20, cap))
      expect(new Set(s).size).toBe(cap)
      expect(s.every(i => i >= 0 && i < PAIRS.length)).toBe(true)
    }
    expect(candidateSet(PRACTICE, 20, 66)).toEqual(PAIRS.map((_, i) => i))
    expect(() => candidateSet(PRACTICE, 20, 67)).toThrow()
  })
  it('preserves original full-budget Ear policies and scores', () => {
    const world = makeEarWorld(PRACTICE, 'switch')
    for (const arm of ['resource', 'pair-ucb', 'channel-ucb'] as const) {
      const old = runEar(world, arm).summary
      const current = earShootout(PRACTICE, 'switch', arm, 66)
      expect(current.postAccuracy).toBeCloseTo(old.postAccuracy, 12)
      expect(current.postNet).toBeCloseTo(old.postNet, 12)
      expect(current.postChanges).toBe(old.postChanges)
    }
  })
  it('really matches sensing, action and candidate-score budgets, reporting different update/memory costs', () => {
    const rows = SHOOTOUT_EAR_ARMS.map(a => earShootout(PRACTICE, 'switch', a, 8))
    for (const row of rows) {
      expect(row.trials).toBe(BLOCK * BLOCKS)
      expect(row.measuredBits).toBe(2 * row.trials)
      expect(row.actionUpdates).toBe(row.trials)
      expect(row.scoreCalls).toBe(rows[0].scoreCalls)
      expect(row.scoreCalls).toBeLessThanOrEqual((BLOCKS - 1) * 8)
      expect(row.controllerScalars).toBeLessThanOrEqual(PAIRS.length * 6)
    }
    expect(rows[0].controllerScalars).toBe(PAIRS.length * 4 + CHANNELS)
    expect(rows[3].controllerScalars).toBe(PAIRS.length * 6)
    expect(rows[0].expCalls).toBe(rows[0].scoreCalls)
    expect(rows[2].sqrtCalls).toBe(rows[2].scoreCalls * 2)
  })
  it('reproduces the original schema at each budget and uses bounded report history', () => {
    for (const delay of [0, 4, 8]) {
      const old = runSpotlight(PRACTICE, 'schema', {delay})
      const next = attentionShootout(PRACTICE, 'schema-nlms', delay, 20)
      for (const key of ['whole', 'before', 'after', 'end', 'gap'] as const) expect(next[key]).toBeCloseTo(old[key], 12)
      expect(next.historyWindow).toBe(delay + 2)
      expect(next.reportsAvailable).toBe(next.reportsUsed)
    }
  })
  it('caps learning multiplication cost, counts divisions and identical rollout opportunities', () => {
    for (const budget of [20, 65]) {
      const a = attentionShootout(PRACTICE, 'schema-nlms', 4, budget)
      const b = attentionShootout(PRACTICE, 'rls', 4, budget)
      for (const row of [a, b]) {
        expect(row.learningMultiplies).toBe(row.reportsUsed * UPDATE_MULTIPLIES[row.arm])
        expect(row.learningDivisions).toBe(row.reportsUsed * UPDATE_DIVISIONS[row.arm])
        expect(row.learningMultiplies).toBeLessThanOrEqual(budget * row.reportsAvailable)
        expect(Number.isFinite(row.after)).toBe(true)
        expect(row.rolloutDots).toBe(a.rolloutDots)
        expect(row.reportsAvailable).toBe(a.reportsAvailable)
        expect(row.moments).toBe(a.moments)
      }
      if (budget === 20) expect(b.reportsUsed).toBeLessThan(a.reportsUsed)
      else expect(b.reportsUsed).toBe(a.reportsUsed)
    }
  })
})
