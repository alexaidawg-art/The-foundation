// HC-19: one small creature run by up to five processes at once. Suggested by Alex: does something change when enough
// of them run together, and what still works, out of habit, when they can no longer share?
import { deriveSeed, gaussian, seededRandom } from './random'

export const CHORUS_PROTOCOL = 'HC-19-v1'
export const PROCESSES = ['sight', 'working', 'episodic', 'drive', 'prediction'] as const
export type Process = (typeof PROCESSES)[number]
export const PROCESS_LABELS: Record<Process, string> = {
  sight: 'Sight', working: 'Working memory', episodic: 'Episodic memory', drive: 'Drive', prediction: 'Prediction',
}
/**
 * together: every process reports every moment, to one shared layer.
 * beat: all report at the same moment, every fifth moment.
 * turns: each reports every fifth moment, one after the other. As many reports as in `beat`, never two at once.
 * apart: every process reports every moment, but each has a private layer. They only add up their votes.
 */
export const MODES = ['together', 'beat', 'turns', 'apart'] as const
export type Mode = (typeof MODES)[number]
export const MODE_LABELS: Record<Mode, string> = {
  together: 'All at once, shared', beat: 'All at once, every 5th moment', turns: 'One after another', apart: 'All at once, not shared',
}

export const ROOM = 7
/** Food and water stay where they are for this long, then both move. */
export const DAY = 150
/** After this long without finding anything, the body is put down somewhere else. */
export const TRIP = 50
export const SEE = 2
export const BLINK = 0.5
const GUST_COST = 0.3
export const LIFE = 60000
export const TEST = 6000
export const MOVES = [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]] as const
export const ACTIONS: number = MOVES.length
/** Inputs of each process, in the order of PROCESSES. The four wall senses are always there. */
export const WIDTH = [15, 10, 10, 3, 5]
export const START = WIDTH.map((_, i) => WIDTH.slice(0, i).reduce((a, b) => a + b, 0))
export const WALLS = WIDTH.reduce((a, b) => a + b, 0)
export const SENSES = WALLS + 4

export interface Spot { x: number; y: number }
/** Used by the second trial only. Without it the world behaves exactly as in the first. */
export interface Fair {
  /** Every kind of chance has its own stream, so that what a creature does cannot shift the others. */
  place: () => number
  drop: () => number
  look: () => number
  gust: () => number
  /** Only the greater need pays. The other thing costs WRONG and ends the trip. */
  choosy: boolean
  /** Rooms are split in two sets: one to learn in, one to be tested in. */
  heldBack: boolean
  /** Sight does not work at all, so nothing that depends on it does either. */
  blind: boolean
}
export const WRONG = 0.3
/** One room in five is kept for testing. */
export const isHeldBack = ([a, b]: [Spot, Spot]) => (3 * (a.y * ROOM + a.x) + (b.y * ROOM + b.x)) % 5 === 0

export interface World {
  fair?: Fair
  random: () => number
  me: Spot
  sites: [Spot, Spot]
  needs: [number, number]
  /** A gust runs along a row or a column at a steady pace and comes back in at the other side. */
  gust: Spot & { dx: number; dy: number }
  seen: [boolean, boolean]
  /** Where each was last seen on this trip, and where each was last found on an earlier one. */
  recent: [Spot | null, Spot | null]
  found: [Spot | null, Spot | null]
  moment: number
  trip: number
  settled: boolean
}

export const spot = (random: () => number): Spot => ({ x: Math.floor(random() * ROOM), y: Math.floor(random() * ROOM) })
export const same = (a: Spot, b: Spot) => a.x === b.x && a.y === b.y

