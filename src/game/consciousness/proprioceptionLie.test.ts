import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ARMS, CONDITIONS, DIRECTIONS, EXAM_TARGETS, MODES, REPORT_BUDGET, SCHEDULES, TRIPLES,
  conditionFactors, fitComposition, fitFactor, fitIndependent, makeReports, runProprioceptionEpisode,
  transform, type Factors, type Report } from './proprioceptionLie'

describe('Proprioception Lie', () => {
  it('rotates all four measurement paths without confusing physical and external frames', () => {
    expect(MODES.map(mode => transform([1, 2, 3], mode))).toEqual([3, 0, 2, 3])
    expect(MODES.map(mode => transform([3, 3, 3], mode))).toEqual([2, 2, 3, 3])
  })

  it('shares evidence and preserves the exact active observational twin on practice seeds', () => {
    for (const seed of [1, 2, 3, 7]) {
      const body = conditionFactors(seed, 'body'), both = conditionFactors(seed, 'bothReports')
      const active = makeReports(seed, body, 'activeOnly')
      expect(makeReports(seed, both, 'activeOnly')).toEqual(active)
      for (const schedule of SCHEDULES) {
        const reports = makeReports(seed, body, schedule)
        expect(reports).toHaveLength(REPORT_BUDGET)
        expect(reports.slice(0, 20)).toEqual(active.slice(0, 20))
      }
      expect(makeReports(seed, body, 'anchorBoth').slice(20).map(r => r.mode))
        .toEqual(['passiveP', 'passiveP', 'passiveW', 'passiveW'])
    }
  })

  it('cannot identify the body using active reports alone, for all latent triples', () => {
    for (const truth of TRIPLES) {
      const belief = fitFactor(makeReports(11, truth, 'activeOnly'))
      for (const mass of belief.body) expect(mass).toBeCloseTo(0.25, 12)
      expect(Math.max(...belief.joint!)).toBeLessThanOrEqual(0.25 + 1e-12)
    }
  })

  it('can disambiguate a body change from both-report rotation with an independent fixture', () => {
    const active = makeReports(9, [1, 0, 0], 'activeOnly')
    const fixture = DIRECTIONS.map(command => ({ mode: 'passiveP', command, observed: command }) as const)
    const factor = fitFactor([...active, ...fixture])
    expect(factor.body[1]).toBeGreaterThan(0.99)
    expect(factor.passiveGrid[0]).toBeGreaterThan(0.9)
    expect(fitIndependent([...active, ...fixture]).passiveGrid).toEqual([0.25, 0.25, 0.25, 0.25])
    const dualFixture = DIRECTIONS.map(command => ({
      mode: 'passiveP', command, observed: (command + 1) % 4 as 0 | 1 | 2 | 3,
    }) as const)
    expect(fitFactor([...active, ...dualFixture]).body[0]).toBeGreaterThan(0.99)
  })

  it('predicts a held-out mapping only through consistency, not extra observations', () => {
    const truth: Factors = [2, 3, 1]
    const reports: Report[] = []
    for (const command of DIRECTIONS) {
      for (const mode of ['activeP', 'activeW', 'passiveP'] as const) reports.push({
        mode, command, observed: (command + transform(truth, mode)) % 4 as 0 | 1 | 2 | 3,
      })
    }
    expect(fitFactor(reports).passiveGrid[1]).toBeGreaterThan(0.99)
    expect(fitIndependent(reports).passiveGrid[1]).toBe(0.25)
  })

  it('joint and ordinary composition readout are equivalent over practice conditions', () => {
    for (const seed of [1, 2, 3, 4, 77]) for (const condition of CONDITIONS) for (const schedule of SCHEDULES) {
      const reports = makeReports(seed, conditionFactors(seed, condition), schedule)
      const a = fitFactor(reports), b = fitComposition(reports)
      for (const field of ['body', 'activeGrid', 'passiveGrid', 'joint'] as const) {
        a[field]!.forEach((v, i) => expect(v).toBeCloseTo(b[field]![i], 12))
      }
    }
  })

  it('replays deterministically, gives oracle full hits, and keeps every score bounded', () => {
    for (const schedule of SCHEDULES) for (const condition of CONDITIONS) {
      const a = runProprioceptionEpisode(1234, condition, schedule)
      expect(a).toEqual(runProprioceptionEpisode(1234, condition, schedule))
      expect(a.arms.oracle.bodyHits).toBe(EXAM_TARGETS)
      expect(a.arms.oracle.gridHits).toBe(EXAM_TARGETS)
      for (const arm of ARMS) {
        for (const k of ['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue'] as const) {
          const p = a.arms[arm][k]
          if (p !== null) {
            expect(p).toBeGreaterThanOrEqual(0)
            expect(p).toBeLessThanOrEqual(1 + 1e-12)
          }
        }
      }
      if (schedule === 'activeOnly') expect(a.arms.factor.declaration).toBeNull()
    }
  })
})

// Reconstruct every archived episode from its seed; the recording format is
// intentionally compact but includes explicit column labels.
describe('Proprioception Lie recorded cohort', () => {
  it('replays the full preregistered corpus and matches the two composition implementations', () => {
    const fields = ['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue', 'declaration',
      'bodyChoice', 'gridChoice', 'bodyHits', 'gridHits'] as const
    let count = 0
    for (const schedule of SCHEDULES) {
      const archive = JSON.parse(readFileSync('docs/data/proprioception-' + schedule + '.json', 'utf8'))
      expect(archive.protocol).toBe('proprioception-lie-v1')
      expect(archive.schedule).toBe(schedule)
      expect(archive.rowFields).toEqual(['seed', 'condition', 'truth_BPW', 'reportCount', ...ARMS])
      expect(archive.armFields).toEqual(fields)
      const expected = []
      for (let seed = 16001; seed <= 16128; seed++) for (const condition of CONDITIONS) {
        const e = runProprioceptionEpisode(seed, condition, schedule)
        expected.push([seed, condition, e.truth, e.reportCount,
          ...ARMS.map(arm => fields.map(field => e.arms[arm][field]))])
        for (const k of ['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue'] as const) {
          expect(e.arms.factor[k]).toBeCloseTo(e.arms.composition[k]!, 12)
        }
        for (const k of ['declaration', 'bodyChoice', 'gridChoice', 'bodyHits', 'gridHits'] as const) {
          expect(e.arms.factor[k]).toEqual(e.arms.composition[k])
        }
        if (schedule === 'activeOnly') {
          expect(e.arms.factor.bodyTrue).toBeCloseTo(0.25, 12)
          expect(e.arms.factor.declaration).toBeNull()
        }
        count++
      }
      expect(archive.rows).toEqual(expected)
    }
    expect(count).toBe(1920)
  })
})
