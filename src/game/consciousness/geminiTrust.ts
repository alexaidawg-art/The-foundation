/** Headless, bounded evidence and search benchmarks. No subjective-state inference. */
import { deriveSeed, seededRandom } from './random.ts'

export const TRUST_SEEDS = Array.from({ length: 100 }, (_, i) => 32001 + i)
export const CALIBRATION_LEVELS = [.52, .60, .70, .80, .90, .98]
export const AUDIT_COSTS = [0, .05, .10, .15, .20, .25, .35, .45, .5]
export const ABSTAIN_POLICIES = ['fixed', 'learned', 'bayes', 'guess'] as const
export type AbstainPolicy = typeof ABSTAIN_POLICIES[number]
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
const clip = (x: number, a = .02, b = .98) => Math.max(a, Math.min(b, x))
function bernoulli(r: () => number, p: number): number { return Number(r() < p) }
export function pairedInterval(a: number[]) {
  const m = mean(a)
  const h = 1.96 * Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1) / a.length)
  return [m, m - h, m + h]
}

type Cue = { level: number; correct: number; sign: number }
function makeEvidence(seed: number, phase: number, count: number, levels: number[]): Cue[] {
  const r = seededRandom(deriveSeed(seed, phase))
  return levels.flatMap((p, level) => Array.from({ length: count }, () =>
    ({ level, correct: bernoulli(r, p), sign: bernoulli(r, .5) })))
}
function fit(training: Cue[], n: number): number[] {
  const correct = Array(n).fill(1) as number[]
  const count = Array(n).fill(2) as number[]
  for (const row of training) { correct[row.level] += row.correct; count[row.level]++ }
  return correct.map((c, i) => c / count[i])
}

/** The information-free decision is whether to audit or guess the predicted sign.
 * Wrong guess loses 1; an audit resolves a hidden binary target for cost c.
 * The Bayes threshold for audit is min(p,1-p)>c. */
export function abstainTrial(seed: number) {
  const training = makeEvidence(seed, 3101, 128, CALIBRATION_LEVELS)
  const exam = makeEvidence(seed, 3102, 256, CALIBRATION_LEVELS)
  const estimated = fit(training, CALIBRATION_LEVELS.length)
  const records = ABSTAIN_POLICIES.map(policy => {
    const probabilities = policy === 'bayes' ? CALIBRATION_LEVELS : estimated
    const confidenceBrier = mean(exam.map(e => (probabilities[e.level] - e.correct) ** 2))
    const calibrationMse = mean(probabilities.map((p, i) => (p - CALIBRATION_LEVELS[i]) ** 2))
    const costs = AUDIT_COSTS.map(c => {
      let loss = 0, audits = 0, errors = 0, expectedLoss = 0, boundaryDisagree = 0
      const perLevel = CALIBRATION_LEVELS.map((truthP, level) => {
        const pred = probabilities[level]
        // Probability that the selected label is correct (can invert a poor learned cue).
        const predictedError = Math.min(pred, 1 - pred)
        const audit = policy !== 'guess' && predictedError > (policy === 'fixed' ? .20 : c)
        const truthError = pred < .5 ? truthP : 1 - truthP
        const oracleAudit = Math.min(truthP, 1 - truthP) > c
        if (audit !== oracleAudit) boundaryDisagree++
        const e = exam.filter(x => x.level === level)
        for (const x of e) {
          if (audit) { audits++; loss += c; expectedLoss += c }
          else {
            const wrong = Number(pred < .5 ? x.correct : !x.correct)
            errors += wrong; loss += wrong; expectedLoss += truthError
          }
        }
        return Number(audit)
      })
      return { c, loss: loss / exam.length, audits: audits / exam.length,
        errors: errors / exam.length, expectedLoss: expectedLoss / exam.length,
        boundaryDisagree: boundaryDisagree / CALIBRATION_LEVELS.length, perLevel }
    })
    return { seed, policy, estimated: probabilities, confidenceBrier, calibrationMse, costs }
  })
  return records
}

