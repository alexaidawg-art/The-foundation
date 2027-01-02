/** Taste-only virtual chemistry. A number is an observed resource outcome, never a feeling. */
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export type Cue = readonly [number, number]
type Family = 0 | 1
export type PalateWorld = 'reversal' | 'stationary' | 'equal' | 'constant' | 'shuffled'
export type PalateLearner = 'local' | 'linear' | 'frozen' | 'random'
export const PALATE_WORLDS: PalateWorld[] = ['reversal', 'stationary', 'equal', 'constant', 'shuffled']
export const PALATE_LEARNERS: PalateLearner[] = ['local', 'linear', 'frozen', 'random']
export const TRAIN = 192
export const EXAM = 64
export const MEMORY = 64
export const CHEMICAL_NOISE = .24

interface Trial {
  cues: readonly [Cue, Cue]
  // Latent labels and counterfactual outcomes stay in the experiment harness.
  families: readonly [Family, Family]
  recoveries: readonly [number, number]
}

export interface PalateEnvironment {
  readonly seed: number
  readonly world: PalateWorld
  readonly firstRich: Family
  readonly pre: Trial[]
  readonly trainA: Trial[]
  readonly familiarA: Trial[]
  readonly novelA: Trial[]
  readonly trainB: Trial[]
  readonly novelB: Trial[]
  readonly discrimination: { familiar: number; novel: number; shuffled: number }
}

