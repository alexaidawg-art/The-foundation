// HC-15, third trial: food that is hidden after a glimpse, and memories the network's body records itself.
// Same network, body and wiring rules as before. What differs between versions is only what reaches the senses while the food is hidden.
import { act, CELLS, createBlank, finish, fire, look, makeBody, move, newWorld, ROOM, RULES, STEPS, type Net, type World } from './blank'
import { LIFE, MATCHED, PER_ROOM, progress, rewire, ROOMS, streams } from './blankSignal'
import { deriveSeed, seededRandom } from './random'

export const HIDDEN_PROTOCOL = 'HC-15-v3'
export const CYCLE = 20
/** Food shows itself for this many moments when it appears, and again at the start of every cycle. */
export const GLIMPSE = 3
/** Only the latest records are kept. */
export const KEPT = 200

export const HIDDEN_ARMS = ['open', 'own', 'scrambled', 'sham', 'held', 'none', 'ownNoDrive'] as const
export type HiddenArm = (typeof HIDDEN_ARMS)[number]
export type Recall = Exclude<HiddenArm, 'ownNoDrive'>
export const RECALLS = ['own', 'scrambled', 'sham', 'held', 'none', 'open'] as const satisfies readonly Recall[]
export const HIDDEN_LABELS: Record<HiddenArm, string> = {
  open: 'Food never hidden (upper limit)',
  own: 'Last glimpse, moved on by its own records',
  scrambled: 'Last glimpse, moved on by random records',
  sham: 'A random old glimpse, moved on by its own records',
  held: 'Last glimpse, held still',
  none: 'No memory: dark senses',
  ownNoDrive: 'Own records, no drive',
}

/** What the body noted while it could see: the view, which output fired, and how the view then changed. */
export interface Note { view: number[]; output: number; change: number[] }
export interface Store { notes: Note[]; glimpses: number[][] }

const visible = (age: number) => age % CYCLE < GLIMPSE
const DARK = [0, 0, 0, 0]
/** Half a step. Anything smaller in a recalled view counts as nothing. */
const FAINT = 0.5 / (ROOM - 1)

/** The view moved on by the note that fits best: the same output, in the most similar view. The latest wins a tie. */
export function moveOn(notes: Note[], view: number[], output: number, pick?: () => number): number[] {
  let change = DARK
  if (pick) {
    if (notes.length) change = notes[Math.floor(pick() * notes.length)].change
  } else {
    let best = Infinity
    for (const note of notes) {
      if (note.output !== output) continue
      const distance = note.view.reduce((sum, v, s) => sum + (v - view[s]) ** 2, 0)
      if (distance <= best) {
        best = distance
        change = note.change
      }
    }
  }
  return view.map((v, s) => (v + change[s] < FAINT ? 0 : Math.min(1, v + change[s])))
}

/** What the senses receive. The real view gets in only while the food shows itself, except in the "open" version. */
export class Senses {
  private view = DARK
  private seen = false
  private recall: Recall
  private store: Store
  private random: () => number
  private recording: boolean
  constructor(recall: Recall, store: Store, random: () => number, recording: boolean) {
    this.recall = recall
    this.store = store
    this.random = random
    this.recording = recording
  }

  receive(real: () => number[], age: number): number[] {
    const was = this.seen
    this.seen = this.recall === 'open' || visible(age)
    if (this.seen) this.view = real()
    else if (this.recall === 'none') this.view = DARK
    else if (was) {
      const { glimpses } = this.store
      if (this.recording) {
        glimpses.push(this.view)
        if (glimpses.length > KEPT) glimpses.shift()
      }
      if (this.recall === 'sham' && glimpses.length) this.view = glimpses[Math.floor(this.random() * glimpses.length)]
    }
    return this.view
  }

  /** Called after acting. `after` is the next real view if the same food will still be visible, otherwise null. */
  acted(output: number, after: number[] | null): void {
    if (output < 0) return
    if (after) {
      if (!this.recording) return
      this.store.notes.push({ view: this.view, output, change: after.map((v, s) => v - this.view[s]) })
      if (this.store.notes.length > KEPT) this.store.notes.shift()
    } else if (this.recall === 'own' || this.recall === 'sham') this.view = moveOn(this.store.notes, this.view, output)
    else if (this.recall === 'scrambled') this.view = moveOn(this.store.notes, this.view, output, this.random)
  }
}

const fired = (spikes: number[]) => spikes.findIndex((n, j) => j >= CELLS && n > 0) - CELLS

