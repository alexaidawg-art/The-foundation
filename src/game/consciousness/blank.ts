// HC-15: a small spiking network with no connection to its outputs.
// It can only grow, strengthen, weaken and drop connections at random places. Nothing tells it which targets are outputs.
// Two signals can make a connection last: a fall in hunger, and a change in the view that matches a memory.
import { deriveSeed, gaussian, seededRandom } from './random'

export const BLANK_PROTOCOL = 'HC-15-v1'
export const CELLS = 24
export const CHANNELS = 8
/** A new connection can land on any of these. The channels are the last eight, and four of them do nothing. */
export const TARGETS = CELLS + CHANNELS
/** The room is a square of this many tiles, with walls. */
export const ROOM = 9
const TICKS = 20 // of 5 ms, so one moment is 100 ms

export const RULES = {
  leak: 0.8, // membrane left after a tick
  drive: 0.42, // input per unit of sensor strength
  noise: 0.12,
  trace: 0.7, // memory of a recent input spike, per tick
  sprout: 0.4, // new connections per moment, on average
  start: 0.9, // weight of a new connection
  max: 5,
  fade: 0.03, // share of every weight lost per moment
  settled: 1, // a connection that has grown this strong fades more slowly
  settledFade: 0.001,
  drop: 0.4, // connections weaker than this are removed
  learn: 4,
  linger: 0, // how much of a connection's recent use still counts in the next moment
  reward: 4, // strength of a fall in hunger, compared with a perfect memory match
  hungerRate: 0.01,
  effort: 0.1, // every movement costs this much, so useless ones are not free
  incoming: 6, // a new connection is refused if its target would then receive more than this
  outgoing: 2, // or if its cell would then send more than this. Neither limits how strong connections grow later
}

export const TWINS = ['full', 'memoryOnly', 'driveOnly', 'neither', 'scrambled', 'otherBody'] as const
/** Added after the first trial, because scrambled memories still showed food getting closer. */
export const FOLLOW_UP = ['full', 'scrambled', 'noise'] as const
export type Twin = (typeof TWINS)[number] | 'noise'
export const TWIN_LABELS: Record<Twin, string> = {
  full: 'Memory and drive',
  memoryOnly: 'Memory, no drive',
  driveOnly: 'Drive, no memory',
  neither: 'Neither',
  scrambled: 'Scrambled memory and drive',
  otherBody: 'Misaligned donor (steps turned 90°), and drive',
  noise: 'Meaningless memory and drive',
}
const HAS_DRIVE: Record<Twin, boolean> = { full: true, memoryOnly: false, driveOnly: true, neither: false, scrambled: true, otherBody: true, noise: true }

type Vec = [number, number]
/** Right, down, left, up. */
export const STEPS: Vec[] = [[1, 0], [0, 1], [-1, 0], [0, -1]]

export interface Memory { view: number[]; change: number[] }

export interface World { at: Vec; food: Vec; meals: number }

/** How far away the food is in each direction, from 0 to 1. This is all the network can sense. */
export function look({ at, food }: World): number[] {
  return STEPS.map(([dx, dy]) => Math.max(0, (food[0] - at[0]) * dx + (food[1] - at[1]) * dy) / (ROOM - 1))
}

export function placeFood(at: Vec, random: () => number): Vec {
  for (;;) {
    const food: Vec = [Math.floor(random() * ROOM), Math.floor(random() * ROOM)]
    if (food[0] !== at[0] || food[1] !== at[1]) return food
  }
}

export function newWorld(random: () => number): World {
  const at: Vec = [(ROOM - 1) / 2, (ROOM - 1) / 2]
  return { at, food: placeFood(at, random), meals: 0 }
}

/** Which channel moves the body in which direction. Different for every body, and never shown to the network. */
export function makeBody(seed: number): (number | null)[] {
  const random = seededRandom(deriveSeed(seed, 1))
  const map: (number | null)[] = [0, 1, 2, 3, null, null, null, null]
  for (let i = map.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[map[i], map[j]] = [map[j], map[i]]
  }
  return map
}