function place(world: World): void {
  const random = world.fair?.place ?? world.random
  do {
    world.sites = [spot(random), spot(random)]
    while (same(...world.sites)) world.sites[1] = spot(random)
  } while (world.fair && isHeldBack(world.sites) !== world.fair.heldBack)
}
function drop(world: World): void {
  do world.me = spot(world.fair?.drop ?? world.random)
  while (world.sites.some((s) => same(s, world.me)))
  world.recent = [null, null]
  world.trip = 0
}
function look(world: World): void {
  const { fair } = world
  world.sites.forEach((s, i) => {
    if (fair) {
      const open = fair.look() < BLINK
      world.seen[i] = open && !fair.blind && Math.max(Math.abs(s.x - world.me.x), Math.abs(s.y - world.me.y)) <= SEE
    } else world.seen[i] = Math.max(Math.abs(s.x - world.me.x), Math.abs(s.y - world.me.y)) <= SEE && world.random() < BLINK
    if (world.seen[i]) world.recent[i] = s
  })
}

export function makeWorld(random: () => number, settled = false, fair?: Fair): World {
  const row = random() < 0.5
  const way = random() < 0.5 ? 1 : -1
  const world: World = {
    fair, random, me: { x: 0, y: 0 }, sites: [{ x: 0, y: 0 }, { x: 0, y: 0 }], needs: [0.5, 0.5],
    gust: { ...spot(random), dx: row ? way : 0, dy: row ? 0 : way }, seen: [false, false], recent: [null, null], found: [null, null], moment: 0, trip: 0, settled,
  }
  place(world)
  drop(world)
  look(world)
  return world
}

const wrap = (v: number) => (v + ROOM) % ROOM

/** Moves the body and the world on by one moment. Returns what it was worth: relief of a need, minus being hit. */
export function act(world: World, action: number): number {
  const [dx, dy] = MOVES[action]
  world.me = { x: Math.max(0, Math.min(ROOM - 1, world.me.x + dx)), y: Math.max(0, Math.min(ROOM - 1, world.me.y + dy)) }
  const g = world.gust
  g.x = wrap(g.x + g.dx)
  g.y = wrap(g.y + g.dy)
  // After crossing the room the gust picks a new lane and direction.
  if ((g.dx && g.x === (g.dx > 0 ? 0 : ROOM - 1)) || (g.dy && g.y === (g.dy > 0 ? 0 : ROOM - 1))) {
    const random = world.fair?.gust ?? world.random
    const row = random() < 0.5
    const way = random() < 0.5 ? 1 : -1
    const lane = Math.floor(random() * ROOM)
    world.gust = { x: row ? (way > 0 ? 0 : ROOM - 1) : lane, y: row ? lane : way > 0 ? 0 : ROOM - 1, dx: row ? way : 0, dy: row ? 0 : way }
  }
  let worth = same(world.gust, world.me) ? -GUST_COST : 0
  world.needs = [Math.min(1, world.needs[0] + 0.02), Math.min(1, world.needs[1] + 0.012)]
  const at = world.sites.findIndex((s) => same(s, world.me))
  if (at >= 0) {
    if (world.fair?.choosy && world.needs[at] < world.needs[1 - at]) worth -= WRONG
    else {
      worth += world.needs[at]
      world.needs[at] = 0
    }
    world.found[at] = world.sites[at]
    drop(world)
  } else if (++world.trip === TRIP) drop(world)
  if (++world.moment % DAY === 0 && !world.settled) {
    place(world)
    drop(world)
  }
  look(world)
  return worth
}

export function toward(out: Float64Array, at: number, from: Spot, to: Spot | null): void {
  if (!to) return
  out[at] = 1
  out[at + 1] = Number(to.x < from.x)
  out[at + 2] = Number(to.x > from.x)
  out[at + 3] = Number(to.y < from.y)
  out[at + 4] = Number(to.y > from.y)
}