/** Meals with wiring and records frozen, in the same five new rooms for every version. */
export function testHidden(seed: number, net: Net, store: Store, recall: Recall): number {
  const body = makeBody(seed)
  let meals = 0
  for (let r = 0; r < ROOMS; r++) {
    const base = deriveSeed(deriveSeed(seed, 34), r)
    const place = seededRandom(deriveSeed(base, 1))
    const at: World['at'] = [Math.floor(place() * ROOM), Math.floor(place() * ROOM)]
    let world: World = { ...newWorld(place), at }
    if (world.food[0] === at[0] && world.food[1] === at[1]) world.food = [(at[0] + 4) % ROOM, at[1]]
    const noise = seededRandom(deriveSeed(base, 2))
    const senses = new Senses(recall, store, seededRandom(deriveSeed(base, 4)), false)
    let age = 0
    for (let i = 0; i < PER_ROOM; i++) {
      const spikes = fire(net, senses.receive(() => look(world), age), noise)
      const next = move(world, act(spikes, body), seededRandom(deriveSeed(deriveSeed(base, 3), world.meals)))
      world = next.world
      age = next.ate ? 0 : age + 1
      senses.acted(spikes.some((n, j) => j >= CELLS && n > 0) ? fired(spikes) : -1, !next.ate && (recall === 'open' || visible(age)) ? look(world) : null)
    }
    meals += world.meals
  }
  return meals
}

export interface HiddenResult {
  seed: number
  arm: HiddenArm
  meals: number
  life: number[]
  /** Records kept at the end of life. */
  notes: number
  /** Only for the "own" version: the same finished network, tested with each kind of recall. */
  swaps: Partial<Record<Recall, number>>
}

/** One life and its test. The teaching signal is the plain "closer" signal of the second trial, the same rule for every version. */
export function* hiddenLife(seed: number, arm: HiddenArm, pace: number[] = []): Generator<number, { result: HiddenResult; pace: number[]; net: Net; store: Store }> {
  const drive = arm !== 'ownNoDrive'
  const recall: Recall = arm === 'ownNoDrive' ? 'own' : arm
  const { net, body } = createBlank(seed, 'neither')
  const { noise, food, growth } = streams(deriveSeed(seed, 31))
  const store: Store = { notes: [], glimpses: [] }
  const senses = new Senses(recall, store, seededRandom(deriveSeed(seed, 32)), true)
  let world = newWorld(food(0))
  let hunger = 0.5
  let age = 0
  const used: number[] = []
  const life: number[] = []
  for (let moment = 0; moment < LIFE; moment++) {
    if (moment % 50 === 49) yield moment / LIFE
    if (moment % 500 === 0) life.push(0)
    const before = look(world)
    const spikes = fire(net, senses.receive(() => before, age), noise)
    const direction = act(spikes, body)
    const next = move(world, direction, food(world.meals + 1))
    const relief = next.ate ? hunger : 0
    world = next.world
    age = next.ate ? 0 : age + 1
    hunger = next.ate ? 0 : Math.min(1, hunger + RULES.hungerRate)
    if (next.ate) life[life.length - 1]++
    const after = look(world)
    const output = spikes.some((n, j) => j >= CELLS && n > 0) ? fired(spikes) : -1
    senses.acted(output, !next.ate && (recall === 'open' || visible(age)) ? after : null)
    let signal = drive ? RULES.reward * relief : 0
    if (direction !== null && !next.ate) signal += progress(before, after) * MATCHED - RULES.effort
    const grow = drive ? RULES.sprout * 2 * hunger : (pace[moment] ?? RULES.sprout)
    used.push(grow)
    rewire(net, signal, RULES, grow, growth(moment))
  }
  const swaps: HiddenResult['swaps'] = {}
  if (arm === 'own') for (const r of RECALLS) swaps[r] = testHidden(seed, net, store, r)
  return { result: { seed, arm, meals: swaps.own ?? testHidden(seed, net, store, recall), life, notes: store.notes.length, swaps }, pace: used, net, store }
}

export function hiddenSeed(seed: number, arms: readonly HiddenArm[] = HIDDEN_ARMS): HiddenResult[] {
  const own = finish(hiddenLife(seed, 'own'))
  return arms.map((arm) => (arm === 'own' ? own.result : finish(hiddenLife(seed, arm, own.pace)).result))
}

/** A network wired by hand, using records from another life of the same body. Shows how well the task can be done. */
export function wiredHidden(seed: number, store: Store, recall: Recall): number {
  const { net, body } = createBlank(seed, 'neither')
  body.forEach((d, c) => { if (d !== null) for (let i = d; i < CELLS; i += STEPS.length) net.weights[CELLS + c][i] = 1.2 })
  return testHidden(seed, net, store, recall)
}

/** Average paired difference in meals, with an approximate 95% interval. */
export function mealGap(pairs: [number, number][]) {
  const gaps = pairs.map(([a, b]) => a - b)
  const mean = gaps.reduce((x, y) => x + y, 0) / gaps.length
  const margin = (1.96 * Math.sqrt(gaps.reduce((x, y) => x + (y - mean) ** 2, 0) / Math.max(1, gaps.length - 1))) / Math.sqrt(gaps.length)
  return { mean, low: mean - margin, high: mean + margin, pairs: gaps.length }
}
