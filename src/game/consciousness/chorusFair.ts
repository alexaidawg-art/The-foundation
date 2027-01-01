// HC-19, second trial: sight can be switched off at its source, the right move may depend on combining reports,
// and the rooms used for testing are held back while learning.
import {
  chooser, Layer, liveOn, makeCreature, makeWorld, MOVES, PROCESSES, ROOM, SENSES, START, startLife, TEST, test, WALLS, WIDTH,
  type Mode, type Net, type World,
} from './chorus'
import { deriveSeed, gaussian, seededRandom } from './random'

export const FAIR_PROTOCOL = 'HC-19-v2'
/** choosy: only the greater need pays, so needs and places have to be combined. simple: both always pay. */
export const TASKS = ['choosy', 'simple'] as const
export type Task = (typeof TASKS)[number]
/**
 * votes: private cells, added up. fusion: private cells that meet in one small layer. shared: every cell reads everything.
 * beat and turns: shared cells with the two schedules of the first trial.
 */
export const DESIGNS = ['shared', 'fusion', 'votes', 'beat', 'turns'] as const
export type Design = (typeof DESIGNS)[number]
export const DESIGN_LABELS: Record<Design, string> = {
  shared: 'Every cell reads everything', fusion: 'Private cells, joined in a small layer', votes: 'Private cells, votes added up',
  beat: 'Shared, all report every 5th moment', turns: 'Shared, one report after another',
}
export const FAIR_LIFE = 240000
/** Best on practice seeds 1 and 2, one for each task and the same for every design. */
export const FAIR_RATE: Record<Task, number> = { choosy: 0.03, simple: 0.01 }
export const PRIVATE = 10
export const JOINT = 25

/** Private cells for each process, then one small layer that reads all of them. */
export class Fusion implements Net {
  private readonly out: Layer
  private readonly w: Float64Array
  private readonly h: Float64Array
  private readonly reads: number[][]
  private readonly inputs: number
  constructor(reads: number[][], random: () => number, inputs = SENSES) {
    this.reads = reads
    this.inputs = inputs
    this.h = new Float64Array(reads.length)
    this.w = Float64Array.from({ length: reads.length * (inputs + 1) }, () => gaussian(random) * 0.3)
    this.out = new Layer(reads.length, Array.from({ length: JOINT }, () => reads.map((_, i) => i)), random)
  }
  get weights() { return this.out.weights + this.reads.reduce((sum, r) => sum + r.length + 1, 0) }
  run(x: Float64Array): Float64Array {
    this.reads.forEach((read, c) => {
      const at = c * (this.inputs + 1)
      let sum = this.w[at + this.inputs]
      for (const i of read) if (x[i]) sum += this.w[at + i] * x[i]
      this.h[c] = Math.tanh(sum)
    })
    return this.out.run(this.h)
  }
  learn(x: Float64Array, action: number, error: number, rate: number): void {
    // The slopes are read before the upper layer changes.
    const slope = this.out.slopes(action)
    this.out.learn(this.h, action, error, rate)
    this.reads.forEach((read, c) => {
      const at = c * (this.inputs + 1)
      const push = rate * error * slope[c] * (1 - this.h[c] ** 2)
      for (const i of read) if (x[i]) this.w[at + i] += push * x[i]
      this.w[at + this.inputs] += push
    })
  }
}

function world(seed: number, stream: number, task: Task, heldBack: boolean, blind: boolean): World {
  const [first, place, drop, look, gust] = [0, 1, 2, 3, 4].map((i) => seededRandom(deriveSeed(seed, stream + i)))
  return makeWorld(first, false, { place, drop, look, gust, choosy: task === 'choosy', heldBack, blind })
}

/** Knows both places, both needs and the next gust. A reference, not a proven best. */
export function knowingFair(w: World): number {
  const goal = w.fair!.choosy ? Number(w.needs[1] > w.needs[0]) : Number((w.needs[1] + 0.1) / (far(w, 1) + 2) > (w.needs[0] + 0.1) / (far(w, 0) + 2))
  const wrap = (v: number) => (v + ROOM) % ROOM
  const next = { x: wrap(w.gust.x + w.gust.dx), y: wrap(w.gust.y + w.gust.dy) }
  const value = MOVES.map(([dx, dy]) => {
    const to = { x: Math.max(0, Math.min(ROOM - 1, w.me.x + dx)), y: Math.max(0, Math.min(ROOM - 1, w.me.y + dy)) }
    const on = (s: { x: number; y: number }) => s.x === to.x && s.y === to.y
    return -Math.abs(to.x - w.sites[goal].x) - Math.abs(to.y - w.sites[goal].y) - (on(next) ? 1.5 : 0) - (w.fair!.choosy && on(w.sites[1 - goal]) ? 5 : 0)
  })
  return value.indexOf(Math.max(...value))
}
const far = (w: World, i: number) => Math.abs(w.sites[i].x - w.me.x) + Math.abs(w.sites[i].y - w.me.y)

export const learningRoom = (seed: number, task: Task, blind = false) => world(seed, 90, task, false, blind)
export const examRoom = (seed: number, task: Task, blind = false) => world(seed, 100, task, true, blind)

/** Each switch cuts off a report. With `source`, switching off sight also stops seeing itself, so working memory and the forecast stay empty. */
export function makeFair(seed: number, on: string, design: Design) {
  const mode: Mode = design === 'votes' ? 'apart' : design === 'beat' || design === 'turns' ? design : 'together'
  const creature = makeCreature(seed, [...on].map((c) => c === '1'), mode)
  if (design === 'fusion') {
    const own = PROCESSES.flatMap((_, p) => Array.from({ length: PRIVATE }, () => [...Array.from({ length: WIDTH[p] }, (_, i) => START[p] + i), ...[0, 1, 2, 3].map((i) => WALLS + i)]))
    creature.layer = new Fusion(own, seededRandom(deriveSeed(seed, 61)))
  }
  return creature
}

export interface FairResult { seed: number; task: Task; design: Design; on: string; source: boolean; score: number }

export function runFair(seed: number, task: Task, on = '11111', design: Design = 'shared', source = true, life = FAIR_LIFE): FairResult {
  const blind = source && on[0] === '0'
  const creature = makeFair(seed, on, design)
  const self = startLife(seed, creature, life, learningRoom(seed, task, blind))
  self.rate = { start: FAIR_RATE[task], end: FAIR_RATE[task] / 10 }
  while (self.moment < life) liveOn(self)
  creature.held.fill(0)
  return { seed, task, design, on, source, score: test(seed, chooser(creature), TEST, examRoom(seed, task, blind)) }
}

/** Without sight, working memory and prediction have nothing to work with. So only episodic memory and drive can still differ: 32 settings of the switches give 20 different creatures. */
export const running = (on: string): string => (on[0] === '1' ? on : `00${on[2]}${on[3]}0`)
const COMBOS = [...new Set(Array.from({ length: 32 }, (_, n) => running(n.toString(2).padStart(5, '0'))))]
/** Every condition of the trial, for one seed and one task. */
export const FAIR_CONDITIONS: [string, Design, boolean][] = [
  ...COMBOS.map((on): [string, Design, boolean] => [on, 'shared', true]),
  ['01111', 'shared', false],
  ...DESIGNS.slice(1).map((d): [string, Design, boolean] => ['11111', d, true]),
]
