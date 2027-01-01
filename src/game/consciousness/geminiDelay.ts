// Finite delayed-actuator attribution. No subjective or mental-state measure.
import { deriveSeed, seededRandom } from './random.ts'

export const DELAYS = [0, 1, 2] as const
export const ROTATIONS = [0, 1, 2, 3] as const
export const DELAY_CONDITIONS = ['intact', 'bodyLag', 'worldLag', 'bodyDrift', 'worldDrift', 'mixed'] as const
export const DELAY_SCHEDULES = ['activeOnly', 'anchor'] as const
export const DELAY_ARMS = ['residual', 'direct', 'factor', 'composition', 'frozen', 'oracle'] as const
export type DelayCondition = typeof DELAY_CONDITIONS[number]
export type DelaySchedule = typeof DELAY_SCHEDULES[number]
export type DelayArm = typeof DELAY_ARMS[number]
export type Dynamics = readonly [bodyLag: number, bodyRate: number, worldLag: number, worldRate: number]
export type TemporalMap = readonly [lag: number, rate: number, offset: number]
export interface TemporalReport {
  readonly mode: 'active' | 'fixture'
  readonly time: number
  readonly commands: readonly number[] // most recent first; index is temporal lag
  readonly observed: number
}
export const REPORT_BUDGET = 80
export const EXAM_COUNT = 32
export const NOISE = .2
export const DECLARE = .8
export const JOINTS: readonly Dynamics[] = DELAYS.flatMap(b => ROTATIONS.flatMap(r =>
  DELAYS.flatMap(w => ROTATIONS.map(v => [b, r, w, v] as const))))
const BODY_MAPS: readonly TemporalMap[] = DELAYS.flatMap(l =>
  ROTATIONS.map(r => [l, r, 0] as const))
const ACTIVE_MAPS: readonly TemporalMap[] = [0, 1, 2, 3, 4].flatMap(l =>
  ROTATIONS.flatMap(r => ROTATIONS.map(o => [l, r, o] as const)))
const RESIDUAL_MAPS: readonly TemporalMap[] = ROTATIONS.map(o => [0, 0, o] as const)
const identity: Dynamics = [0, 0, 0, 0]
const mod = (x: number) => ((x % 4) + 4) % 4
const sameMap = (a: TemporalMap, b: TemporalMap) => a.every((x, i) => x === b[i])
const key = (d: Dynamics) => d.join(',')
const mapIndex = (maps: readonly TemporalMap[], m: TemporalMap) => maps.findIndex(x => sameMap(x, m))
const point = (n: number, i: number) => Array.from({ length: n }, (_, j) => Number(i === j))
const normalize = (a: readonly number[]) => {
  const sum = a.reduce((s, p) => s + p, 0)
  if (!(sum > 0)) throw new Error('Empty probability mass')
  return a.map(p => p / sum)
}
export const physicalMap = (f: Dynamics): TemporalMap => [f[0], f[1], 0]
export const fixtureMap = (f: Dynamics): TemporalMap => [f[2], f[3], 0]
// Physical motion at t-w carries its own drift rate at t-w, not t.
export const externalMap = (f: Dynamics): TemporalMap => [f[0] + f[2], mod(f[1] + f[3]), mod(-f[1] * f[2])]
export const applyMap = (m: TemporalMap, time: number, commands: readonly number[]) =>
  mod(commands[m[0]] + m[1] * time + m[2])
