import { describe, expect, it } from 'vitest'
import { applyMap, externalMap, fitDelayedComposition, fitDelayedFactor, fixtureMap,
  makeDelayReports, physicalMap, REPORT_BUDGET, runDelayEpisode, truthFor } from './geminiDelay.ts'

describe('delayed actuator attribution', () => {
  it('composes physical drift at the actual past time, then external drift', () => {
    const f = [1, 3, 2, 1] as const
    const t = 20, history = [1, 0, 3, 2, 1]
    const past = applyMap(physicalMap(f), t - 2, history.slice(2))
    expect(applyMap(externalMap(f), t, history)).toBe((past + t) % 4)
    expect(fixtureMap(f)).toEqual([2, 1, 0])
  })
  it('makes active reports exactly identical for source twins and anchors distinguish them', () => {
    for (const [a, b] of [['bodyLag', 'worldLag'], ['bodyDrift', 'worldDrift']] as const) {
      const seed = 45001, fa = truthFor(seed, a), fb = truthFor(seed, b)
      const activeA = makeDelayReports(seed, fa, 'activeOnly')
      const activeB = makeDelayReports(seed, fb, 'activeOnly')
      expect(activeA).toEqual(activeB)
      expect(activeA.length).toBe(REPORT_BUDGET)
      const anchoredA = makeDelayReports(seed, fa, 'anchor')
      const anchoredB = makeDelayReports(seed, fb, 'anchor')
      expect(anchoredA.length).toBe(REPORT_BUDGET)
      expect(anchoredA.slice(0, 64)).toEqual(activeA.slice(0, 64))
      expect(anchoredA.slice(64)).not.toEqual(anchoredB.slice(64))
      const aResult = runDelayEpisode(seed, a, 'activeOnly')
      const bResult = runDelayEpisode(seed, b, 'activeOnly')
      expect(aResult.residualChange).toBe(bResult.residualChange)
      expect(aResult.arms.factor.declaration).toBeNull()
      expect(bResult.arms.factor.declaration).toBeNull()
    }
  })
  it('has factor/composition equivalence, no source attribution from residual/direct, perfect oracle', () => {
    const seed = 45002
    const report = makeDelayReports(seed, truthFor(seed, 'mixed'), 'anchor')
    const f = fitDelayedFactor(report), c = fitDelayedComposition(report)
    expect(Math.max(...f.active.map((v, i) => Math.abs(v - c.active[i])))).toBeLessThan(1e-10)
    expect(Math.max(...f.joint!.map((v, i) => Math.abs(v - c.joint![i])))).toBeLessThan(1e-10)
    const record = runDelayEpisode(seed, 'mixed', 'anchor')
    expect(record.arms.residual.trueBodyMass).toBeNull()
    expect(record.arms.direct.declaration).toBeNull()
    expect(record.arms.oracle.externalHits).toBe(32)
    expect(record.arms.oracle.physicalHits).toBe(32)
    expect(record.arms.oracle.nextPredictionHits).toBe(32)
    expect(record).toEqual(runDelayEpisode(seed, 'mixed', 'anchor'))
  })
})
