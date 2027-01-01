import { deriveSeed, seededRandom } from './random.ts'

/** Headless navigation benchmark. 1 = wall; coordinates and goal beacon are common observations. */
export const SIDE = 11
export const CELLS = SIDE * SIDE
export const TRANSFER_CAP = 150
export const HABIT_CAP = 100
export const HABIT_TRIGGER = 3
export const TRAIN_MAPS = 48
export const TRANSFER_FAMILIES = ['open', 'maze', 'loop', 'moving'] as const
export type LayoutFamily = typeof TRANSFER_FAMILIES[number]
export const TRANSFER_ARMS = ['trained', 'greedy', 'optimistic', 'oracle'] as const
export type TransferArm = typeof TRANSFER_ARMS[number]
export const HABIT_ARMS = ['habit', 'replan', 'hybrid'] as const
export type HabitArm = typeof HABIT_ARMS[number]
export type Grid = number[]
export type Action = 0 | 1 | 2 | 3 | 4

const DIRS = [-SIDE, 1, SIDE, -1]
const ACTIONS: Action[] = [0, 1, 2, 3]
const manhattan = (a: number, b: number) => Math.abs(a % SIDE - b % SIDE) + Math.abs(Math.floor(a / SIDE) - Math.floor(b / SIDE))
const choose = <T>(items: readonly T[], random: () => number): T => items[Math.floor(random() * items.length)]
const move = (p: number, a: Action): number => a === 4 ? p : p + DIRS[a]
const interior = (p: number) => p % SIDE > 0 && p % SIDE < SIDE - 1 && Math.floor(p / SIDE) > 0 && Math.floor(p / SIDE) < SIDE - 1
const interiorCells = Array.from({ length: CELLS }, (_, p) => p).filter(interior)
function room(): Grid { return Array.from({ length: CELLS }, (_, p) => interior(p) ? 0 : 1) }
function shuffled<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]] }
  return out
}
export function fingerprint(grid: Grid): string {
  // Complete occupancy bitstring; unlike a short hash, equality proves exact layout equality.
  return grid.join('')
}
export function hashGrid(grid: Grid): string {
  let h = 2166136261
  for (const v of grid) h = Math.imul(h ^ v, 16777619)
  return (h >>> 0).toString(16).padStart(8, '0')
}
export function makeGrid(family: LayoutFamily, random: () => number): Grid {
  const g = room()
  if (family === 'open' || family === 'moving') {
    for (const p of shuffled(interiorCells, random).slice(0, 9)) g[p] = 1
  } else if (family === 'maze') {
    g.fill(1)
    const start = 12
    g[start] = 0
    const stack = [start]
    while (stack.length) {
      const p = stack[stack.length - 1]
      const next = shuffled(DIRS, random).filter(d => interior(p + 2 * d) && g[p + 2 * d])
      if (!next.length) { stack.pop(); continue }
      const d = next[0]
      g[p + d] = 0
      g[p + 2 * d] = 0
      stack.push(p + 2 * d)
    }
  } else {
    // Two hollow rectangular obstacles; variable dimensions leave multiple traversable loops.
    // Small irregularities create independently generated, not reused, ring-like layouts.
    const top = 2 + Math.floor(random() * 2)
    const bottom = 7 + Math.floor(random() * 2)
    const left = 2 + Math.floor(random() * 2)
    const right = 7 + Math.floor(random() * 2)
    for (let y = top; y <= bottom; y++) for (let x = left; x <= right; x++) {
      if (x === left || x === right || y === top || y === bottom) g[y * SIDE + x] = 1
    }
    g[top * SIDE + left + 1 + Math.floor(random() * (right - left - 1))] = 0
    g[bottom * SIDE + left + 1 + Math.floor(random() * (right - left - 1))] = 0
    const free = interiorCells.filter(p => !g[p])
    for (const p of shuffled(free, random).slice(0, 3)) g[p] = 1
  }
  return g
}