export function truthFor(seed: number, condition: DelayCondition): Dynamics {
  const random = seededRandom(deriveSeed(seed, 840))
  const lag = 1 + Math.floor(random() * 2), rate = 1 + Math.floor(random() * 3)
  const otherRate = 1 + Math.floor(random() * 3)
  const mixedLag = 1 + Math.floor(random() * 2)
  switch (condition) {
    case 'intact': return identity
    case 'bodyLag': return [lag, 0, 0, 0]
    case 'worldLag': return [0, 0, lag, 0]
    case 'bodyDrift': return [0, rate, 0, 0]
    case 'worldDrift': return [0, 0, 0, rate]
    case 'mixed': return [lag, rate, mixedLag, otherRate]
  }
}
function commandsFor(seed: number, stream: number, count: number): number[] {
  const rand = seededRandom(deriveSeed(seed, stream))
  return Array.from({ length: count + 4 }, () => Math.floor(rand() * 4))
}
function history(commands: readonly number[], t: number): number[] {
  return Array.from({ length: 5 }, (_, d) => commands[t - d])
}
function observation(seed: number, t: number, mode: TemporalReport['mode'],
                     commands: readonly number[], map: TemporalMap, stream: number): TemporalReport {
  const rand = seededRandom(deriveSeed(seed, stream, t))
  const input = history(commands, t)
  const error = rand() < NOISE ? 1 + Math.floor(rand() * 3) : 0
  return { mode, time: t, commands: input, observed: mod(applyMap(map, t, input) + error) }
}
export function makeDelayReports(seed: number, truth: Dynamics, schedule: DelaySchedule): TemporalReport[] {
  const active = commandsFor(seed, 841, REPORT_BUDGET)
  const fixture = commandsFor(seed, 842, REPORT_BUDGET)
  const n = schedule === 'activeOnly' ? REPORT_BUDGET : 64
  const reports: TemporalReport[] = []
  for (let t = 4; t < n + 4; t++)
    reports.push(observation(seed, t, 'active', active, externalMap(truth), 843))
  for (let t = 4; t < REPORT_BUDGET - n + 4; t++)
    reports.push(observation(seed, t, 'fixture', fixture, fixtureMap(truth), 844))
  return reports
}
function prob(report: TemporalReport, map: TemporalMap): number {
  return report.observed === applyMap(map, report.time, report.commands) ? 1 - NOISE : NOISE / 3
}
function likelihood(reports: readonly TemporalReport[], maps: readonly TemporalMap[], mode: TemporalReport['mode']) {
  return normalize(maps.map(map => reports.reduce((p, r) => p * (r.mode === mode ? prob(r, map) : 1), 1)))
}
function marginal(maps: readonly TemporalMap[], joint: readonly number[], transform: (f: Dynamics) => TemporalMap) {
  const out = maps.map(() => 0)
  JOINTS.forEach((f, i) => { out[mapIndex(maps, transform(f))] += joint[i] })
  return out
}
interface Belief {
  readonly activeMaps: readonly TemporalMap[]
  readonly active: readonly number[]
  readonly body: readonly number[] | null
  readonly joint: readonly number[] | null
}
function jointBelief(joint: readonly number[]): Belief {
  return { activeMaps: ACTIVE_MAPS, active: marginal(ACTIVE_MAPS, joint, externalMap),
    body: marginal(BODY_MAPS, joint, physicalMap), joint }
}
export function fitDelayedFactor(reports: readonly TemporalReport[]): Belief {
  const post = normalize(JOINTS.map(f => reports.reduce((s, r) =>
    s * prob(r, r.mode === 'active' ? externalMap(f) : fixtureMap(f)), 1)))
  return jointBelief(post)
}
export function fitDelayedComposition(reports: readonly TemporalReport[]): Belief {
  const active = likelihood(reports, ACTIVE_MAPS, 'active')
  const fixture = likelihood(reports, BODY_MAPS, 'fixture')
  return jointBelief(normalize(JOINTS.map(f =>
    active[mapIndex(ACTIVE_MAPS, externalMap(f))] * fixture[mapIndex(BODY_MAPS, fixtureMap(f))])))
}
function directBelief(reports: readonly TemporalReport[], maps: readonly TemporalMap[]): Belief {
  return { activeMaps: maps, active: likelihood(reports, maps, 'active'), body: null, joint: null }
}
function known(f: Dynamics): Belief {
  return jointBelief(point(JOINTS.length, JOINTS.findIndex(x => key(x) === key(f))))
}
export function residualChange(reports: readonly TemporalReport[]): boolean {
  const active = reports.filter(r => r.mode === 'active')
  return active.filter(r => r.observed !== r.commands[0]).length / active.length >= .35
}
function pick(p: readonly number[], seed: number): number {
  const max = Math.max(...p)
  const ties = p.flatMap((v, i) => max - v <= 1e-12 ? [i] : [])
  return ties[Math.floor(seededRandom(seed)() * ties.length)]
}
function targetHit(map: TemporalMap, truthMap: TemporalMap, commandTime: number, target: readonly number[]) {
  const expectedArrival = commandTime + map[0], actualArrival = commandTime + truthMap[0]
  const command = mod(target[map[0]] - map[1] * expectedArrival - map[2])
  return Number(mod(command + truthMap[1] * actualArrival + truthMap[2]) === target[truthMap[0]])
}
interface ArmScore {
  readonly nextPredictionHits: number
  readonly nextPredictionBrier: number
  readonly externalHits: number
  readonly physicalHits: number | null
  readonly trueBodyMass: number | null
  readonly bodyBrier: number | null
  readonly trueJointMass: number | null
  readonly declaration: number | null
  readonly confidence: number | null
  readonly bodyConfidence: number | null
  readonly bodyDeclaration: number | null
}
export interface DelayRecord {
  readonly seed: number
  readonly condition: DelayCondition
  readonly schedule: DelaySchedule
  readonly truth: Dynamics
  readonly truthIndex: number
  readonly truthBodyIndex: number
  readonly reportCount: number
  readonly residualChange: boolean
  readonly arms: Readonly<Record<DelayArm, ArmScore>>
}
function scoreBelief(seed: number, truth: Dynamics, belief: Belief): ArmScore {
  const nextCommands = commandsFor(seed, 845, EXAM_COUNT + 100)
  const targetRandom = seededRandom(deriveSeed(seed, 846))
  let nextPredictionHits = 0, nextPredictionBrier = 0, externalHits = 0
  let physicalHits = belief.body ? 0 : null
  const active = externalMap(truth), physical = physicalMap(truth)
  const prediction = belief.activeMaps[pick(belief.active, deriveSeed(seed, 847))]
  const body = belief.body ? BODY_MAPS[pick(belief.body, deriveSeed(seed, 848))] : null
  // Held-out sensor stream; time far beyond training phase and no feedback.
  for (let t = 100; t < 100 + EXAM_COUNT; t++) {
    const input = history(nextCommands, t)
    const expected = applyMap(active, t, input)
    nextPredictionHits += Number(applyMap(prediction, t, input) === expected)
    // Proper multiclass Brier score against a noisy held-out observation, not a self-report.
    const observed = observation(seed, t, 'active', nextCommands, active, 849).observed
    const pred = [0, 0, 0, 0]
    belief.activeMaps.forEach((m, i) => {
      const out = applyMap(m, t, input)
      ROTATIONS.forEach(d => { pred[d] += belief.active[i] * (d === out ? 1 - NOISE : NOISE / 3) })
    })
    nextPredictionBrier += pred.reduce((sum, p, d) => sum + (p - Number(d === observed)) ** 2, 0)
    const targets = Array.from({ length: 5 }, () => Math.floor(targetRandom() * 4))
    externalHits += targetHit(prediction, active, t, targets)
    if (physicalHits !== null && body) physicalHits += targetHit(body, physical, t, targets)
  }
  const trueBody = mapIndex(BODY_MAPS, physical)
  const trueIndex = JOINTS.findIndex(x => key(x) === key(truth))
  const confidence = belief.joint ? Math.max(...belief.joint) : null
  const bodyConfidence = belief.body ? Math.max(...belief.body) : null
  return { nextPredictionHits, nextPredictionBrier: nextPredictionBrier / EXAM_COUNT, externalHits, physicalHits,
    trueBodyMass: belief.body?.[trueBody] ?? null,
    bodyBrier: belief.body ? belief.body.reduce((s, x, i) => s + (x - Number(i === trueBody)) ** 2, 0) : null,
    trueJointMass: belief.joint?.[trueIndex] ?? null,
    declaration: belief.joint && confidence !== null && confidence >= DECLARE
      ? pick(belief.joint, deriveSeed(seed, 850)) : null,
    confidence, bodyConfidence,
    bodyDeclaration: belief.body && bodyConfidence !== null && bodyConfidence >= DECLARE
      ? pick(belief.body, deriveSeed(seed, 848)) : null }
}
export function runDelayEpisode(seed: number, condition: DelayCondition, schedule: DelaySchedule): DelayRecord {
  const truth = truthFor(seed, condition)
  const reports = makeDelayReports(seed, truth, schedule)
  const fits: Record<DelayArm, Belief> = {
    residual: directBelief(reports, RESIDUAL_MAPS), direct: directBelief(reports, ACTIVE_MAPS),
    factor: fitDelayedFactor(reports), composition: fitDelayedComposition(reports),
    frozen: known(identity), oracle: known(truth),
  }
  return { seed, condition, schedule, truth,
    truthIndex: JOINTS.findIndex(x => key(x) === key(truth)),
    truthBodyIndex: mapIndex(BODY_MAPS, physicalMap(truth)),
    reportCount: reports.length,
    residualChange: residualChange(reports),
    arms: Object.fromEntries(DELAY_ARMS.map(a => [a, scoreBelief(seed, truth, fits[a])])) as Record<DelayArm, ArmScore> }
}
export const DELAY_FIRST_SEED = 46001
export const DELAY_SEED_COUNT = 96
export function runDelayExperiment(): DelayRecord[] {
  return Array.from({ length: DELAY_SEED_COUNT }, (_, i) => DELAY_FIRST_SEED + i).flatMap(seed =>
    DELAY_CONDITIONS.flatMap(c => DELAY_SCHEDULES.map(s => runDelayEpisode(seed, c, s))))
}
