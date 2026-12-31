// HC-15, second trial: do recorded memories teach the network anything that a plain "closer" signal does not?
// Same network, body and rules as the first trial. New: the plain signal, separate random streams, and a test in new rooms.
import {
  act, CELLS, createBlank, finish, fire, likeness, look, makeBody, meaningless, move, newWorld, recall, recordDonor, ROOM, room, RULES,
  scramble, STEPS, TARGETS, type Memory, type Net, type World,
} from './blank'
import { deriveSeed, seededRandom } from './random'

export const SIGNAL_PROTOCOL = 'HC-15-v2'
export const ARMS = ['memory', 'scrambled', 'meaningless', 'closer', 'closerFull', 'memoryNoDrive', 'closerNoDrive'] as const
export type Arm = (typeof ARMS)[number]
export const ARM_LABELS: Record<Arm, string> = {
  memory: 'Memory and drive',
  scrambled: 'Scrambled memory and drive',
  meaningless: 'Meaningless memory and drive',
  closer: 'No memory: "closer" signal and drive',
  closerFull: 'No memory: stronger "closer" signal and drive',
  memoryNoDrive: 'Memory, no drive',
  closerNoDrive: 'No memory: "closer" signal, no drive',
}
const HAS_DRIVE = (arm: Arm) => !arm.endsWith('NoDrive')

/**
 * Strength of the plain signal. This is the average size of the memory signal on a step that changed the view,
 * measured in the memory arm alone on seeds 1 to 8, so that neither arm is simply paid more.
 */
export const MATCHED = 0.58

export type Rules = Pick<typeof RULES, 'learn' | 'fade' | 'sprout'>
/** Checks that the answer does not hang on one setting. `base` is the first trial's. */
export const SETTINGS: Record<string, Partial<Rules>> = {
  base: {},
  slowLearning: { learn: 2 },
  fastLearning: { learn: 8 },
  slowFading: { fade: 0.015 },
  fastFading: { fade: 0.06 },
  lessGrowth: { sprout: 0.2 },
  moreGrowth: { sprout: 0.8 },
}

export const LIFE = 5000
export const ROOMS = 5
export const PER_ROOM = 100
/** Meals in 500 moments that count as having learned, as in the first trial. */
export const LEARNED = 25

const distance = (view: number[]) => view.reduce((sum, v) => sum + v, 0)

/** 1 when a step brought the food closer, -1 when it took it further away, 0 when nothing changed. */
export function progress(before: number[], after: number[]): number {
  const change = distance(before) - distance(after)
  return Math.abs(change) < 1e-9 ? 0 : Math.sign(change)
}

function memoriesOf(seed: number, arm: Arm): Memory[] {
  if (arm.startsWith('closer')) return []
  const memories = recordDonor(seed)
  if (arm === 'scrambled') return scramble(memories, seed)
  return arm === 'meaningless' ? meaningless(memories, seed) : memories
}

/** Separate random streams, so what one version does cannot change another's noise, growth or food. */
export function streams(seed: number) {
  return {
    noise: seededRandom(deriveSeed(seed, 21)),
    /** Where the nth food appears. Placement may need several draws, so each has a stream of its own. */
    food: (n: number) => seededRandom(deriveSeed(deriveSeed(seed, 22), n)),
    growth: (moment: number) => seededRandom(deriveSeed(deriveSeed(seed, 23), moment)),
  }
}

/** Meals eaten with the wiring frozen, over new rooms with new food. Every version gets the same rooms. */
export function testInNewRooms(seed: number, choose: (view: number[], random: () => number) => number | null): number {
  let meals = 0
  for (let r = 0; r < ROOMS; r++) {
    const base = deriveSeed(deriveSeed(seed, 24), r)
    const place = seededRandom(deriveSeed(base, 1))
    const at: World['at'] = [Math.floor(place() * ROOM), Math.floor(place() * ROOM)]
    let world: World = { ...newWorld(place), at }
    if (world.food[0] === at[0] && world.food[1] === at[1]) world.food = [(at[0] + 4) % ROOM, at[1]]
    const noise = seededRandom(deriveSeed(base, 2))
    for (let i = 0; i < PER_ROOM; i++) {
      world = move(world, choose(look(world), noise), seededRandom(deriveSeed(deriveSeed(base, 3), world.meals))).world
    }
    meals += world.meals
  }
  return meals
}

export const testNet = (seed: number, net: Net) => testInNewRooms(seed, (view, random) => act(fire(net, view, random), makeBody(seed)))
/** Fires one of the eight outputs at random every moment. Four of them do nothing. */
export const testRandom = (seed: number) => testInNewRooms(seed, (_, random) => makeBody(seed)[Math.floor(random() * 8)])
/** Wired by hand to walk toward the food. */
export function testWired(seed: number): number {
  const { net, body } = createBlank(seed, 'neither')
  body.forEach((d, c) => { if (d !== null) for (let i = d; i < CELLS; i += STEPS.length) net.weights[CELLS + c][i] = 1.2 })
  return testNet(seed, net)
}

export interface SignalResult {
  seed: number
  arm: Arm
  setting: string
  /** Meals in new rooms with the wiring frozen. */
  meals: number
  /** Meals during life, for each 500 moments. */
  life: number[]
  /** Average size of the teaching signal on steps that changed the view. */
  strength: number
}

interface SignalLife { result: SignalResult; pace: number[] }

