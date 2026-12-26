// HC-04: can a pea-maze experiment tell a tree that learns from one that does not?
// Modeled loosely on Gagliano et al. (2016): a fan announces where light will appear, then the fan runs alone.
import { deriveSeed, gaussian, seededRandom } from './random'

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

/** How often each comparison announces learning (p < 0.05) over many repeats of the whole experiment. */
export interface MazeRates {
  protocol: string
  seed: number
  trees: number
  fanSide: 'opposite' | 'same'
  repeats: number
  learnerVsCoin: number
  reflexVsCoin: number
  learnerVsGroup: number
  reflexVsGroup: number
}

export function repeatMaze(trees: number, fanSide: 'opposite' | 'same', seed: number, repeats = 1000): MazeRates {
  const found = { learnerVsCoin: 0, reflexVsCoin: 0, learnerVsGroup: 0, reflexVsGroup: 0 }
  for (let i = 0; i < repeats; i++) {
    const r = runMaze(trees, fanSide, deriveSeed(seed, trees, i))
    if (coinTest(r.learner, trees) < 0.05) found.learnerVsCoin++
    if (coinTest(r.reflex, trees) < 0.05) found.reflexVsCoin++
    if (groupTest(r.learner, r.randomFan, trees) < 0.05) found.learnerVsGroup++
    if (groupTest(r.reflex, r.randomFan, trees) < 0.05) found.reflexVsGroup++
  }
  const rate = (n: number) => n / repeats
  return {
    protocol: 'HC-04-v1', seed, trees, fanSide, repeats,
    learnerVsCoin: rate(found.learnerVsCoin), reflexVsCoin: rate(found.reflexVsCoin),
    learnerVsGroup: rate(found.learnerVsGroup), reflexVsGroup: rate(found.reflexVsGroup),
  }
}

// --- The live tree ---

export interface LiveTree {
  canLearn: boolean
  tree: TreeState
  fan: Side | 0
  light: Side | 0
  /** Growth in the last fan-only test, or 0. */
  lean: number
  links: number[]
  steps: number
}

export function createLiveTree(canLearn = true): LiveTree {
  return { canLearn, tree: createTree(), fan: 0, light: 0, lean: 0, links: [0], steps: 0 }
}

export function trainLive(state: LiveTree): LiveTree {
  const fan = side(seededRandom(deriveSeed(11, state.steps)))
  const tree = train(state.tree, fan, fan, state.canLearn ? LEARNING_RATE : 0)
  return { ...state, tree, fan, light: fan, lean: 0, links: [...state.links, tree.link].slice(-24), steps: state.steps + 1 }
}

/** The fan runs alone, on the side opposite the last light. */
export function testLive(state: LiveTree): LiveTree {
  if (!state.tree.lastLight) return state
  const fan = -state.tree.lastLight as Side
  const lean = growthInTest(state.tree, fan, seededRandom(deriveSeed(12, state.steps)))
  return { ...state, fan, light: 0, lean, steps: state.steps + 1 }
}

const sideName = (s: number) => (s < 0 ? 'left' : 'right')

export function treeReport(state: LiveTree): string {
  if (state.lean) {
    const toward = state.lean * state.fan > 0
    return `Fan-only test: fan on the ${sideName(state.fan)}, growth to the ${sideName(state.lean)}, ${toward ? 'toward' : 'away from'} the fan. One tree proves nothing, because growth includes chance.`
  }
  if (!state.tree.session) return 'No training yet. The link between fan and light is 0.'
  return `Training ${state.tree.session}: fan and light both on the ${sideName(state.fan)}. Learned link between fan and light: ${state.tree.link.toFixed(2)}.`
}