export interface Search { actions: Action[] | null; popped: number }
export function shortest(grid: Grid, start: number, target: number): Search {
  if (grid[start] || grid[target]) return { actions: null, popped: 0 }
  const q = [start], prev = Array<number>(CELLS).fill(-1), via = Array<Action>(CELLS).fill(4)
  prev[start] = start
  let popped = 0
  for (let k = 0; k < q.length; k++) {
    const p = q[k]
    popped++
    if (p === target) {
      const actions: Action[] = []
      for (let n = target; n !== start; n = prev[n]) actions.push(via[n])
      return { actions: actions.reverse(), popped }
    }
    for (const a of ACTIONS) {
      const n = move(p, a)
      if (interior(n) && !grid[n] && prev[n] < 0) { q.push(n); prev[n] = p; via[n] = a }
    }
  }
  return { actions: null, popped }
}
export interface MapCase { grid: Grid; start: number; goal: number; goal2: number; hash: string; bits: string }
export function makeCase(family: LayoutFamily, seed: number): MapCase {
  const random = seededRandom(seed)
  for (let retry = 0; retry < 2000; retry++) {
    const grid = makeGrid(family, random)
    const free = interiorCells.filter(p => !grid[p])
    const start = choose(free, random), goal = choose(free, random), goal2 = choose(free, random)
    if (manhattan(start, goal) < 6 || !shortest(grid, start, goal).actions) continue
    if (family === 'moving' && (manhattan(goal, goal2) < 5 || !shortest(grid, start, goal2).actions)) continue
    return { grid, start, goal, goal2, hash: hashGrid(grid), bits: fingerprint(grid) }
  }
  throw new Error('map generation exhausted')
}
function blockedMask(grid: Grid, p: number): number {
  return ACTIONS.reduce<number>((m, a) => m | (grid[move(p, a)] ? 1 << a : 0), 0)
}
function feature(p: number, goal: number, mask: number): number {
  const dx = Math.sign(goal % SIDE - p % SIDE) + 1
  const dy = Math.sign(Math.floor(goal / SIDE) - Math.floor(p / SIDE)) + 1
  return (dx * 3 + dy) * 16 + mask
}
export interface Training { table: number[][]; hashes: string[]; bits: string[]; samples: number }
export function trainTransfer(seed: number): Training {
  const table = Array.from({ length: 144 }, () => [0, 0, 0, 0])
  const hashes: string[] = [], bits: string[] = []
  let samples = 0
  for (let i = 0; i < TRAIN_MAPS; i++) {
    const c = makeCase('open', deriveSeed(seed, 7001, i))
    hashes.push(c.hash); bits.push(c.bits)
    let p = c.start
    for (const a of shortest(c.grid, c.start, c.goal).actions!) {
      table[feature(p, c.goal, blockedMask(c.grid, p))][a]++
      samples++; p = move(p, a)
    }
  }
  return { table, hashes, bits, samples }
}
export interface TransferResult { seed: number; family: LayoutFamily; arm: TransferArm; hash: string; bits: string; success: boolean; steps: number; moves: number; collisions: number; planningCalls: number; popped: number; decisionScores: number; start: number; initialGoal: number; finalGoal: number }
export function runTransfer(seed: number, family: LayoutFamily, arm: TransferArm, training: Training): TransferResult {
  const familyIndex = TRANSFER_FAMILIES.indexOf(family)
  const c = makeCase(family, deriveSeed(seed, 7002, familyIndex))
  const random = seededRandom(deriveSeed(seed, 7003, familyIndex))
  const known = room() // unknown interior cells are optimistically traversable
  let p = c.start, steps = 0, moves = 0, collisions = 0, planningCalls = 0, popped = 0, decisionScores = 0
  let success = false
  const switchAt = 8
  const finalGoal = family === 'moving' ? c.goal2 : c.goal
  while (steps < TRANSFER_CAP) {
    const goal = family === 'moving' && steps >= switchAt ? c.goal2 : c.goal
    if (p === goal && (family !== 'moving' || steps >= switchAt)) { success = true; break }
    const mask = blockedMask(c.grid, p)
    for (const a of ACTIONS) known[move(p, a)] = Number(Boolean(mask & (1 << a)))
    let a: Action = 4
    if (p !== goal) {
      const legal = ACTIONS.filter(act => !(mask & (1 << act)))
      if (arm === 'trained' || arm === 'greedy') {
        const counts = training.table[feature(p, goal, mask)]
        decisionScores += legal.length
        const scores = legal.map(x => arm === 'trained' ? counts[x] : -manhattan(move(p, x), goal))
        const best = Math.max(...scores)
        if (legal.length) a = choose(legal.filter((_, i) => scores[i] === best), random)
      } else {
        const search = shortest(arm === 'oracle' ? c.grid : known, p, goal)
        planningCalls++; popped += search.popped
        if (search.actions?.length) a = search.actions[0]
      }
    }
    const n = move(p, a)
    if (c.grid[n]) collisions++
    else if (n !== p) { p = n; moves++ }
    steps++
  }
  if (p === finalGoal && (family !== 'moving' || steps >= switchAt)) success = true
  return { seed, family, arm, hash: c.hash, bits: c.bits, success, steps, moves, collisions, planningCalls, popped, decisionScores, start: c.start, initialGoal: c.goal, finalGoal }
}
export function runTransferSeed(seed: number) {
  const training = trainTransfer(seed)
  return { seed, trainHashes: training.hashes, trainBits: training.bits, trainSamples: training.samples, rows: TRANSFER_FAMILIES.flatMap(f => TRANSFER_ARMS.map(a => runTransfer(seed, f, a, training))) }
}

