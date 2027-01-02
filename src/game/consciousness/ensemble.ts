// HC-23: three parts that each did well alone, in one creature. Do they help each other, or get in each other's way?
import { act, ACTIONS, Layer, same, spot, toward, type Net, type Spot, type World } from './chorus'
import { Fusion, knowingFair } from './chorusFair'
import { INPUTS, Judge, live, makeGate, type Brain, type Gate } from './gatekeeper'
import { deriveSeed, seededRandom } from './random'

export const ENSEMBLE_PROTOCOL = 'HC-23-v1'
/** A filter learned from checks (HC-20 v2), a hunch for moments in which nothing is trusted (HC-20 v3), a small layer in which the processes meet (HC-19 v2). */
export const PARTS = ['filter', 'hunch', 'meeting'] as const
export type Part = (typeof PARTS)[number]
export const PART_LABELS: Record<Part, string> = { filter: 'Filter', hunch: 'Hunch', meeting: 'Meeting place' }
/** One digit for each part, in the order of PARTS. */
export const BUILDS = ['000', '100', '010', '001', '110', '101', '011', '111'] as const
export type Build = (typeof BUILDS)[number]
/** quiet: only its own three reports of each place. noisy: twenty phantoms as well. */
export const SURROUNDINGS = ['quiet', 'noisy'] as const
export type Surroundings = (typeof SURROUNDINGS)[number]
export const ENSEMBLE_LIFE = 240000
export const ENSEMBLE_TEST = 24000
export const ENSEMBLE_RATE = 0.03
/** Below this, a report does not count as trusted. */
export const TRUSTED = 0.5

/** Food, water, the gust now, the needs, the gust next. Every process also reads the walls. */
export const READS = [[0, 1, 2, 3, 4, 27], [5, 6, 7, 8, 9, 28], [10, 11, 12, 13, 14], [15, 16, 17], [18, 19, 20, 21, 22]].map((r) => [...r, 23, 24, 25, 26])
/** Cells for each process. The two kinds of creature have about as many weights: 1905 and 1880. */
const MEETING = 10
const VOTES = 25

export function makeEnsembleBrain(seed: number, build: Build): Brain {
  const random = seededRandom(deriveSeed(seed, 600))
  const cells = (n: number) => READS.flatMap((r) => Array.from({ length: n }, () => r))
  const layer: Net = build[2] === '1' ? new Fusion(cells(MEETING), random, INPUTS) : new Layer(INPUTS, cells(VOTES), random)
  return { layer, judge: new Judge(seededRandom(deriveSeed(seed, 601))) }
}

export interface Ensemble { gate: Gate; build: Build; goal: Spot | null; /** Moments in which the hunch spoke, and whether it does now. */ hunches: number; speaking: boolean }

export function makeEnsemble(seed: number, build: Build, around: Surroundings, brain = makeEnsembleBrain(seed, build), heldBack = false, rate = ENSEMBLE_RATE): Ensemble {
  const gate = makeGate(seed, around === 'noisy' ? 'phantom' : 'none', build[0] === '1' ? 'learned' : 'open', brain, heldBack, true)
  const self: Ensemble = { gate, build, goal: null, hunches: 0, speaking: false }
  const random = seededRandom(deriveSeed(seed, heldBack ? 611 : 610))
  gate.forgets = true
  gate.rate = { start: rate, end: rate / 10 }
  if (build[1] === '1') {
    gate.hint = ({ world }, x) => {
      if (!self.goal || world.trip === 0 || same(self.goal, world.me)) self.goal = spot(random)
      // It goes only by how sure the creature's own filter is. An open filter is always sure as soon as anybody reports.
      self.speaking = x[27] < TRUSTED && x[28] < TRUSTED
      if (!self.speaking) return
      self.hunches++
      for (const i of [0, 1]) {
        x.fill(0, 5 * i, 5 * i + 5)
        toward(x, 5 * i, world.me, self.goal)
      }
    }
    gate.hint(gate, gate.x)
  }
  return self
}

/** Worth per 100 moments in held-back rooms, and the share of moments in which the hunch spoke. */
export interface Exam { worth: number; hunches: number }
export interface EnsembleResult extends Exam { seed: number; around: Surroundings; build: Build; /** The complete creature, tested without one part. */ cut?: { filter: Exam; hunch: Exam } }

function examine(seed: number, build: Build, around: Surroundings, brain: Brain): Exam {
  const self = makeEnsemble(seed, build, around, brain, true)
  let worth = 0
  for (let t = 0; t < ENSEMBLE_TEST; t++) worth += live(self.gate, false)
  return { worth: (worth / ENSEMBLE_TEST) * 100, hunches: self.hunches / ENSEMBLE_TEST }
}

export function runEnsemble(seed: number, build: Build, around: Surroundings, life = ENSEMBLE_LIFE, rate = ENSEMBLE_RATE): EnsembleResult {
  const { gate } = makeEnsemble(seed, build, around, undefined, false, rate)
  while (gate.moment < life) live(gate, true, life)
  const brain = { layer: gate.layer, judge: gate.judge }
  const cut = build === '111' ? { filter: examine(seed, '011', around, brain), hunch: examine(seed, '101', around, brain) } : undefined
  return { seed, around, build, ...examine(seed, build, around, brain), ...(cut && { cut }) }
}

/** A reference that always knows where everything is. One move in twenty is random, as for everybody. */
export function knowingWorth(seed: number): number {
  const { world } = makeGate(seed, 'none', 'open', undefined, true, true) as { world: World }
  const random = seededRandom(deriveSeed(seed, 620))
  let worth = 0
  for (let t = 0; t < ENSEMBLE_TEST; t++) {
    const [chance, any] = [random(), Math.floor(random() * ACTIONS)]
    worth += act(world, chance < 0.05 ? any : knowingFair(world))
  }
  return (worth / ENSEMBLE_TEST) * 100
}

/** Among phantoms somebody always reports, so without the filter a hunch never speaks. Those two creatures are the same as without a hunch, and do not run twice. */
export const ENSEMBLE_CONDITIONS: [Surroundings, Build][] = SURROUNDINGS.flatMap((s) => BUILDS.filter((b) => s === 'quiet' || b === '111' || b === '110' || b[1] === '0').map((b): [Surroundings, Build] => [s, b]))