/** Strengthens or fades every connection by the teaching signal, then lets new ones sprout at random places. */
export function rewire(net: Net, signal: number, rules: Rules, grow: number, random: () => number, fits: (net: Net, target: number, cell: number) => boolean = room): void {
  for (let j = 0; j < TARGETS; j++) {
    for (let i = 0; i < CELLS; i++) {
      const w = net.weights[j][i]
      if (!w) continue
      const grown = w * (1 - (w >= RULES.settled ? RULES.settledFade : rules.fade)) + rules.learn * signal * net.used[j][i]
      net.weights[j][i] = grown < RULES.drop ? 0 : Math.min(RULES.max, grown)
      if (!net.weights[j][i]) net.used[j][i] = 0
    }
  }
  for (; grow > 0 && random() < grow; grow--) {
    const j = Math.floor(random() * TARGETS)
    const i = Math.floor(random() * CELLS)
    if (i !== j && !net.weights[j][i] && fits(net, j, i)) net.weights[j][i] = RULES.start
  }
}

/** One life and its test. Without a drive, growth follows `pace`, the pace of the memory version with the same seed. */
export function* signalLife(seed: number, arm: Arm, setting = 'base', pace: number[] = []): Generator<number, SignalLife> {
  const rules: Rules = { ...RULES, ...SETTINGS[setting] }
  const drive = HAS_DRIVE(arm)
  const memories = memoriesOf(seed, arm)
  const recalled = new Map<string, number[]>()
  const { net, body } = createBlank(seed, 'neither')
  const { noise, food, growth } = streams(seed)
  let world = newWorld(food(0))
  let hunger = 0.5
  let strength = 0
  let steps = 0
  const used: number[] = []
  const life: number[] = []
  for (let moment = 0; moment < LIFE; moment++) {
    if (moment % 50 === 49) yield moment / LIFE
    if (moment % 500 === 0) life.push(0)
    const view = look(world)
    const direction = act(fire(net, view, noise), body)
    const next = move(world, direction, food(world.meals + 1))
    const relief = next.ate ? hunger : 0
    world = next.world
    hunger = next.ate ? 0 : Math.min(1, hunger + RULES.hungerRate)
    if (next.ate) life[life.length - 1]++

    let signal = drive ? RULES.reward * relief : 0
    if (direction !== null && !next.ate) {
      const after = look(world)
      let lesson = progress(view, after) * (arm === 'closerFull' ? 1 : MATCHED)
      if (memories.length) {
        const key = view.join()
        if (!recalled.has(key)) recalled.set(key, recall(memories, view))
        lesson = likeness(after.map((v, s) => v - view[s]), recalled.get(key)!)
      }
      if (after.some((v, s) => v !== view[s])) {
        strength += Math.abs(lesson)
        steps++
      }
      signal += lesson - RULES.effort
    }
    const grow = drive ? rules.sprout * 2 * hunger : (pace[moment] ?? rules.sprout)
    used.push(grow)
    rewire(net, signal, rules, grow, growth(moment))
  }
  return { result: { seed, arm, setting, meals: testNet(seed, net), life, strength: steps ? strength / steps : 0 }, pace: used }
}

export const runSignalLife = (seed: number, arm: Arm, setting?: string, pace?: number[]) => finish(signalLife(seed, arm, setting, pace))

/** Every requested version of one seed. The memory version always runs, because the others may need its pace. */
export function signalSeed(seed: number, arms: readonly Arm[] = ARMS, setting = 'base'): SignalResult[] {
  const { result, pace } = runSignalLife(seed, 'memory', setting)
  return arms.map((arm) => (arm === 'memory' ? result : runSignalLife(seed, arm, setting, pace).result))
}

export interface SignalRow { arm: Arm; setting: string; lives: number; learned: number; meals: number }

export function summarizeSignal(results: SignalResult[]): SignalRow[] {
  const rows: SignalRow[] = []
  for (const r of results) {
    let row = rows.find((x) => x.arm === r.arm && x.setting === r.setting)
    if (!row) rows.push(row = { arm: r.arm, setting: r.setting, lives: 0, learned: 0, meals: 0 })
    row.lives++
    row.learned += Number(r.meals >= LEARNED)
    row.meals += r.meals
  }
  return rows.map((row) => ({ ...row, meals: row.meals / row.lives }))
}

/** Seeds where only one of two versions learned, and the exact two-sided chance of a split at least that uneven. */
export function paired(results: SignalResult[], a: Arm, b: Arm, setting = 'base') {
  const learned = (arm: Arm) => new Map(results.filter((r) => r.arm === arm && r.setting === setting).map((r) => [r.seed, r.meals >= LEARNED]))
  const second = learned(b)
  let onlyA = 0
  let onlyB = 0
  for (const [seed, yes] of learned(a)) {
    if (!second.has(seed) || yes === second.get(seed)) continue
    if (yes) onlyA++
    else onlyB++
  }
  const n = onlyA + onlyB
  let term = 0.5 ** n
  let tail = 0
  for (let k = 0; k <= Math.min(onlyA, onlyB); k++) {
    tail += term
    term *= (n - k) / (k + 1)
  }
  // The difference in the share that learned, with an approximate 95% interval for paired yes-or-no outcomes.
  const total = [...learned(a).keys()].filter((seed) => second.has(seed)).length
  const difference = (onlyA - onlyB) / total
  const margin = (1.96 * Math.sqrt(n - (onlyA - onlyB) ** 2 / total)) / total
  return { onlyA, onlyB, p: Math.min(1, 2 * tail), difference, low: difference - margin, high: difference + margin }
}
