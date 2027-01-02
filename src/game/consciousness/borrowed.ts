// HC-30, Alex's idea: what does a long-term memory of somebody else's life do, when it is seen through that one's own eyes?
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export const BORROWED_PROTOCOL = 'HC-30-v1'
export const ROOM = 9
/** A life. Halfway the two things trade places: what was good is now bad. */
export const LIFE = 6000
export const CHANGE = LIFE / 2
export const STRETCH = 500
const DONOR_LIFE = 20000
/** Moments in a borrowed memory: the last ones of the donor's life. */
export const KEPT = 2000
const TRIP = 40
const GAMMA = 0.9
const RATE = 0.02
const EXPLORE = 0.1
/** Lessons in each moment: the moment itself, and this many recalled ones. Half of them come from the borrowed life, if there is one. */
const RECALLS = 4
export const GOOD = 1
export const BAD = -0.5

const DIRECTIONS = [[0, -1], [1, 0], [0, 1], [-1, 0]] as const
/** Step ahead, turn left, turn right. */
export const ACTIONS = 3
interface Spot { x: number; y: number }
export interface Scene { me: Spot; heading: number; things: [Spot, Spot] }

export type View = 'eyes' | 'above'
/** Where both things lie and whether a wall is next to it, seen as if it faced in direction `up`, and a compass with its true heading. */
function around({ me, heading, things }: Scene, up: number): number[] {
  const [fx, fy] = DIRECTIONS[up]
  const out: number[] = []
  for (const t of things) {
    const [dx, dy] = [t.x - me.x, t.y - me.y]
    const [ahead, right] = [dx * fx + dy * fy, -dx * fy + dy * fx]
    out.push(Math.max(0, ahead) / 8, Math.max(0, -ahead) / 8, Math.max(0, right) / 8, Math.max(0, -right) / 8, Number(ahead > 0), Number(ahead < 0), Number(right > 0), Number(right < 0))
  }
  for (const turn of [0, 1, 2, 3]) {
    const [x, y] = DIRECTIONS[(up + turn) % 4]
    out.push(Number(me.x + x < 0 || me.y + y < 0 || me.x + x >= ROOM || me.y + y >= ROOM))
  }
  for (let d = 0; d < 4; d++) out.push(Number(d === heading))
  return out
}
/** Through its eyes, everything turns with the creature. From above, as from a camera over it, north is always up. Both hold the same facts: each follows exactly from the other. */
export const eyes = (s: Scene) => around(s, s.heading)
export const above = (s: Scene) => around(s, 0)
const VIEWS = { eyes, above }
export const SEEN = 24
/** What a network gets: the view, and the view once more in one of four places, depending on the heading. Without this a small network cannot use a compass. It is the same for both views. */
export const WIDTH = SEEN + 4 * 20
export function spread(view: ArrayLike<number>): number[] {
  const out = new Array<number>(WIDTH).fill(0)
  for (let i = 0; i < SEEN; i++) out[i] = view[i]
  for (let d = 0; d < 4; d++) if (view[20 + d]) for (let i = 0; i < 20; i++) out[SEEN + d * 20 + i] = view[i] * view[20 + d]
  return out
}

/** Inputs, one layer of cells, some numbers out. */
export class Net {
  readonly w: Float64Array
  readonly v: Float64Array
  readonly h: Float64Array
  private readonly inputs: number
  private readonly outputs: number
  /** Inputs of the last run that are not zero. The others change nothing. */
  private active: number[] = []
  constructor(inputs: number, cells: number, outputs: number, random: () => number) {
    this.inputs = inputs
    this.outputs = outputs
    this.w = Float64Array.from({ length: cells * (inputs + 1) }, () => gaussian(random) / Math.sqrt(12))
    this.v = new Float64Array(outputs * (cells + 1))
    this.h = new Float64Array(cells)
  }
  run(x: ArrayLike<number>): number[] {
    const { inputs, outputs, w, v, h } = this
    const n = h.length
    const active = this.active = [] as number[]
    for (let i = 0; i < inputs; i++) if (x[i]) active.push(i)
    for (let c = 0; c < n; c++) {
      const at = c * (inputs + 1)
      let sum = w[at + inputs]
      for (const i of active) sum += w[at + i] * x[i]
      h[c] = Math.tanh(sum)
    }
    const out = new Array<number>(outputs)
    for (let o = 0; o < outputs; o++) {
      let sum = v[o * (n + 1) + n]
      for (let c = 0; c < n; c++) sum += v[o * (n + 1) + c] * h[c]
      out[o] = sum
    }
    return out
  }
  /** One step towards smaller errors, for the input of the last run. */
  learn(x: ArrayLike<number>, errors: number[], rate: number): void {
    const { inputs, w, v, h } = this
    const n = h.length
    for (let c = 0; c < n; c++) {
      let back = 0
      for (let o = 0; o < errors.length; o++) {
        const at = o * (n + 1) + c
        back += errors[o] * v[at]
        v[at] += rate * errors[o] * h[c]
      }
      back *= rate * (1 - h[c] ** 2)
      if (!back) continue
      const at = c * (inputs + 1)
      for (const i of this.active) w[at + i] += back * x[i]
      w[at + inputs] += back
    }
    errors.forEach((e, o) => { v[o * (n + 1) + n] += rate * e })
  }
}