export const REPORT_POLICIES = ['cumulative', 'ema', 'window', 'change', 'hmm', 'shuffled'] as const
export type ReportPolicy = typeof REPORT_POLICIES[number]
export const REPORT_WORLDS = ['reverse', 'stationary'] as const
export type ReportWorld = typeof REPORT_WORLDS[number]
const ACCURACY = [.90, .85, .80, .70, .30, .20, .15, .10]
const REPORT_STEPS = 480
type Report = { truth: number; reports: number[]; correct: number[]; reliability: number[]; audit: boolean }
export function reportWorld(seed: number, kind: ReportWorld) {
  const assignment = seededRandom(deriveSeed(seed, 3201))
  const which = [...ACCURACY]
  for (let i = which.length - 1; i > 0; i--) {
    const j = Math.floor(assignment() * (i + 1)); [which[i], which[j]] = [which[j], which[i]]
  }
  const changeTime = 180 + Math.floor(assignment() * 61)
  const truthRng = seededRandom(deriveSeed(seed, 3202))
  const auditRng = seededRandom(deriveSeed(seed, 3203))
  const reportRng = seededRandom(deriveSeed(seed, 3204))
  const auditOffsets = Array.from({ length: REPORT_STEPS / 4 }, () => Math.floor(auditRng() * 4))
  const steps: Report[] = []
  for (let t = 0; t < REPORT_STEPS; t++) {
    const truth = bernoulli(truthRng, .5)
    const reliability = which.map(p => kind === 'reverse' && t >= changeTime ? 1 - p : p)
    const correct = reliability.map(p => bernoulli(reportRng, p))
    const reports = correct.map(c => c ? truth : 1 - truth)
    steps.push({ truth, reports, correct, reliability, audit: t % 4 === auditOffsets[Math.floor(t / 4)] })
  }
  return { changeTime, steps }
}

type ReportState = { total: number; n: number; estimate: number; recent: number[]; surprisal: number; high: number }
function initialState(): ReportState { return { total: 2, n: 4, estimate: .5, recent: [], surprisal: 0, high: .5 } }
function reliabilityUpdate(policy: ReportPolicy, s: ReportState, match: number): boolean {
  let reset = false
  switch (policy) {
    case 'ema': s.estimate = .85 * s.estimate + .15 * match; break
    case 'window':
      s.recent.push(match)
      if (s.recent.length > 16) s.recent.shift()
      s.estimate = (1 + s.recent.reduce((a, b) => a + b, 0)) / (2 + s.recent.length); break
    case 'hmm': {
      // Two latent reliability regimes [.2,.8] with fixed audit-time switch probability.
      // The regime transition prior is not supplied the true change time or accuracy.
      const high = .01 + .98 * s.high
      const likH = match ? .8 : .2, likL = match ? .2 : .8
      s.high = high * likH / (high * likH + (1 - high) * likL)
      s.estimate = .2 + .6 * s.high
      break
    }
    case 'change': {
      // Two-sided cumulative residual score against current estimate; if directional
      // evidence persists, reset pseudo-counts. A single unexpected report cannot reset.
      const residual = match - s.estimate
      const same = Math.sign(residual) === Math.sign(s.surprisal)
      s.surprisal = same ? s.surprisal + residual : residual
      if (Math.abs(s.surprisal) > 2.0 && s.n >= 12) {
        s.n = 4; s.total = 2; s.surprisal = 0; reset = true
      }
      s.n++; s.total += match; s.estimate = s.total / s.n
      break
    }
    default: s.n++; s.total += match; s.estimate = s.total / s.n
  }
  return reset
}
function directionCorrect(p: number, actual: number) { return (p > .5) === (actual > .5) && p !== .5 }
export function reportTrial(seed: number, kind: ReportWorld) {
  const { changeTime, steps } = reportWorld(seed, kind)
  return REPORT_POLICIES.map(policy => {
    const states = ACCURACY.map(initialState)
    const sham = seededRandom(deriveSeed(seed, 3205))
    let resetsBefore = 0, resetsAfter = 0, audits = 0, postAudits = 0
    const scores = steps.map((r, t) => {
      const estimates = states.map(s => policy === 'hmm' && r.audit ? .2 + .6 * (.01 + .98 * s.high) : s.estimate)
      const odds = r.reports.reduce((acc, report, i) => {
        const q = clip(estimates[i]); return acc + (report ? 1 : -1) * Math.log(q / (1 - q))
      }, 0)
      const probability = 1 / (1 + Math.exp(-odds))
      const score = {
        brier: (r.truth - probability) ** 2,
        accuracy: probability === .5 ? .5 : Number(Number(probability > .5) === r.truth),
        sourceBrier: mean(r.correct.map((c, i) => (estimates[i] - c) ** 2)),
        reliabilityMse: mean(r.reliability.map((p, i) => (estimates[i] - p) ** 2)),
        signs: r.reliability.filter((p, i) => directionCorrect(estimates[i], p)).length,
      }
      // Truth is released only after the scored prediction, on common audits.
      if (r.audit) {
        audits++; if (t >= changeTime) postAudits++
        states.forEach((s, i) => {
          const match = policy === 'shuffled' ? bernoulli(sham, .5) : r.correct[i]
          if (reliabilityUpdate(policy, s, match)) {
            if (t < changeTime) resetsBefore++; else resetsAfter++
          }
        })
      }
      return score
    })
    const before = scores.slice(changeTime - 60, changeTime), after = scores.slice(changeTime)
    const late = after.slice(-60), early = after.slice(0, 60)
    const summarize = (rows: typeof scores) => ({
      brier: mean(rows.map(r => r.brier)), accuracy: mean(rows.map(r => r.accuracy)),
      sourceBrier: mean(rows.map(r => r.sourceBrier)), reliabilityMse: mean(rows.map(r => r.reliabilityMse)),
      signAccuracy: mean(rows.map(r => r.signs)) / ACCURACY.length,
    })
    // At least 7 of 8 sign estimates correct for a consecutive 8-step window.
    const delay = after.findIndex((_, i) => i + 8 <= after.length && after.slice(i, i + 8).every(x => x.signs >= 7))
    return { seed, kind, policy, changeTime, audits, postAudits, before: summarize(before),
      early: summarize(early), after: summarize(after), late: summarize(late),
      recovered: delay >= 0, recoveryDelay: delay === -1 ? after.length : delay + 8,
      resetsBefore, resetsAfter }
  })
}