export interface HabitCase { grid: Grid; start: number; goal: number; practiced: Action[]; blockedCell: number; blockedAt: number; hash: string }
export function makeHabitCase(seed: number): HabitCase {
  const random = seededRandom(deriveSeed(seed, 9001))
  for (let i = 0; i < 500; i++) {
    const c = makeCase('open', deriveSeed(seed, 9002, i))
    const practiced = shortest(c.grid, c.start, c.goal).actions!
    let p = c.start
    const positions = practiced.map(a => { p = move(p, a); return p })
    const candidate = positions.map((cell, at) => ({ cell, at })).filter(({ at }) => at >= 2 && at < practiced.length - 2)
    for (const { cell, at } of shuffled(candidate, random)) {
      const altered = c.grid.slice(); altered[cell] = 1
      if (shortest(altered, c.start, c.goal).actions) return { grid: c.grid, start: c.start, goal: c.goal, practiced, blockedCell: cell, blockedAt: at, hash: c.hash }
    }
  }
  throw new Error('habit layout generation exhausted')
}
export interface HabitResult { seed: number; arm: HabitArm; disrupted: boolean; hash: string; routeLength: number; blockedCell: number; blockedAt: number; success: boolean; steps: number; moves: number; failed: number; planningCalls: number; popped: number; practiceSteps: number; firstFailure: number | null; firstReplan: number | null }
export function runHabit(seed: number, disrupted: boolean, arm: HabitArm): HabitResult {
  const c = makeHabitCase(seed)
  // Everyone sees the same original map and three supervised route traversals before exam.
  const known = c.grid.slice(), actual = c.grid.slice()
  const practiced = c.practiced.slice()
  let practiceSteps = 0
  for (let repetition = 0; repetition < 3; repetition++) {
    let practicePosition = c.start
    for (const a of practiced) {
      const target = move(practicePosition, a)
      if (known[target]) throw new Error('invalid practice route')
      practicePosition = target
      practiceSteps++
    }
    if (practicePosition !== c.goal) throw new Error('practice did not reach goal')
  }
  let p = c.start, i = 0, steps = 0, moves = 0, failed = 0, consecutive = 0, planningCalls = 0, popped = 0
  let firstFailure: number | null = null, firstReplan: number | null = null
  let cache: Action[] = []
  let replanning = false
  while (steps < HABIT_CAP && p !== c.goal) {
    // Same exogenous event time and wall identity for every arm; sham performs no change.
    if (steps === c.blockedAt && disrupted) actual[c.blockedCell] = 1
    if (arm === 'hybrid' && consecutive >= HABIT_TRIGGER) replanning = true
    let a: Action = 4
    if (arm === 'replan' || replanning && !cache.length) {
      const plan = shortest(known, p, c.goal)
      planningCalls++; popped += plan.popped
      if (firstReplan === null) firstReplan = steps
      cache = plan.actions || []
    }
    if (arm === 'replan' || replanning) a = cache[0] ?? 4
    else a = practiced[i] ?? 4
    const n = move(p, a)
    if (actual[n]) {
      failed++; consecutive++
      known[n] = 1 // blocked movement is the only new evidence; same for all arms
      cache = []
      if (firstFailure === null) firstFailure = steps
    } else if (n !== p) {
      p = n; moves++; consecutive = 0
      if (arm === 'replan' || replanning) cache.shift()
      else i++
    }
    steps++
  }
  return { seed, arm, disrupted, hash: c.hash, routeLength: practiced.length, blockedCell: c.blockedCell, blockedAt: c.blockedAt, success: p === c.goal, steps, moves, failed, planningCalls, popped, practiceSteps, firstFailure, firstReplan }
}
export function runHabitSeed(seed: number): HabitResult[] {
  return [false, true].flatMap(d => HABIT_ARMS.map(a => runHabit(seed, d, a)))
}