/** One remembered moment: what was seen, what was done, what it brought, what was seen next. `next` is null when a trip ended there. */
export interface Moment { seen: number[]; done: number; worth: number; next: number[] | null }
export interface Filmed { before: Scene; done: number; worth: number; after: Scene | null }

const spot = (random: () => number): Spot => ({ x: Math.floor(random() * ROOM), y: Math.floor(random() * ROOM) })
const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y
export function newScene(random: () => number): Scene {
  const me = spot(random)
  const other = (...taken: Spot[]) => { for (;;) { const s = spot(random); if (!taken.some((t) => same(s, t))) return s } }
  const a = other(me)
  return { me, heading: Math.floor(random() * 4), things: [a, other(me, a)] }
}
/** What happens next. Reaching either thing ends the trip. `good` says which of the two is good now. */
export function act(s: Scene, done: number, good: number): { scene: Scene | null; worth: number } {
  if (done > 0) return { scene: { ...s, heading: (s.heading + (done === 1 ? 3 : 1)) % 4 }, worth: 0 }
  const inside = (v: number) => Math.min(ROOM - 1, Math.max(0, v))
  const [x, y] = DIRECTIONS[s.heading]
  const me = { x: inside(s.me.x + x), y: inside(s.me.y + y) }
  const met = s.things.findIndex((t) => same(t, me))
  return met < 0 ? { scene: { ...s, me }, worth: 0 } : { scene: null, worth: met === good ? GOOD : BAD }
}

export interface Life { stretches: number[]; film: Filmed[] }
/** Lives, learns from each moment and from recalled ones, and is filmed. Everyone gets the same number of lessons. */
export function live(seed: number, view: View, borrowed: Moment[] | null, length = LIFE, good = 0, change = CHANGE, keep = 0): Life {
  const [world, choice, recall] = [1, 2, 3].map((k) => seededRandom(deriveSeed(seed, 3000, k)))
  const see = (s: Scene) => spread(VIEWS[view](s))
  const net = new Net(WIDTH, 32, ACTIONS, seededRandom(deriveSeed(seed, 3000, 4)))
  const own: Moment[] = []
  const stretches: number[] = []
  const film: Filmed[] = []
  let scene = newScene(world)
  let trip = 0
  const lesson = (m: Moment) => {
    const target = m.worth + (m.next ? GAMMA * Math.max(...net.run(m.next)) : 0)
    const guess = net.run(m.seen)
    net.learn(m.seen, guess.map((g, a) => (a === m.done ? target - g : 0)), RATE)
  }
  for (let t = 0; t < length; t++) {
    if (t % STRETCH === 0) stretches.push(0)
    const now = t < change ? good : 1 - good
    const seen = see(scene)
    const values = net.run(seen)
    const [chance, which] = [choice(), choice()]
    const best = Math.max(...values)
    const ties = values.flatMap((v, a) => (v === best ? [a] : []))
    const done = chance < EXPLORE ? Math.floor(which * ACTIONS) : ties[Math.floor(which * ties.length)]
    const { scene: after, worth } = act(scene, done, now)
    const moment = { seen, done, worth, next: after && see(after) }
    if (t >= length - keep) film.push({ before: scene, done, worth, after })
    stretches[stretches.length - 1] += (worth * 100) / STRETCH
    own.push(moment)
    lesson(moment)
    for (let k = 0; k < RECALLS; k++) {
      const from = borrowed && k % 2 === 0 ? borrowed : own
      lesson(from[Math.floor(recall() * from.length)])
    }
    trip++
    scene = after && trip < TRIP ? after : newScene(world)
    if (!after || trip >= TRIP) trip = 0
  }
  return { stretches, film }
}

