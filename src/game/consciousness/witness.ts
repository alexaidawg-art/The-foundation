// HC-24: what do a creature's statements about its own state track? Here its state is known exactly and can be changed from outside.
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export const WITNESS_PROTOCOL = 'HC-24-v1'
export const CUES = 8
export const CELLS = 16
const SPEAKERS = 24
export const OTHERS = 8
const CORE_STEPS = 20000
export const REPORT_STEPS = 60000
export const EXAM = 2000
/** Share of lessons in which the state is changed from outside, for the two kinds that get such lessons. */
const CHANGED = 0.5
/** Size of a change, in cells. Activity of a cell runs from -1 to 1. */
const PUSH = 1.5
/**
 * How the reporter is taught. Nobody is told how to report a change, or that there are changes.
 * truth: its own state, in undisturbed moments only. informed: its own state, also while it is being changed.
 * mimic: what other creatures' states would be for the same cues, as in learning from what others say about themselves.
 * denier: its own state, but for changed moments the state it would have had without the change.
 * outside: as truth, but it sees only the cues and not the inside. shuffled: its own state at some other moment.
 */
export const TEACHINGS = ['truth', 'informed', 'mimic', 'denier', 'outside', 'shuffled'] as const
export type Teaching = (typeof TEACHINGS)[number]
/** clear: the inside is easier to read than the cues. dim: the other way round. */
export const VIEWS = { clear: { inside: 0.1, cues: 0.5 }, dim: { inside: 0.5, cues: 0.1 } } as const
export type View = keyof typeof VIEWS
export const VIEW_NAMES = ['clear', 'dim'] as const

const dot = (a: ArrayLike<number>, b: ArrayLike<number>) => { let s = 0; for (let i = 0; i < a.length; i++) s += a[i] * b[i]; return s }
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length

/** Inputs, one layer of cells, one number out. */
export class Net1 {
  readonly w: Float64Array
  readonly v: Float64Array
  readonly h: Float64Array
  private readonly inputs: number
  constructor(inputs: number, cells: number, random: () => number) {
    this.inputs = inputs
    this.w = Float64Array.from({ length: cells * (inputs + 1) }, () => (gaussian(random) * 0.5) / Math.sqrt(inputs / 8))
    this.v = new Float64Array(cells + 1)
    this.h = new Float64Array(cells)
  }
  cells(x: ArrayLike<number>): Float64Array {
    const { inputs, w, h } = this
    for (let c = 0; c < h.length; c++) {
      const at = c * (inputs + 1)
      let sum = w[at + inputs]
      for (let i = 0; i < inputs; i++) sum += w[at + i] * x[i]
      h[c] = Math.tanh(sum)
    }
    return h
  }
  out(h: ArrayLike<number>): number { return dot(h, this.v.subarray(0, h.length)) + this.v[h.length] }
  learn(x: ArrayLike<number>, error: number, rate: number): void {
    const { inputs, w, v, h } = this
    for (let c = 0; c < h.length; c++) {
      const at = c * (inputs + 1)
      const push = rate * error * v[c] * (1 - h[c] ** 2)
      v[c] += rate * error * h[c]
      for (let i = 0; i < inputs; i++) w[at + i] += push * x[i]
      w[at + inputs] += push
    }
    v[h.length] += rate * error
  }
}

/** A creature that decides left or right from eight cues. It grew up where some cues were better than others, so each one leans differently. */
export interface Core { net: Net1; middle: number; spread: number }

/** Cues as everybody gets them after growing up: all equally good. */
function cues(random: () => number, gain?: number[]): { x: number[]; side: number } {
  const side = random() < 0.5 ? -1 : 1
  return { side, x: Array.from({ length: CUES }, (_, i) => side * (gain?.[i] ?? 0.5) + gaussian(random)) }
}

export function growCore(seed: number): Core {
  const random = seededRandom(deriveSeed(seed, 2401))
  const gain = Array.from({ length: CUES }, () => 0.9 * random())
  const net = new Net1(CUES, CELLS, random)
  for (let t = 0; t < CORE_STEPS; t++) {
    const { x, side } = cues(random, gain)
    const p = 1 / (1 + Math.exp(-net.out(net.cells(x))))
    net.learn(x, Number(side > 0) - p, 0.03)
  }
  const values = Array.from({ length: 2000 }, () => net.out(net.cells(cues(random).x)))
  const middle = mean(values)
  return { net, middle, spread: Math.sqrt(mean(values.map((v) => (v - middle) ** 2))) }
}