export interface Net {
  /** Fixed input wiring: strength from each of the four senses to each cell. */
  input: number[][]
  /** weights[target][cell], 0 when there is no connection. */
  weights: number[][]
  used: number[][]
}

const grid = () => Array.from({ length: TARGETS }, () => new Array<number>(CELLS).fill(0))

export function makeNet(seed: number): Net {
  const random = seededRandom(deriveSeed(seed, 2))
  // Each cell prefers one sense and weakly hears the others.
  const input = Array.from({ length: CELLS }, (_, i) => STEPS.map((_, s) => (i % 4 === s ? 0.8 + 0.4 * random() : 0.15 * random())))
  return { input, weights: grid(), used: grid() }
}

/** Activity that is still going when a moment ends. Without it, every moment starts from silence. */
export interface Afterglow { voltage: number[]; trace: number[]; last: number[]; /** How much each spike holds back every cell in the next tick. */ calm: number }

/** Runs the spiking network for one moment. Returns how often each target fired, and records which connections were used. */
export function fire(net: Net, view: number[], random: () => number, glow?: Afterglow): number[] {
  const voltage = glow?.voltage ?? new Array<number>(TARGETS).fill(0)
  const trace = glow?.trace ?? new Array<number>(CELLS).fill(0)
  const spikes = new Array<number>(TARGETS).fill(0)
  const current = net.input.map((weights) => weights.reduce((sum, w, s) => sum + w * (view[s] > 0 ? 0.5 + 0.5 * view[s] : 0), 0) * RULES.drive)
  let last: number[] = glow?.last ?? []
  let acting = -1
  for (const row of net.used) for (let i = 0; i < CELLS; i++) row[i] *= RULES.linger
  for (let t = 0; t < TICKS; t++) {
    const now: number[] = []
    for (let i = 0; i < CELLS; i++) trace[i] *= RULES.trace
    for (const i of last) trace[i] = 1
    for (let j = 0; j < TARGETS; j++) {
      // The first channel to fire holds the others silent for the rest of the moment.
      if (j >= CELLS && acting >= 0 && j !== acting) continue
      let v = voltage[j] * RULES.leak
      for (const i of last) v += net.weights[j][i]
      // Only cells hear the senses and have noise of their own. A channel is silent until something connects to it.
      if (j < CELLS) v += current[j] + RULES.noise * gaussian(random) - (glow ? glow.calm * last.length : 0)
      if (v >= 1) {
        voltage[j] = 0
        spikes[j]++
        if (j < CELLS) now.push(j)
        else acting = j
        // Hebbian timing: connections whose cell fired just before the target did are marked as used.
        for (let i = 0; i < CELLS; i++) if (net.weights[j][i] > 0) net.used[j][i] += trace[i] / TICKS
      } else {
        voltage[j] = Math.max(-1, v)
      }
    }
    last = now
  }
  if (glow) glow.last = last
  return spikes
}

/** The channel that fired moves the body by one step, if it is a channel that does anything. */
export function act(spikes: number[], body: (number | null)[]): number | null {
  const channel = spikes.findIndex((n, j) => j >= CELLS && n > 0)
  return channel < 0 ? null : body[channel - CELLS]
}

export function move(world: World, direction: number | null, random: () => number): { world: World; ate: boolean } {
  if (direction === null) return { world, ate: false }
  const inside = (v: number) => Math.min(ROOM - 1, Math.max(0, v))
  const at: Vec = [inside(world.at[0] + STEPS[direction][0]), inside(world.at[1] + STEPS[direction][1])]
  if (at[0] !== world.food[0] || at[1] !== world.food[1]) return { world: { ...world, at }, ate: false }
  return { world: { at, food: placeFood(at, random), meals: world.meals + 1 }, ate: true }
}