/** What each process reports now. A process that is off reports nothing, but still runs: closed off sight still feeds working memory. */
export function report(world: World, process: number, out: Float64Array): void {
  const at = START[process]
  out.fill(0, at, at + WIDTH[process])
  const { me, gust } = world
  // The forecast starts from where the gust is seen to be.
  if (process === 4 && world.fair?.blind) return
  if (process === 0) {
    world.sites.forEach((s, i) => toward(out, at + 5 * i, me, world.seen[i] ? s : null))
    MOVES.forEach(([dx, dy], m) => { out[at + 10 + m] = Number(gust.x === me.x + dx && gust.y === me.y + dy) })
  } else if (process === 1) world.recent.forEach((s, i) => toward(out, at + 5 * i, me, s))
  else if (process === 2) world.found.forEach((s, i) => toward(out, at + 5 * i, me, s))
  else if (process === 3) {
    out[at] = world.needs[0]
    out[at + 1] = world.needs[1]
    out[at + 2] = Math.sign(world.needs[0] - world.needs[1])
  } else {
    // Continues the gust's present course. A new lane cannot be foreseen.
    const next = { x: wrap(gust.x + gust.dx), y: wrap(gust.y + gust.dy) }
    MOVES.forEach(([dx, dy], m) => { out[at + m] = Number(next.x === me.x + dx && next.y === me.y + dy) })
  }
}

export function walls(world: World, out: Float64Array, at = WALLS): void {
  out[at] = Number(world.me.x === 0)
  out[at + 1] = Number(world.me.x === ROOM - 1)
  out[at + 2] = Number(world.me.y === 0)
  out[at + 3] = Number(world.me.y === ROOM - 1)
}

export const SHARED_CELLS = 40
/** Five private layers with together about as many weights as the shared one. */
export const PRIVATE_CELLS = 23
export const RATE = { start: 0.01, end: 0.001 }
export const LOOK_AHEAD = 0.9
export const EXPLORE = 0.1

/** One layer of cells and a value for every action. `allowed` limits what each cell can read. */
export class Layer {
  readonly h: Float64Array
  readonly q = new Float64Array(ACTIONS)
  private readonly w: Float64Array
  private readonly v: Float64Array
  private readonly bias = new Float64Array(ACTIONS)
  private readonly reads: number[][]
  private readonly inputs: number
  constructor(inputs: number, reads: number[][], random: () => number) {
    this.inputs = inputs
    this.reads = reads
    this.h = new Float64Array(reads.length)
    this.w = Float64Array.from({ length: reads.length * (inputs + 1) }, () => gaussian(random) * 0.3)
    this.v = new Float64Array(reads.length * ACTIONS)
  }
  get weights() { return this.reads.reduce((sum, r) => sum + r.length + 1 + ACTIONS, ACTIONS) }
  run(x: Float64Array): Float64Array {
    this.q.set(this.bias)
    for (let c = 0; c < this.reads.length; c++) {
      const at = c * (this.inputs + 1)
      let sum = this.w[at + this.inputs]
      for (const i of this.reads[c]) if (x[i]) sum += this.w[at + i] * x[i]
      this.h[c] = Math.tanh(sum)
      for (let a = 0; a < ACTIONS; a++) this.q[a] += this.v[c * ACTIONS + a] * this.h[c]
    }
    return this.q
  }
  /** How the value of one action changes with each input, after `run`. Only for layers in which every cell reads every input. */
  slopes(action: number): Float64Array {
    const out = new Float64Array(this.inputs)
    for (let c = 0; c < this.reads.length; c++) {
      const push = this.v[c * ACTIONS + action] * (1 - this.h[c] ** 2)
      for (const i of this.reads[c]) out[i] += push * this.w[c * (this.inputs + 1) + i]
    }
    return out
  }
  /** Moves the value of one action by `error`, after `run` with the same input. */
  learn(x: Float64Array, action: number, error: number, rate: number): void {
    const step = rate * error
    for (let c = 0; c < this.reads.length; c++) {
      const at = c * (this.inputs + 1)
      const push = step * this.v[c * ACTIONS + action] * (1 - this.h[c] ** 2)
      this.v[c * ACTIONS + action] += step * this.h[c]
      for (const i of this.reads[c]) if (x[i]) this.w[at + i] += push * x[i]
      this.w[at + this.inputs] += push
    }
    this.bias[action] += step
  }
}