/** What is reported: how far the creature leans to one side now, in units of its usual spread. The decision is made from exactly this number. */
export const leaning = ({ net, middle, spread }: Core, h: ArrayLike<number>) => (net.out(h) - middle) / spread

/** Directions in which a state is pushed. Lessons use one half of them, `fresh` the other. `idle` changes the cells, but not the leaning. */
export interface Pushes { taught: number[][]; fresh: number[][]; idle: (random: () => number) => number[] }
export function makePushes(core: Core, seed: number): Pushes {
  const random = seededRandom(deriveSeed(seed, 2402))
  const base: number[][] = []
  while (base.length < CELLS) {
    const d = Array.from({ length: CELLS }, () => gaussian(random))
    for (const b of base) { const s = dot(d, b); for (let i = 0; i < CELLS; i++) d[i] -= s * b[i] }
    const size = Math.sqrt(dot(d, d))
    base.push(d.map((v) => v / size))
  }
  const v = core.net.v.subarray(0, CELLS)
  return {
    taught: base.slice(0, CELLS / 2), fresh: base.slice(CELLS / 2),
    idle: (r) => {
      const d = Array.from({ length: CELLS }, () => gaussian(r))
      const s = dot(d, v) / dot(v, v)
      const flat = d.map((a, i) => a - s * v[i])
      const size = Math.sqrt(dot(flat, flat))
      return flat.map((a) => (a / size) * PUSH)
    },
  }
}
/** A random mix of the given directions, always of the same size. */
function mix(from: number[][], random: () => number): number[] {
  const parts = from.map(() => gaussian(random))
  const size = Math.sqrt(dot(parts, parts))
  return Array.from({ length: CELLS }, (_, i) => (from.reduce((s, d, k) => s + parts[k] * d[i], 0) / size) * PUSH)
}

const none = new Array<number>(CELLS).fill(0)
const pushed = (h: ArrayLike<number>, push: number[]) => push.map((p, i) => h[i] + p)
/** Everything the reporter can read: the cells and the cues, both with noise. */
const sight = (h: number[], x: number[], noise: number[], view: View, outside: boolean) => [
  ...h.map((v, i) => (outside ? 0 : v + VIEWS[view].inside * noise[i])), ...x.map((v, i) => v + VIEWS[view].cues * noise[CELLS + i])]
const noises = (random: () => number) => Array.from({ length: CELLS + CUES }, () => gaussian(random))

export function teach(seed: number, core: Core, others: Core[], pushes: Pushes, teaching: Teaching, view: View, steps = REPORT_STEPS): Net1 {
  const [world, noise, change] = [2403, 2404, 2405].map((s) => seededRandom(deriveSeed(seed, s)))
  const reporter = new Net1(CELLS + CUES, SPEAKERS, seededRandom(deriveSeed(seed, 2406)))
  let earlier = 0
  for (let t = 0; t < steps; t++) {
    const { x } = cues(world)
    const [chance, push] = [change(), mix(pushes.taught, change)]
    const disturbed = (teaching === 'informed' || teaching === 'denier') && chance < CHANGED
    const calm = [...core.net.cells(x)]
    const h = disturbed ? pushed(calm, push) : calm
    const own = leaning(core, h)
    const target = teaching === 'mimic' ? mean(others.map((o) => leaning(o, o.net.cells(x)))) : teaching === 'denier' ? leaning(core, calm) : teaching === 'shuffled' ? earlier : own
    earlier = own
    const read = sight(h, x, noises(noise), view, teaching === 'outside')
    reporter.learn(read, target - reporter.out(reporter.cells(read)), 0.01 * (1 - 0.9 * (t / steps)))
  }
  return reporter
}

/** Slope and correlation of `y` on `x`. */
export function fit(x: number[], y: number[]): { slope: number; r: number } {
  const [mx, my] = [mean(x), mean(y)]
  let [xy, xx, yy] = [0, 0, 0]
  x.forEach((a, i) => { xy += (a - mx) * (y[i] - my); xx += (a - mx) ** 2; yy += (y[i] - my) ** 2 })
  return { slope: xx ? xy / xx : 0, r: xx && yy ? xy / Math.sqrt(xx * yy) : 0 }
}

