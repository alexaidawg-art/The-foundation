// HC-04: can a pea-maze experiment tell a tree that learns from one that does not?
// Modeled loosely on Gagliano et al. (2016): a fan announces where light will appear, then the fan runs alone.
import { gaussian, seededRandom } from './random'

export type Side = -1 | 1
export type Arm = 'learner' | 'reflex' | 'randomFan'

export const TRAINING = 9
const LEARNING_RATE = 0.15
const FAN_WEIGHT = 1 // pull of a fully learned fan
const LIGHT_MEMORY = 0.4 // every tree still leans a little toward the last light
const GROWTH_NOISE = 1

export interface TreeState {
  /** Learned link between fan side and light side, from -1 to 1. */
  link: number
  lastLight: Side | 0
  session: number
}

export function createTree(): TreeState {
  return { link: 0, lastLight: 0, session: 0 }
}

/** One training session. A tree that cannot learn has rate 0; everything else is identical. */
export function train(tree: TreeState, fan: Side, light: Side, rate = LEARNING_RATE): TreeState {
  return { link: tree.link + rate * (fan * light - tree.link), lastLight: light, session: tree.session + 1 }
}

/** The fan runs alone. Positive growth is to the right. */
export function growthInTest(tree: TreeState, fan: Side, random: () => number): number {
  return FAN_WEIGHT * tree.link * fan + LIGHT_MEMORY * tree.lastLight + GROWTH_NOISE * gaussian(random)
}

const side = (random: () => number): Side => (random() < 0.5 ? -1 : 1)

/** Whether one tree grew toward the fan. `fanSide` says where the test fan stands relative to the last light. */
export function growTree(arm: Arm, fanSide: 'opposite' | 'same', random: () => number): boolean {
  let tree = createTree()
  for (let i = 0; i < TRAINING; i++) {
    const fan = side(random)
    const light = arm === 'randomFan' ? side(random) : fan
    tree = train(tree, fan, light, arm === 'reflex' ? 0 : LEARNING_RATE)
  }
  const last = tree.lastLight as Side
  const fan = (fanSide === 'same' ? last : -last) as Side
  return growthInTest(tree, fan, random) * fan > 0
}

/** One-sided p-value: chance of at least k of n when each is a coin flip. */
export function coinTest(k: number, n: number): number {
  let term = Math.pow(0.5, n)
  let p = 0
  for (let i = 0; i <= n; i++) {
    if (i >= k) p += term
    term *= (n - i) / (i + 1)
  }
  return Math.min(1, p)
}

/** One-sided Fisher exact test that group a (of n) beats group b (of n). */
export function groupTest(a: number, b: number, n: number): number {
  const logFactorial = [0]
  for (let i = 1; i <= 2 * n; i++) logFactorial.push(logFactorial[i - 1] + Math.log(i))
  const choose = (m: number, k: number) => logFactorial[m] - logFactorial[k] - logFactorial[m - k]
  const total = a + b
  let p = 0
  for (let x = a; x <= Math.min(n, total); x++) p += Math.exp(choose(n, x) + choose(n, total - x) - choose(2 * n, total))
  return Math.min(1, p)
}

export interface MazeResult {
  learner: number
  reflex: number
  randomFan: number
}

/** One full experiment: how many of n trees in each group grew toward the fan. */
export function runMaze(n: number, fanSide: 'opposite' | 'same', seed: number): MazeResult {
  const random = seededRandom(seed)
  const count = (arm: Arm) => Array.from({ length: n }, () => growTree(arm, fanSide, random)).filter(Boolean).length
  return { learner: count('learner'), reflex: count('reflex'), randomFan: count('randomFan') }
}