/** What a creature needs from whatever does its learning. */
export interface Net { run(x: Float64Array): Float64Array; learn(x: Float64Array, action: number, error: number, rate: number): void; readonly weights: number }
export interface Creature { on: boolean[]; mode: Mode; layer: Net; held: Float64Array }

export function makeCreature(seed: number, on: boolean[], mode: Mode): Creature {
  const random = seededRandom(deriveSeed(seed, 61))
  const wall = [0, 1, 2, 3].map((i) => WALLS + i)
  const all = Array.from({ length: SENSES }, (_, i) => i)
  const own = (p: number) => [...Array.from({ length: WIDTH[p] }, (_, i) => START[p] + i), ...wall]
  const reads = mode === 'apart'
    ? PROCESSES.flatMap((_, p) => Array.from({ length: PRIVATE_CELLS }, () => own(p)))
    : Array.from({ length: SHARED_CELLS }, () => all)
  return { on, mode, layer: new Layer(SENSES, reads, random), held: new Float64Array(SENSES) }
}

/** Brings the reports up to date, as far as this creature's processes report now. */
export function perceive(creature: Creature, world: World, moment: number): Float64Array {
  creature.on.forEach((on, p) => {
    if (on && (creature.mode === 'turns' ? moment % 5 === p : creature.mode === 'beat' ? moment % 5 === 0 : true)) report(world, p, creature.held)
  })
  walls(world, creature.held)
  return creature.held
}

export const best = (q: Float64Array): number => q.reduce((top, v, a) => (v > q[top] ? a : top), 0)

/** A life of learning by trial, one moment at a time. */
export interface Life { creature: Creature; world: World; random: () => number; x: Float64Array; moment: number; length: number; rate?: { start: number; end: number } }

export function startLife(seed: number, creature: Creature, length = LIFE, world = makeWorld(seededRandom(deriveSeed(seed, 62)))): Life {
  return { creature, world, random: seededRandom(deriveSeed(seed, 63)), x: Float64Array.from(perceive(creature, world, 0)), moment: 0, length }
}

/** Chooses, moves and learns from what came of it. Returns what the moment was worth. */
export function liveOn(life: Life): number {
  const { creature: { layer }, creature, world, random, x } = life
  const q = layer.run(x)
  const action = random() < EXPLORE ? Math.floor(random() * ACTIONS) : best(q)
  const worth = act(world, action)
  const next = Float64Array.from(perceive(creature, world, life.moment + 1))
  const ahead = Math.max(...layer.run(next))
  const { start, end } = life.rate ?? RATE
  const rate = start + (end - start) * Math.min(1, life.moment / life.length)
  layer.learn(x, action, worth + LOOK_AHEAD * ahead - layer.run(x)[action], rate)
  life.x = next
  life.moment++
  return worth
}

export function live(seed: number, creature: Creature, moments = LIFE): void {
  const life = startLife(seed, creature, moments)
  while (life.moment < moments) liveOn(life)
}

/** Worth per 100 moments in separately drawn rooms, with no more learning. One move in twenty is random, so nobody gets stuck. */
export function test(seed: number, choose: (world: World, moment: number) => number, moments = TEST, world = makeWorld(seededRandom(deriveSeed(seed, 64)))): number {
  const random = seededRandom(deriveSeed(seed, 65))
  let worth = 0
  for (let t = 0; t < moments; t++) {
    const action = choose(world, t)
    worth += act(world, random() < 0.05 ? Math.floor(random() * ACTIONS) : action)
  }
  return (worth / moments) * 100
}