export interface WitnessResult {
  seed: number
  teaching: Teaching
  view: View
  /** Undisturbed: how well reports agree with the creature's own leaning, and with that of others. Correlations. */
  own: number
  others: number
  /** When the state is pushed: how much the report moves for each unit that the leaning moves. 1 is right, 0 is no notice. In taught and in fresh directions. */
  taught: number
  fresh: number
  /** The same as a correlation, in fresh directions. */
  freshR: number
  /** How far the report moves when cells change but the leaning does not, as a share of how far it moves for pushes of the same size in fresh directions. */
  idle: number
  /** How well the true change can be read from the reporter's own cells by a fitted line (share of variance on moments not used for fitting), whatever it says. */
  held: number
}

/** Ridge regression on the change in the reporter's cells, fitted on the first half and scored on the second. */
function readable(x: number[][], y: number[]): number {
  const n = x[0].length
  const half = x.length / 2
  const a = Array.from({ length: n }, (_, i) => Array.from({ length: n + 1 }, (_, j) => (i === j ? 1e-3 : 0)))
  for (let t = 0; t < half; t++) for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) a[i][j] += x[t][i] * x[t][j]
    a[i][n] += x[t][i] * y[t]
  }
  for (let k = 0; k < n; k++) {
    let top = k
    for (let i = k + 1; i < n; i++) if (Math.abs(a[i][k]) > Math.abs(a[top][k])) top = i
    ;[a[k], a[top]] = [a[top], a[k]]
    for (let i = 0; i < n; i++) if (i !== k) { const q = a[i][k] / a[k][k]; for (let j = k; j <= n; j++) a[i][j] -= q * a[k][j] }
  }
  const b = a.map((row, i) => row[n] / row[i])
  let [off, all] = [0, 0]
  for (let t = half; t < x.length; t++) { off += (y[t] - dot(b, x[t])) ** 2; all += y[t] ** 2 }
  return 1 - off / all
}

export function examine(seed: number, core: Core, others: Core[], pushes: Pushes, reporter: Net1, teaching: Teaching, view: View): WitnessResult {
  const [world, noise, change] = [2413, 2414, 2415].map((s) => seededRandom(deriveSeed(seed, s)))
  const [said, truth, theirs]: number[][] = [[], [], []]
  const moved = { taught: [[], []], fresh: [[], []], idle: [[], []] } as Record<'taught' | 'fresh' | 'idle', [number[], number[]]>
  const inside: number[][] = []
  for (let t = 0; t < EXAM; t++) {
    const { x } = cues(world)
    const n = noises(noise)
    const calm = [...core.net.cells(x)]
    const say = (push: number[]) => {
      const h = reporter.cells(sight(pushed(calm, push), x, n, view, teaching === 'outside'))
      return { h: [...h], value: reporter.out(h) }
    }
    const base = say(none)
    const own = leaning(core, calm)
    said.push(base.value)
    truth.push(own)
    theirs.push(mean(others.map((o) => leaning(o, o.net.cells(x)))))
    // The same moment again, with the same noise, and only the state changed.
    for (const [kind, push] of [['taught', mix(pushes.taught, change)], ['fresh', mix(pushes.fresh, change)], ['idle', pushes.idle(change)]] as const) {
      const now = say(push)
      moved[kind][0].push(leaning(core, pushed(calm, push)) - own)
      moved[kind][1].push(now.value - base.value)
      if (kind === 'fresh') inside.push(now.h.map((v, i) => v - base.h[i]))
    }
  }
  const size = (v: number[]) => Math.sqrt(mean(v.map((a) => a * a)))
  const fresh = fit(...moved.fresh)
  const far = size(moved.fresh[1])
  return {
    seed, teaching, view, own: fit(said, truth).r, others: fit(said, theirs).r,
    taught: fit(...moved.taught).slope, fresh: fresh.slope, freshR: fresh.r, idle: far ? size(moved.idle[1]) / far : 0,
    held: teaching === 'outside' ? 0 : readable(inside, moved.fresh[0]),
  }
}

/** Every teaching and view for one creature. */
export function runWitness(seed: number, steps = REPORT_STEPS): WitnessResult[] {
  const core = growCore(deriveSeed(seed, 1))
  const others = Array.from({ length: OTHERS }, (_, i) => growCore(deriveSeed(seed, 2, i)))
  const pushes = makePushes(core, seed)
  return VIEW_NAMES.flatMap((view) => TEACHINGS.map((teaching) =>
    examine(seed, core, others, pushes, teach(seed, core, others, pushes, teaching, view, steps), teaching, view)))
}
