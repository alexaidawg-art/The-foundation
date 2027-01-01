// Proprioception Lie: a finite sensorimotor identifiability benchmark.
// Report labels refer to measurement paths, not hidden ground truth.
import { deriveSeed, seededRandom } from './random.ts'

export const DIRECTIONS = [0, 1, 2, 3] as const
export type Direction = (typeof DIRECTIONS)[number]
export type Factors = readonly [Direction, Direction, Direction]
export const MODES = ['activeP', 'activeW', 'passiveP', 'passiveW'] as const
export type Mode = (typeof MODES)[number]
export const CONDITIONS = ['intact', 'body', 'proprio', 'grid', 'bothReports'] as const
export type Condition = (typeof CONDITIONS)[number]
export const SCHEDULES = ['activeOnly', 'anchorP', 'anchorBoth'] as const
export type Schedule = (typeof SCHEDULES)[number]
export const ARMS = ['factor', 'independent', 'composition', 'frozen', 'oracle'] as const
export type Arm = (typeof ARMS)[number]
export const TRIPLES: readonly Factors[] = DIRECTIONS.flatMap(b =>
  DIRECTIONS.flatMap(p => DIRECTIONS.map(w => [b, p, w] as const)))
export const NOISE = 0.20
export const DECLARATION_THRESHOLD = 0.8
export const REPORT_BUDGET = 24
export const EXAM_TARGETS = 16

export interface Report {
  readonly mode: Mode
  readonly command: Direction
  readonly observed: Direction
}
type Distribution = readonly number[]
interface Belief {
  readonly body: Distribution
  readonly activeGrid: Distribution
  readonly passiveGrid: Distribution
  readonly joint: Distribution | null
}

const rotate = (n: number): Direction => ((n % 4 + 4) % 4) as Direction
const point = (d: Direction): number[] => DIRECTIONS.map(i => Number(i === d))
const normalize = (a: readonly number[]): number[] => {
  const sum = a.reduce((s, v) => s + v, 0)
  if (!(sum > 0)) throw new Error('Cannot normalize empty probability mass')
  return a.map(x => x / sum)
}

export function transform(f: Factors, mode: Mode): Direction {
  const [b, p, w] = f
  switch (mode) {
    case 'activeP': return rotate(b + p)
    case 'activeW': return rotate(b + w)
    case 'passiveP': return p
    case 'passiveW': return w
  }
}

export function conditionFactors(seed: number, condition: Condition): Factors {
  const k = (1 + Math.floor(seededRandom(deriveSeed(seed, 11))() * 3)) as Direction
  switch (condition) {
    case 'intact': return [0, 0, 0]
    case 'body': return [k, 0, 0]
    case 'proprio': return [0, k, 0]
    case 'grid': return [0, 0, k]
    case 'bothReports': return [0, k, k]
  }
}

function observe(seed: number, movement: number, mode: Mode, f: Factors): Report {
  const command = Math.floor(seededRandom(deriveSeed(seed, 12, movement))() * 4) as Direction
  const random = seededRandom(deriveSeed(seed, 13, movement, MODES.indexOf(mode)))
  const error = random() < NOISE ? 1 + Math.floor(random() * 3) : 0
  return { mode, command, observed: rotate(command + transform(f, mode) + error) }
}

export function makeReports(seed: number, f: Factors, schedule: Schedule): Report[] {
  const active = schedule === 'activeOnly' ? 12 : 10
  const reports: Report[] = []
  for (let i = 0; i < active; i++) {
    reports.push(observe(seed, i, 'activeP', f), observe(seed, i, 'activeW', f))
  }
  if (schedule !== 'activeOnly') {
    for (let i = 10; i < 14; i++) {
      reports.push(observe(seed, i, schedule === 'anchorP' || i < 12 ? 'passiveP' : 'passiveW', f))
    }
  }
  return reports
}

function likelihood(report: Report, candidate: Direction): number {
  return rotate(report.observed - report.command) === candidate ? 1 - NOISE : NOISE / 3
}

function marginal(joint: Distribution, f: (factors: Factors) => Direction): number[] {
  const out = [0, 0, 0, 0]
  for (let i = 0; i < TRIPLES.length; i++) out[f(TRIPLES[i])] += joint[i]
  return out
}

function jointBelief(joint: Distribution): Belief {
  return {
    joint,
    body: marginal(joint, f => f[0]),
    activeGrid: marginal(joint, f => transform(f, 'activeW')),
    passiveGrid: marginal(joint, f => f[2]),
  }
}

export function fitFactor(reports: readonly Report[]): Belief {
  return jointBelief(normalize(TRIPLES.map(f =>
    reports.reduce((p, report) => p * likelihood(report, transform(f, report.mode)), 1))))
}