/** Learns to work out one view from the other, from a number of moments in which both were seen. Without practice a picture is taken as it is. */
export function translator(seed: number, to: View, practice: number): (from: number[]) => number[] {
  if (!practice) return (from) => from
  const random = seededRandom(deriveSeed(seed, 3001))
  const net = new Net(WIDTH, 64, SEEN, seededRandom(deriveSeed(seed, 3002)))
  const from = to === 'eyes' ? above : eyes
  const pairs = Array.from({ length: practice }, () => { const s = newScene(random); return [spread(from(s)), VIEWS[to](s)] })
  for (let t = 0; t < LESSONS; t++) {
    const [x, y] = pairs[Math.floor(random() * practice)]
    const out = net.run(x)
    net.learn(x, y.map((v, i) => v - out[i]), 0.02 * (1 - 0.9 * (t / LESSONS)))
  }
  // The compass is the same in both views, so it is taken over as it is.
  return (x) => [...net.run(spread(x)).slice(0, 20), ...x.slice(20)]
}
const LESSONS = 60000

/**
 * senses: how the creature itself sees. memory: the donor's life in the same view (`same`), or in the other one after so many moments of practice in translating.
 * jumbled: same view, but what followed each moment is taken from another moment. foreign: the life of a donor for whom the other thing was good.
 * none: only its own memories. Everyone else has those too.
 */
export const MEMORIES = ['same', 'other-0', 'other-100', 'other-3000', 'jumbled', 'foreign', 'none'] as const
export type Memory = (typeof MEMORIES)[number]
export const SENSES = ['eyes', 'above'] as const
export interface BorrowedResult { seed: number; senses: View; memory: Memory; stretches: number[]; /** Mean squared error of the translation on the borrowed life. */ error?: number }

const remember = (film: Filmed[], see: (s: Scene) => number[]): Moment[] =>
  film.map((f) => ({ seen: spread(see(f.before)), done: f.done, worth: f.worth, next: f.after && spread(see(f.after)) }))

export function runBorrowed(seed: number): BorrowedResult[] {
  // The same two lives are lent to everyone. Both donors saw through their eyes. The film is the same whoever watches it.
  const donor = live(deriveSeed(seed, 10), 'eyes', null, DONOR_LIFE, 0, DONOR_LIFE, KEPT).film
  const stranger = live(deriveSeed(seed, 11), 'eyes', null, DONOR_LIFE, 1, DONOR_LIFE, KEPT).film
  return SENSES.flatMap((senses) => {
    const see = VIEWS[senses]
    const first = remember(donor, see)
    return MEMORIES.map((memory) => {
      let error: number | undefined
      let borrowed: Moment[] | null = null
      if (memory === 'same') borrowed = first
      else if (memory === 'foreign') borrowed = remember(stranger, see)
      else if (memory === 'jumbled') {
        const random = seededRandom(deriveSeed(seed, 3003))
        const order = first.map((m) => ({ m, key: random() })).sort((a, b) => a.key - b.key)
        borrowed = first.map((m, i) => ({ ...m, worth: order[i].m.worth, next: order[i].m.next }))
      } else if (memory !== 'none') {
        const to = translator(seed, senses, Number(memory.slice(6)))
        const other = VIEWS[senses === 'eyes' ? 'above' : 'eyes']
        borrowed = remember(donor, (s) => to(other(s)))
        error = borrowed.reduce((s, m, i) => s + m.seen.slice(0, 20).reduce((e, v, k) => e + (v - first[i].seen[k]) ** 2, 0) / 20, 0) / KEPT
      }
      const { stretches } = live(deriveSeed(seed, 12), senses, borrowed)
      return { seed, senses, memory, stretches: stretches.map((v) => Number(v.toFixed(3))), ...(error === undefined ? {} : { error: Number(error.toFixed(5)) }) }
    })
  })
}