export const HUNCH_LEVELS = [.50, .55, .65, .75, .85, .95]
export const HUNCH_POLICIES = ['stay', 'always-cue', 'fixed', 'learned', 'bayes'] as const
// A persistent arbitrary initial route has already consumed one step. Route switch
// costs 1; choosing a wrong direction costs 4 extra travel steps, same across arms.
const SWITCH_COST = 1, WRONG_COST = 4
type SearchCue = Cue & { available: boolean; hunch: number; target: number }
export function searchEvidence(seed: number, phase: number, count: number): SearchCue[] {
  const r = seededRandom(deriveSeed(seed, phase))
  return HUNCH_LEVELS.flatMap((p, level) => Array.from({ length: count }, () => {
    const target = bernoulli(r, .5), hunch = bernoulli(r, .5)
    const available = r() < .8, correct = bernoulli(r, p)
    return { level, correct, sign: correct ? target : 1 - target, available, target, hunch }
  }))
}
export function hunchTrial(seed: number) {
  const training = searchEvidence(seed, 3301, 256).filter(c => c.available)
  const estimated = fit(training, HUNCH_LEVELS.length)
  const exam = searchEvidence(seed, 3302, 512)
  return HUNCH_POLICIES.map(policy => {
    const probabilities = policy === 'bayes' ? HUNCH_LEVELS : estimated
    const rows = HUNCH_LEVELS.map((p, level) => {
      let loss = 0, expectedLoss = 0, errors = 0, changes = 0, avoidable = 0, conflicts = 0, missing = 0
      const samples = exam.filter(e => e.level === level)
      for (const e of samples) {
        const q = probabilities[level]
        const perceived = q >= .5 ? e.sign : 1 - e.sign
        const conflict = e.available && perceived !== e.hunch
        if (e.available && e.sign !== e.hunch) conflicts++
        if (!e.available) missing++
        const switchRoute = conflict && (policy === 'always-cue' ||
          (policy === 'fixed' && Math.max(q, 1 - q) > .75) ||
          ((policy === 'learned' || policy === 'bayes') &&
           (2 * Math.max(q, 1 - q) - 1) * WRONG_COST > SWITCH_COST))
        const final = switchRoute ? perceived : e.hunch
        const wrong = Number(final !== e.target)
        changes += Number(switchRoute); errors += wrong
        loss += WRONG_COST * wrong + (switchRoute ? SWITCH_COST : 0)
        const actualError = !e.available ? .5 : final === e.sign ? 1 - p : p
        expectedLoss += WRONG_COST * actualError + (switchRoute ? SWITCH_COST : 0)
        if (switchRoute && (!e.available || (2 * p - 1) * WRONG_COST <= SWITCH_COST)) avoidable++
      }
      const n = samples.length
      return { reliability: p, loss: loss / n, expectedLoss: expectedLoss / n, wrong: errors / n,
        switches: changes / n, avoidableSwitches: avoidable / n, conflicts: conflicts / n, missing: missing / n }
    })
    const calibrationBrier = mean(exam.filter(e => e.available).map(e => (probabilities[e.level] - e.correct) ** 2))
    return { seed, policy, estimated: probabilities, calibrationBrier, rows }
  })
}