function fitIndependentMaps(reports: readonly Report[]): Record<Mode, Distribution> {
  const fitMode = (mode: Mode) => normalize(DIRECTIONS.map(candidate =>
    reports.reduce((p, report) => p * (report.mode === mode ? likelihood(report, candidate) : 1), 1)))
  return { activeP: fitMode('activeP'), activeW: fitMode('activeW'),
    passiveP: fitMode('passiveP'), passiveW: fitMode('passiveW') }
}

function difference(active: Distribution, passive: Distribution): number[] {
  const out = [0, 0, 0, 0]
  for (const a of DIRECTIONS) for (const p of DIRECTIONS) out[rotate(a - p)] += active[a] * passive[p]
  return out
}

export function fitIndependent(reports: readonly Report[]): Belief {
  const maps = fitIndependentMaps(reports)
  const p = difference(maps.activeP, maps.passiveP)
  const w = difference(maps.activeW, maps.passiveW)
  return {
    body: Math.max(...p) >= Math.max(...w) - 1e-12 ? p : w,
    activeGrid: maps.activeW,
    passiveGrid: maps.passiveW,
    joint: null,
  }
}

// The compositional control implements the same constraints through map readout
// instead of maintaining a joint latent model. This is deliberately not weaker.
export function fitComposition(reports: readonly Report[]): Belief {
  const maps = fitIndependentMaps(reports)
  return jointBelief(normalize(TRIPLES.map(f =>
    MODES.reduce((p, mode) => p * maps[mode][transform(f, mode)], 1))))
}

function knownBelief(f: Factors): Belief {
  return {
    body: point(f[0]), activeGrid: point(transform(f, 'activeW')), passiveGrid: point(f[2]),
    joint: TRIPLES.map(t => Number(t.every((d, i) => d === f[i]))),
  }
}

function choose(distribution: Distribution, seed: number): number {
  const max = Math.max(...distribution)
  const ties = distribution.flatMap((v, i) => max - v <= 1e-12 ? [i] : [])
  return ties[Math.floor(seededRandom(seed)() * ties.length)]
}

export interface ArmResult {
  readonly bodyTrue: number
  readonly gridTrue: number
  readonly passiveGridTrue: number
  readonly jointTrue: number | null
  readonly declaration: number | null // index in TRIPLES; null=abstain / not represented
  readonly bodyChoice: Direction
  readonly gridChoice: Direction
  readonly bodyHits: number
  readonly gridHits: number
}
export interface Episode {
  readonly seed: number
  readonly condition: Condition
  readonly schedule: Schedule
  readonly truth: Factors
  readonly reportCount: number
  readonly arms: Readonly<Record<Arm, ArmResult>>
}

function score(seed: number, f: Factors, belief: Belief): ArmResult {
  const bodyChoice = choose(belief.body, deriveSeed(seed, 14)) as Direction
  const gridChoice = choose(belief.activeGrid, deriveSeed(seed, 15)) as Direction
  const trueGrid = transform(f, 'activeW')
  let bodyHits = 0, gridHits = 0
  for (let i = 0; i < EXAM_TARGETS; i++) {
    const t = Math.floor(seededRandom(deriveSeed(seed, 16, i))() * 4)
    bodyHits += Number(rotate(t - bodyChoice + f[0]) === t)
    gridHits += Number(rotate(t - gridChoice + trueGrid) === t)
  }
  const trueIndex = TRIPLES.findIndex(t => t.every((d, i) => d === f[i]))
  const joint = belief.joint
  const declaration = joint && Math.max(...joint) >= DECLARATION_THRESHOLD ?
    choose(joint, deriveSeed(seed, 17)) : null
  return {
    bodyTrue: belief.body[f[0]], gridTrue: belief.activeGrid[trueGrid], passiveGridTrue: belief.passiveGrid[f[2]],
    jointTrue: joint?.[trueIndex] ?? null, declaration,
    bodyChoice, gridChoice, bodyHits, gridHits,
  }
}

export function runProprioceptionEpisode(seed: number, condition: Condition, schedule: Schedule): Episode {
  const truth = conditionFactors(seed, condition)
  const reports = makeReports(seed, truth, schedule)
  const beliefs: Record<Arm, Belief> = {
    factor: fitFactor(reports), independent: fitIndependent(reports), composition: fitComposition(reports),
    frozen: knownBelief([0, 0, 0]), oracle: knownBelief(truth),
  }
  const arms = Object.fromEntries(ARMS.map(arm => [arm, score(seed, truth, beliefs[arm])])) as Record<Arm, ArmResult>
  return { seed, condition, schedule, truth, reportCount: reports.length, arms }
}