/**
 * Records a donor: a network of the same kind that is already connected to its outputs.
 * Its body is always shuffled differently from the learner's.
 * With `turn` 1, its steps are also turned 90° from where its network aims, so its memories show the wrong way to reach food.
 * A memory holds only what was seen before and how the view then changed. It does not say which channel fired.
 */
export function recordDonor(seed: number, count = 200, turn = 0): Memory[] {
  const random = seededRandom(deriveSeed(seed, 3))
  const body = makeBody(deriveSeed(seed, 4))
  const net = makeNet(deriveSeed(seed, 5))
  body.forEach((direction, c) => {
    if (direction !== null) for (let i = direction; i < CELLS; i += 4) net.weights[CELLS + c][i] = 0.5
  })
  const turned = body.map((d) => (d === null ? null : (d + turn) % 4))
  let world = newWorld(random)
  const memories: Memory[] = []
  for (let i = 0; memories.length < count && i < count * 20; i++) {
    const view = look(world)
    const next = move(world, act(fire(net, view, random), turned), random)
    const after = look(next.world)
    if (!next.ate && next.world !== world) memories.push({ view, change: after.map((v, s) => v - view[s]) })
    // A turned donor can circle for ever, so the food is moved now and then.
    world = i % 25 === 24 ? { ...next.world, food: placeFood(next.world.at, random) } : next.world
  }
  return memories
}

export function scramble(memories: Memory[], seed: number): Memory[] {
  const random = seededRandom(deriveSeed(seed, 6))
  const changes = memories.map((m) => m.change)
  for (let i = changes.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[changes[i], changes[j]] = [changes[j], changes[i]]
  }
  return memories.map((m, i) => ({ view: m.view, change: changes[i] }))
}

/** Same numbers, but each change is spread over random senses with random signs, so no direction is left in it. */
export function meaningless(memories: Memory[], seed: number): Memory[] {
  const random = seededRandom(deriveSeed(seed, 8))
  return memories.map(({ view, change }) => {
    const order = change.map((v) => ({ v, key: random() })).sort((a, b) => a.key - b.key)
    return { view, change: order.map(({ v }) => (random() < 0.5 ? -v : v)) }
  })
}

/** What the most similar memories say happens next to a view like this one. */
export function recall(memories: Memory[], view: number[]): number[] {
  const distance = (m: Memory) => m.view.reduce((sum, v, s) => sum + (v - view[s]) ** 2, 0)
  const near = memories.map((m) => ({ m, d: distance(m) })).sort((a, b) => a.d - b.d).slice(0, 5)
  return view.map((_, s) => near.reduce((sum, { m }) => sum + m.change[s], 0) / Math.max(1, near.length))
}

/** From -1 (the opposite of the memory) to 1 (just like it). Zero when nothing changed. */
export function likeness(a: number[], b: number[]): number {
  const dot = a.reduce((sum, v, i) => sum + v * b[i], 0)
  const size = Math.hypot(...a) * Math.hypot(...b)
  return size > 1e-9 ? dot / size : 0
}

export interface Blank {
  seed: number
  twin: Twin
  body: (number | null)[]
  net: Net
  world: World
  hunger: number
  memories: Memory[]
  recalled: Map<string, number[]>
  moment: number
  sprouted: number
  drive: boolean
  /** New connections per moment, copied from the full version, for a twin whose hunger does not set the pace. */
  pace: number[]
  random: () => number
}

export function memoriesFor(seed: number, twin: Twin): Memory[] {
  if (twin === 'driveOnly' || twin === 'neither') return []
  if (twin === 'otherBody') return recordDonor(seed, 200, 1)
  const memories = recordDonor(seed)
  if (twin === 'noise') return meaningless(memories, seed)
  return twin === 'scrambled' ? scramble(memories, seed) : memories
}

export function createBlank(seed: number, twin: Twin, pace: number[] = []): Blank {
  const random = seededRandom(deriveSeed(seed, 7))
  return {
    seed, twin, body: makeBody(seed), net: makeNet(seed), world: newWorld(random), hunger: 0.5,
    memories: memoriesFor(seed, twin), recalled: new Map(), moment: 0, sprouted: 0, drive: HAS_DRIVE[twin], pace, random,
  }
}