const distance = (a: Cue, b: Cue) => (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2
const mean = (x: number[]) => x.reduce((s, n) => s + n, 0) / x.length

/** The learner has no labels, geometry of the latent chemistry, or utility mapping. */
export function makePalate(seed: number, world: PalateWorld): PalateEnvironment {
  const layout = seededRandom(deriveSeed(seed, 2601))
  const angle = layout() * 2 * Math.PI
  const c = Math.cos(angle), s = Math.sin(angle)
  const firstRich: Family = layout() < .5 ? 0 : 1
  const sensor = (random: () => number, family: Family, novel: boolean): Cue => {
    // A signed concentration difference of two latent mixtures is rotated into
    // anonymous measurements. Both family and measurement axes are arbitrary.
    const magnitude = novel ? .35 + .35 * random() : .8 + .3 * random()
    const signed = family === 0 ? magnitude : -magnitude
    const nuisance = (2 * random() - 1) * (novel ? .8 : .35)
    return [c * signed - s * nuisance + CHEMICAL_NOISE * gaussian(random),
      s * signed + c * nuisance + CHEMICAL_NOISE * gaussian(random)]
  }
  function trials(stream: number, count: number, novel: boolean, second: boolean): Trial[] {
    const sensory = seededRandom(deriveSeed(seed, 2602, stream))
    const outcomes = seededRandom(deriveSeed(seed, 2603, stream))
    const positions = seededRandom(deriveSeed(seed, 2604, stream))
    const rich: Family = world === 'reversal' && second ? (1 - firstRich) as Family : firstRich
    let left: Family = 0
    return Array.from({ length: count }, (_, i): Trial => {
      // Perfect side balance within every pair of trials, randomized order.
      left = i % 2 === 0 ? (positions() < .5 ? 0 : 1) : (1 - left) as Family
      const right = (1 - left) as Family
      const f0 = sensor(sensory, 0, novel), f1 = sensor(sensory, 1, novel)
      const shared = (outcomes() - .5) * .2 // bounded common utility variation, unrelated to cue
      const foilRich: Family = outcomes() < .5 ? 0 : 1
      const utility = (f: Family) => world === 'constant' ? .5 : world === 'equal' ? .5 + shared
        : .5 + shared + (f === (world === 'shuffled' ? foilRich : rich) ? .25 : -.25)
      return { cues: left === 0 ? [f0, f1] : [f1, f0], families: [left, right],
        recoveries: [utility(left), utility(right)] }
    })
  }
  const probe = (novel: boolean, shuffled: boolean): number => {
    const random = seededRandom(deriveSeed(seed, 2605, Number(novel)))
    // A reference matching task, independent of choice training, not an input to it.
    let hits = 0
    for (let t = 0; t < EXAM; t++) {
      const family: Family = random() < .5 ? 0 : 1
      const anchor = sensor(random, family, false)
      const same = sensor(random, family, novel)
      const other = sensor(random, (1 - family) as Family, novel)
      const guess = distance(anchor, same) < distance(anchor, other)
      const swap = random() < .5
      hits += Number(shuffled ? guess !== swap : guess)
    }
    return hits / EXAM
  }
  return { seed, world, firstRich, pre: trials(1, EXAM, true, false),
    trainA: trials(2, TRAIN, false, false), familiarA: trials(3, EXAM, false, false),
    novelA: trials(4, EXAM, true, false), trainB: trials(5, TRAIN, false, true), novelB: trials(6, EXAM, true, true),
    discrimination: { familiar: probe(false, false), novel: probe(true, false), shuffled: probe(true, true) } }
}

interface RecordSample { cue: Cue; outcome: number }

/** Neutral start; retain only actual selected chemical measurements and observed utilities. */
export class PalateValue {
  readonly records: RecordSample[] = []
  readonly kind: 'local' | 'linear' | 'random'
  constructor(kind: 'local' | 'linear' | 'random') { this.kind = kind }
  add(cue: Cue, outcome: number) {
    if (this.kind === 'random') return
    this.records.push({ cue, outcome })
    if (this.records.length > MEMORY) this.records.shift()
  }
  local(cue: Cue): number {
    let num = 0, den = 1 // neutral regularizing prior, not food-specific
    for (const r of this.records) {
      const weight = Math.exp(-distance(cue, r.cue) / (2 * .6 ** 2))
      num += weight * (r.outcome - .5)
      den += weight
    }
    return .5 + num / den
  }
  coefficients(): number[] {
    // Conventional ridge regression on identical rolling records, with neutral
    // prior and regularization. Three dimensions: intercept and anonymous channels.
    const matrix = [[1, 0, 0, 0], [0, 1, 0, 0], [0, 0, 1, 0]]
    for (const r of this.records) {
      const x = [1, r.cue[0], r.cue[1]]
      for (let i = 0; i < 3; i++) {
        for (let j = 0; j < 3; j++) matrix[i][j] += x[i] * x[j]
        matrix[i][3] += x[i] * (r.outcome - .5)
      }
    }
    for (let k = 0; k < 3; k++) {
      const pivot = matrix[k][k]
      for (let j = k; j < 4; j++) matrix[k][j] /= pivot
      for (let i = 0; i < 3; i++) if (i !== k) {
        const q = matrix[i][k]
        for (let j = k; j < 4; j++) matrix[i][j] -= q * matrix[k][j]
      }
    }
    return matrix.map(r => r[3])
  }
  scores(cues: readonly [Cue, Cue]): readonly [number, number] {
    if (this.kind === 'random') return [.5, .5]
    if (this.kind === 'local') return [this.local(cues[0]), this.local(cues[1])]
    const b = this.coefficients()
    const predict = (cue: Cue) => .5 + b[0] + b[1] * cue[0] + b[2] * cue[1]
    return [predict(cues[0]), predict(cues[1])]
  }
  choose(cues: readonly [Cue, Cue], explore: number, coin: number, learning: boolean): 0 | 1 {
    const scores = this.scores(cues)
    return (learning && explore < .15) || Math.abs(scores[0] - scores[1]) < 1e-12
      ? coin < .5 ? 0 : 1 : scores[0] > scores[1] ? 0 : 1
  }
}

export interface PalateChoice {
  left: Family
  picked: 0 | 1
  family: Family
  // Null means no outcome delivered; no update made during exam.
  received: number | null
}
export interface ChoiceSummary {
  referenceShare: number
  leftShare: number
  absoluteSelectivity: number
  meanReceived: number | null
}
export interface PalateSummary {
  seed: number
  world: PalateWorld
  learner: PalateLearner
  firstRich: Family
  discrimination: PalateEnvironment['discrimination']
  pre: ChoiceSummary
  familiar: ChoiceSummary
  novel: ChoiceSummary
  reversed: ChoiceSummary
  trainA: ChoiceSummary
  trainB: ChoiceSummary
}
export interface PalateRun {
  summary: PalateSummary
  trace: Record<'pre' | 'familiar' | 'novel' | 'reversed' | 'trainA' | 'trainB', PalateChoice[]>
}

export function runPalate(environment: PalateEnvironment, learner: PalateLearner): PalateRun {
  const value = new PalateValue(learner === 'frozen' ? 'local' : learner)
  const run = (list: Trial[], stream: number, receive: boolean, update: boolean): PalateChoice[] => {
    const random = seededRandom(deriveSeed(environment.seed, 2606, stream))
    return list.map(trial => {
      // Precisely two cue observations, one choice, and (training only) one outcome.
      const picked = value.choose(trial.cues, random(), random(), receive)
      const received = receive ? trial.recoveries[picked] : null
      if (received !== null && update) value.add(trial.cues[picked], received)
      return { picked, left: trial.families[0], family: trial.families[picked], received }
    })
  }
  const pre = run(environment.pre, 1, false, false)
  const trainA = run(environment.trainA, 2, true, true)
  const familiar = run(environment.familiarA, 3, false, false)
  const novel = run(environment.novelA, 4, false, false)
  const trainB = run(environment.trainB, 5, true, learner !== 'frozen')
  const reversed = run(environment.novelB, 6, false, false)
  const trace = { pre, familiar, novel, reversed, trainA, trainB }
  const summarize = (rows: PalateChoice[]): ChoiceSummary => {
    const referenceShare = mean(rows.map(r => Number(r.family === environment.firstRich)))
    return { referenceShare, leftShare: mean(rows.map(r => Number(r.picked === 0))),
      absoluteSelectivity: Math.abs(referenceShare - .5),
      meanReceived: rows[0].received === null ? null : mean(rows.map(r => r.received!)) }
  }
  return { trace, summary: { seed: environment.seed, world: environment.world, learner,
    firstRich: environment.firstRich, discrimination: environment.discrimination,
    pre: summarize(pre), familiar: summarize(familiar), novel: summarize(novel), reversed: summarize(reversed),
    trainA: summarize(trainA), trainB: summarize(trainB) } }
}

export function runPalateFamily(seed: number, world: PalateWorld): PalateRun[] {
  const environment = makePalate(seed, world)
  return PALATE_LEARNERS.map(learner => runPalate(environment, learner))
}