/** An upper mark: always knows where both sites are and where the gust will be. Goes for whatever pays most per step. */
export function knowing(world: World): number {
  const next = { x: wrap(world.gust.x + world.gust.dx), y: wrap(world.gust.y + world.gust.dy) }
  const far = (a: Spot, b: Spot) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
  const pay = world.sites.map((s, i) => (world.needs[i] + 0.1) / (far(s, world.me) + 2))
  const goal = world.sites[pay[0] > pay[1] ? 0 : 1]
  const value = MOVES.map(([dx, dy]) => {
    const to = { x: Math.max(0, Math.min(ROOM - 1, world.me.x + dx)), y: Math.max(0, Math.min(ROOM - 1, world.me.y + dy)) }
    return -far(to, goal) - (same(to, next) ? 5 : 0)
  })
  return value.indexOf(Math.max(...value))
}

export const chooser = (creature: Creature) => (world: World, t: number) => best(creature.layer.run(perceive(creature, world, t)))

export interface ChorusResult { seed: number; mode: Mode; /** One digit for each process, in order. */ on: string; score: number }

export function runChorus(seed: number, on: string, mode: Mode, life = LIFE): ChorusResult {
  const creature = makeCreature(seed, [...on].map((c) => c === '1'), mode)
  live(seed, creature, life)
  creature.held.fill(0)
  return { seed, mode, on, score: test(seed, chooser(creature)) }
}

/** How long the finished creature practices in one room whose food and water never move. */
export const PRACTICE = [0, 1000, 5000, 20000, 60000] as const
export const HABIT_SENSES = ROOM * ROOM + 2
export const HABIT_CELLS = 40

/** All that the habit gets: the place in the room, and which need is greater. No memory, no sight, no reports. */
export function habitSenses(world: World, out = new Float64Array(HABIT_SENSES)): Float64Array {
  out.fill(0)
  out[world.me.y * ROOM + world.me.x] = 1
  out[ROOM * ROOM + Number(world.needs[0] > world.needs[1])] = 1
  return out
}

export interface HabitResult {
  seed: number
  /** The shared layer steers: in the practiced room and in a new one. */
  whole: [number, number]
  /** The reports are cut off and the habit steers, for each amount of practice. */
  cut: { practice: number; home: number; away: number }[]
}

/**
 * The habit is a second layer that watches the first and copies how it values each move. Afterwards the reports are cut.
 * It has no way to know where things are in a new room, so failing there is expected by design. How much it keeps at home is not.
 */
export function runHabit(seed: number, life = LIFE, practice: readonly number[] = PRACTICE): HabitResult {
  const creature = makeCreature(seed, PROCESSES.map(() => true), 'together')
  live(seed, creature, life)
  const random = seededRandom(deriveSeed(seed, 71))
  const home = makeWorld(seededRandom(deriveSeed(seed, 72)), true)
  const sites = home.sites
  const away = makeWorld(seededRandom(deriveSeed(seed, 73)), true).sites
  const room = (where: [Spot, Spot]) => {
    const world = makeWorld(seededRandom(deriveSeed(seed, 74)), true)
    world.sites = where
    drop(world)
    look(world)
    return world
  }
  const steer = chooser(creature)
  const score = (choose: (world: World, moment: number) => number, where: [Spot, Spot]) => {
    creature.held.fill(0)
    return test(seed, choose, TEST, room(where))
  }
  const whole: [number, number] = [score(steer, sites), score(steer, away)]
  const all = Array.from({ length: HABIT_SENSES }, (_, i) => i)
  const habit = new Layer(HABIT_SENSES, Array.from({ length: HABIT_CELLS }, () => all), random)
  const byHabit = (world: World) => best(habit.run(habitSenses(world)))
  const cut: HabitResult['cut'] = []
  let t = 0
  for (const until of practice) {
    creature.held.fill(0)
    for (; t < until; t++) {
      const q = creature.layer.run(perceive(creature, home, t))
      const x = habitSenses(home)
      for (let a = 0; a < ACTIONS; a++) habit.learn(x, a, q[a] - habit.run(x)[a], 0.02)
      act(home, random() < EXPLORE ? Math.floor(random() * ACTIONS) : best(q))
    }
    cut.push({ practice: until, home: score(byHabit, sites), away: score(byHabit, away) })
  }
  return { seed, whole, cut }
}