/** Admission test for new connections only. Strengthened connections can exceed both thresholds, and then they crowd out new ones. */
export function room({ weights }: Net, target: number, cell: number): boolean {
  const incoming = weights[target].reduce((sum, w) => sum + w, 0)
  const outgoing = weights.reduce((sum, row) => sum + row[cell], 0)
  return incoming + RULES.start <= RULES.incoming && outgoing + RULES.start <= RULES.outgoing
}

const growth = (b: Blank) => RULES.sprout * 2 * b.hunger

/** One moment: sense, fire, perhaps move, then keep or lose connections. With `plastic` off, the wiring is left alone. */
export function stepBlank(b: Blank, plastic = true): { direction: number | null; ate: boolean } {
  const { net, random } = b
  const view = look(b.world)
  const direction = act(fire(net, view, random), b.body)
  const { world, ate } = move(b.world, direction, random)
  const relief = ate ? b.hunger : 0
  b.world = world
  b.moment++
  b.hunger = ate ? 0 : Math.min(1, b.hunger + RULES.hungerRate)
  if (!plastic) return { direction, ate }

  let keep = b.drive ? RULES.reward * relief : 0
  if (b.memories.length && direction !== null && !ate) {
    const key = view.join()
    if (!b.recalled.has(key)) b.recalled.set(key, recall(b.memories, view))
    const after = look(world)
    keep += likeness(after.map((v, s) => v - view[s]), b.recalled.get(key)!)
  }
  // Eating is not charged for the step that led to it.
  const signal = direction === null || ate ? keep : keep - RULES.effort
  for (let j = 0; j < TARGETS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const w = net.weights[j][i]
      if (!w) continue
      const next = w * (1 - (w >= RULES.settled ? RULES.settledFade : RULES.fade)) + RULES.learn * signal * net.used[j][i]
      net.weights[j][i] = next < RULES.drop ? 0 : Math.min(RULES.max, next)
      if (!net.weights[j][i]) net.used[j][i] = 0
    }
  }
  // Hunger sets the pace of growth when there is a drive. Otherwise the pace is copied.
  let grow = b.drive ? growth(b) : (b.pace[b.moment - 1] ?? RULES.sprout)
  for (; grow > 0; grow--) {
    if (random() >= grow) break
    const j = Math.floor(random() * TARGETS)
    const i = Math.floor(random() * CELLS)
    if (i !== j && !net.weights[j][i] && room(net, j, i)) {
      net.weights[j][i] = RULES.start
      b.sprouted++
    }
  }
  return { direction, ate }
}

export const LIFE = 5000
export const TEST = 500
/** Meals in the test, out of about 80 for a network wired by hand, that count as having learned to move with purpose. */
export const LEARNED = 25
export type Lesion = 'none' | 'memory' | 'drive'

export interface BlankResult {
  seed: number
  twin: Twin
  lesion: Lesion
  /** Meals in each stretch of TEST moments while the wiring could change. */
  meals: number[]
  /** Moment at the end of the first stretch with at least LEARNED meals. */
  learnedBy: number | null
  /** Meals in TEST moments with the wiring frozen. */
  frozen: number
  sprouted: number
  /** Strength from each sense to the channel that moves the body 0, 1, 2 or 3 quarter turns from it, then to dead channels. */
  wiring: number[]
}

export function wiringByTurn(b: Blank): number[] {
  const sums = [0, 0, 0, 0, 0]
  b.body.forEach((direction, c) => {
    b.net.weights[CELLS + c].forEach((w, i) => { sums[direction === null ? 4 : (direction - (i % 4) + 4) % 4] += w })
  })
  return sums
}

interface Life { result: BlankResult; pace: number[] }

