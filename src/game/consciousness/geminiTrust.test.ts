import { describe, expect, it } from 'vitest'
import { abstainTrial, reportTrial, reportWorld, hunchTrial, TRUST_SEEDS, CALIBRATION_LEVELS,
  AUDIT_COSTS, HUNCH_LEVELS, REPORT_WORLDS } from './geminiTrust'
import abstainArchive from '../../../docs/data/gemini-abstention.json'
import reportArchive from '../../../docs/data/gemini-dynamic-trust.json'
import hunchArchive from '../../../docs/data/gemini-hunch-gate.json'

describe('Gemini #3: calibrated abstention', () => {
  it('Bayes decisions change at the error-cost boundary without reading the outcome', () => {
    const oracle = abstainTrial(31991).find(r => r.policy === 'bayes')!
    for (let i = 0; i < AUDIT_COSTS.length; i++) {
      expect(oracle.costs[i].perLevel).toEqual(CALIBRATION_LEVELS.map(p => Number(1 - p > AUDIT_COSTS[i])))
      expect(oracle.costs[i].expectedLoss).toBeCloseTo(CALIBRATION_LEVELS.reduce((s, p) => s + Math.min(1-p, AUDIT_COSTS[i]), 0) / CALIBRATION_LEVELS.length, 10)
    }
  })
  it('all evidence-only policies have identical calibrated beliefs', () => {
    const rows = abstainTrial(31992)
    expect(rows[0].estimated).toEqual(rows[1].estimated)
    expect(rows[0].estimated).toEqual(rows[3].estimated)
    expect(rows[0].confidenceBrier).toBe(rows[1].confidenceBrier)
    expect(rows[3].costs.every(c => c.audits === 0)).toBe(true)
  })
  it('replays every held-out seed, arm and sweep', () => {
    expect(TRUST_SEEDS.flatMap(abstainTrial)).toEqual(abstainArchive)
  })
})

describe('Gemini #4: time-varying synthetic source trust', () => {
  it('balances audit access and identity permutation without revealing switch time', () => {
    const a = reportWorld(31991, 'reverse'), b = reportWorld(31991, 'stationary')
    expect(a.changeTime).toBe(b.changeTime)
    expect(a.steps.map(x => x.audit)).toEqual(b.steps.map(x => x.audit))
    expect(a.steps.map(x => x.truth)).toEqual(b.steps.map(x => x.truth))
    for (let i = 0; i < a.steps.length; i += 4) expect(a.steps.slice(i, i + 4).filter(x => x.audit)).toHaveLength(1)
    expect(a.steps.slice(0, a.changeTime)).toEqual(b.steps.slice(0, b.changeTime))
    expect(a.steps[a.changeTime].reliability).toEqual(b.steps[a.changeTime].reliability.map(p => 1-p))
  })
  it('all arms receive exactly the same number of audits', () => {
    const rows = reportTrial(31993, 'reverse')
    expect(rows.every(r => r.audits === 120 && r.postAudits === rows[0].postAudits)).toBe(true)
    expect(rows.every(r => r.recoveryDelay >= 8)).toBe(true)
    expect(rows.every(r => r.before.signAccuracy >= 0 && r.before.signAccuracy <= 1)).toBe(true)
  })
  it('replays every held-out seed, world and report policy', () => {
    expect(TRUST_SEEDS.flatMap(seed => REPORT_WORLDS.flatMap(kind => reportTrial(seed, kind)))).toEqual(reportArchive)
  })
})

describe('Gemini #8: reliability-gated route commitment', () => {
  it('matches cue exposure and the same missing/conflict events for every policy', () => {
    const rows = hunchTrial(31992)
    expect(rows.every(r => r.rows.map(x => x.conflicts).join() === rows[0].rows.map(x => x.conflicts).join())).toBe(true)
    expect(rows.every(r => r.rows.map(x => x.missing).join() === rows[0].rows.map(x => x.missing).join())).toBe(true)
    const oracle = rows.find(r => r.policy === 'bayes')!
    expect(oracle.rows.map(r => Number(r.switches > 0))).toEqual(HUNCH_LEVELS.map(p => Number(4 * (2*p-1) > 1)))
    expect(oracle.rows.every(r => r.loss >= 0 && r.loss <= 5)).toBe(true)
    expect(oracle.rows.every(r => r.avoidableSwitches === 0)).toBe(true)
  })
  it('replays every held-out seed and gate', () => {
    expect(TRUST_SEEDS.flatMap(hunchTrial)).toEqual(hunchArchive)
  })
})