/** One life, then a test with frozen wiring. A lesion removes one mechanism halfway and leaves the wiring as it is. */
export function* lifeInSteps(seed: number, twin: Twin, pace?: number[], lesion: Lesion = 'none'): Generator<number, Life> {
  const b = createBlank(seed, twin, pace)
  const used: number[] = []
  const meals: number[] = []
  for (let i = 0; i < LIFE; i++) {
    if (i % 50 === 49) yield i / (LIFE + TEST)
    if (i === LIFE / 2 && lesion === 'memory') b.memories = []
    if (i === LIFE / 2 && lesion === 'drive') b.drive = false
    if (i % TEST === 0) meals.push(0)
    if (stepBlank(b).ate) meals[meals.length - 1]++
    used.push(growth(b))
  }
  const wiring = wiringByTurn(b)
  const first = meals.findIndex((n) => n >= LEARNED)
  const before = b.world.meals
  for (let i = 0; i < TEST; i++) stepBlank(b, false)
  return {
    result: { seed, twin, lesion, meals, learnedBy: first < 0 ? null : (first + 1) * TEST, frozen: b.world.meals - before, sprouted: b.sprouted, wiring },
    pace: used,
  }
}

export function finish<T>(work: Generator<number, T>): T {
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}

export const runLife = (seed: number, twin: Twin, pace?: number[], lesion?: Lesion) => finish(lifeInSteps(seed, twin, pace, lesion))

/**
 * Every twin gets the same body, starting network and random seed. One generator serves noise, sprouting and food,
 * so twins see different food and noise once their lives diverge.
 */
export function* blankExperiment(first: number, seeds: number, lesions = true): Generator<number, BlankResult[]> {
  const others = [...TWINS.slice(1), 'noise'] as Twin[]
  const total = seeds * (1 + others.length + (lesions ? 2 : 0))
  const results: BlankResult[] = []
  function* live(...args: Parameters<typeof lifeInSteps>): Generator<number, Life> {
    const work = lifeInSteps(...args)
    let step = work.next()
    for (; !step.done; step = work.next()) yield (results.length + step.value) / total
    results.push(step.value.result)
    return step.value
  }
  for (let i = 0; i < seeds; i++) {
    const seed = (first + i) >>> 0
    const { pace } = yield* live(seed, 'full')
    for (const twin of others) yield* live(seed, twin, pace)
    if (lesions) for (const lesion of ['memory', 'drive'] as const) yield* live(seed, 'full', pace, lesion)
  }
  return results
}

export interface BlankRow { twin: Twin; lesion: Lesion; lives: number; learned: number; meals: number }

export function summarizeBlank(results: BlankResult[]): BlankRow[] {
  const rows: BlankRow[] = []
  for (const r of results) {
    let row = rows.find((x) => x.twin === r.twin && x.lesion === r.lesion)
    if (!row) rows.push(row = { twin: r.twin, lesion: r.lesion, lives: 0, learned: 0, meals: 0 })
    row.lives++
    row.learned += Number(r.frozen >= LEARNED)
    row.meals += r.frozen
  }
  return rows.map((row) => ({ ...row, meals: row.meals / row.lives }))
}

/** The network living in the chamber. */
export interface LiveBlank { net: Blank; speed: number; owed: number; recent: boolean[] }
export const SPEEDS = [10, 100, 600]

export function createLiveBlank(seed = 2026, twin: Twin = 'full', speed = SPEEDS[0]): LiveBlank {
  return { net: createBlank(seed, twin), speed, owed: 0, recent: [] }
}

/** Advances the network in place. */
export function tickBlank(live: LiveBlank, dt: number): void {
  live.owed += dt * live.speed
  for (; live.owed >= 1; live.owed--) {
    live.recent.push(stepBlank(live.net).ate)
    if (live.recent.length > TEST) live.recent.shift()
  }
}

export function blankReport({ net, recent }: LiveBlank): string {
  const links = net.net.weights.slice(CELLS).flat().filter((w) => w > 0).length
  return `Moment ${net.moment}: ${links} ${links === 1 ? 'connection' : 'connections'} to the outputs. ${recent.filter(Boolean).length} meals in the last ${recent.length} moments.`
}
