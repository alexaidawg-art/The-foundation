// HC-18: a simplified model after Rosenblatt's perceptron of 1958, next to one with the parts he was still working on:
// a middle layer that learns, connections that loop back, and time.
import { deriveSeed, gaussian, seededRandom } from './random'

export const PERCEPTRON_PROTOCOL = 'HC-18-v1'
/** The eye is a square of this many light cells on a side. */
export const EYE = 6
export const INPUTS = EYE * EYE
/** Every picture is shown for this many moments, and moving ones have this many frames. */
export const FRAMES = 4
export const LESSONS = 20000
export const EXAM = 1000

export const TASKS = ['side', 'parity', 'parity9', 'connected', 'motion', 'wrap'] as const
export type Task = (typeof TASKS)[number]
export const TASK_LABELS: Record<Task, string> = {
  side: 'Is the bar on the left or the right?',
  parity: 'Is the number of blocks odd? (4 places)',
  parity9: 'Is the number of blocks odd? (9 places)',
  connected: 'Is the figure in one piece?',
  motion: 'Does the dot move left or right?',
  wrap: 'The same, on a loop: which way does the dot go?',
}

export type Picture = Float64Array
/** `frames` is what is seen moment by moment. `trace` is all of it at once, earlier frames dimmer. */
export interface Example { frames: Picture[]; trace: Picture; answer: 1 | -1 }

const blank = (): Picture => new Float64Array(INPUTS)
const pick = (random: () => number, n: number) => Math.floor(random() * n)

function neighbors(cell: number): number[] {
  const [x, y] = [cell % EYE, Math.floor(cell / EYE)]
  const near: number[] = []
  if (x > 0) near.push(cell - 1)
  if (x < EYE - 1) near.push(cell + 1)
  if (y > 0) near.push(cell - EYE)
  if (y < EYE - 1) near.push(cell + EYE)
  return near
}
const NEAR = Array.from({ length: INPUTS }, (_, i) => neighbors(i))

function blob(random: () => number, size: number, avoid: Set<number>): Set<number> | null {
  const cells = new Set<number>()
  const start = pick(random, INPUTS)
  if (avoid.has(start)) return null
  cells.add(start)
  for (let tries = 0; cells.size < size && tries < 60; tries++) {
    const list = [...cells]
    const near = NEAR[list[pick(random, list.length)]]
    const next = near[pick(random, near.length)]
    if (!avoid.has(next)) cells.add(next)
  }
  return cells.size === size ? cells : null
}

export const touching = (cells: Set<number>) => [...cells].reduce((sum, c) => sum + NEAR[c].filter((n) => cells.has(n)).length, 0) / 2

/** How many separate pieces a figure has. */
export function pieces(cells: Set<number>): number {
  const left = new Set(cells)
  let count = 0
  for (const start of cells) {
    if (!left.delete(start)) continue
    count++
    const queue = [start]
    while (queue.length) for (const n of NEAR[queue.pop()!]) if (left.delete(n)) queue.push(n)
  }
  return count
}

/**
 * One piece or two. Size and touching pairs are drawn first and kept until a figure fits, so both kinds have the same mix
 * of counts. (In the first run hard combinations were dropped, more often for one kind, and counting alone gave 61%.)
 */
export function figure(random: () => number, whole: boolean): Set<number> {
  const size = 8 + pick(random, 5)
  const pairs = size - 1 + pick(random, 2)
  for (;;) {
    let cells: Set<number> | null
    if (whole) cells = blob(random, size, new Set())
    else {
      const part = 3 + pick(random, size - 5)
      const one = blob(random, part, new Set())
      if (!one) continue
      const two = blob(random, size - part, new Set([...one, ...[...one].flatMap((c) => NEAR[c])]))
      cells = two && new Set([...one, ...two])
    }
    if (cells && touching(cells) === pairs) return cells
  }
}

export function makeExample(task: Task, random: () => number): Example {
  const answer = random() < 0.5 ? 1 : -1
  const still = blank()
  const frames: Picture[] = []
  if (task === 'side') {
    const x = pick(random, EYE / 2) + (answer > 0 ? EYE / 2 : 0)
    for (let y = 0; y < EYE; y++) still[y * EYE + x] = 1
  } else if (task === 'parity' || task === 'parity9') {
    // Four or nine places, each with a block of four light cells or not.
    const wide = task === 'parity' ? 2 : 3
    const lit = Array.from({ length: wide * wide }).map(() => random() < 0.5)
    if ((lit.filter(Boolean).length % 2 === 1) !== answer > 0) lit[0] = !lit[0]
    lit.forEach((yes, k) => {
      if (!yes) return
      const [left, top] = [(k % wide) * (EYE / wide), Math.floor(k / wide) * (EYE / wide)]
      for (const [dx, dy] of [[0, 0], [1, 0], [0, 1], [1, 1]]) still[(top + dy) * EYE + left + dx] = 1
    })
  } else if (task === 'connected') {
    for (const c of figure(random, answer > 0)) still[c] = 1
  } else {
    const y = pick(random, EYE)
    // In 'motion' the last place alone gives the answer away: right-movers end in the right half. In 'wrap' the dot leaves one
    // side and comes back on the other, so every place is equally likely at every moment.
    const start = pick(random, task === 'wrap' ? EYE : EYE - FRAMES + 1)
    for (let f = 0; f < FRAMES; f++) {
      const frame = blank()
      frame[y * EYE + ((answer > 0 ? start + f : start + FRAMES - 1 - f) % EYE)] = 1
      frames.push(frame)
    }
  }
  if (!frames.length) {
    // One light cell in twenty shows the wrong value, except where a single cell can change the right answer.
    if (task !== 'connected') for (let i = 0; i < INPUTS; i++) if (random() < 0.05) still[i] = 1 - still[i]
    return { frames: Array.from({ length: FRAMES }, () => still), trace: still, answer }
  }
  const trace = blank()
  frames.forEach((frame, f) => frame.forEach((v, i) => { if (v) trace[i] = (f + 1) / FRAMES }))
  return { frames, trace, answer }
}

/** Anything that can be taught one example at a time. `answer` returns a number whose sign is the reply. */
export interface Learner { reply(e: Example): number; teach(e: Example): void; trained: number }

/** After the machine of 1958, simplified: each middle cell is wired at random to a few light cells and never changes. Only the last layer learns, and only from mistakes. */
export function original(cells: number, random: () => number, gentle = 0): Learner {
  const WIRES = 8
  const from = Int32Array.from({ length: cells * WIRES }, () => pick(random, INPUTS))
  const sign = Float64Array.from({ length: cells * WIRES }, () => (random() < 0.5 ? -1 : 1))
  const weights = new Float64Array(cells + 1)
  const active: number[] = []
  const look = (e: Example) => {
    active.length = 0
    for (let c = 0; c < cells; c++) {
      let sum = 0
      for (let k = c * WIRES; k < (c + 1) * WIRES; k++) sum += sign[k] * e.trace[from[k]]
      if (sum >= 1) active.push(c)
    }
    return active.reduce((sum, c) => sum + weights[c], weights[cells])
  }
  return {
    trained: cells + 1,
    reply: look,
    teach(e) {
      const out = look(e)
      // The 1958 rule changes nothing after a right answer. The gentle one always follows the size of the error.
      const step = gentle ? (gentle * e.answer) / (1 + Math.exp(e.answer * out)) : out * e.answer > 0 ? 0 : e.answer
      if (!step) return
      for (const c of active) weights[c] += step
      weights[cells] += step
    },
  }
}

export type Teaching = 'own' | 'random' | 'shared' | 'none'
/**
 * One middle layer that learns. How it is told what to change:
 * own: every cell gets its own share of the error (back-propagation).
 * random: every cell gets the error through a fixed random weight.
 * shared: all cells get one number, whether a random nudge to everyone made the reply better or worse.
 * none: the middle layer stays as it was born. Only the last layer learns, as it does in the other three.
 */
export function layered(cells: number, rate: number, random: () => number, teaching: Teaching = 'own'): Learner {
  const w = Float64Array.from({ length: cells * INPUTS }, () => gaussian(random) / Math.sqrt(INPUTS / 4))
  const b = new Float64Array(cells)
  const v = Float64Array.from({ length: cells }, () => gaussian(random) / Math.sqrt(cells))
  const back = Float64Array.from({ length: cells }, () => gaussian(random) / Math.sqrt(cells))
  let bias = 0
  const h = new Float64Array(cells)
  const nudge = new Float64Array(cells)
  const on: number[] = []
  const NUDGE = 0.1
  const loss = (out: number, answer: number) => Math.log(1 + Math.exp(-answer * out))
  const look = (e: Example) => {
    on.length = 0
    for (let i = 0; i < INPUTS; i++) if (e.trace[i]) on.push(i)
    let out = bias
    for (let c = 0; c < cells; c++) {
      let sum = b[c]
      for (const i of on) sum += w[c * INPUTS + i] * e.trace[i]
      h[c] = Math.tanh(sum)
      out += v[c] * h[c]
    }
    return out
  }
  return {
    trained: cells * (INPUTS + 2) + 1,
    reply: look,
    teach(e) {
      const out = look(e)
      const error = e.answer / (1 + Math.exp(e.answer * out))
      let gain = 0
      if (teaching === 'shared') {
        let moved = bias
        for (let c = 0; c < cells; c++) {
          nudge[c] = NUDGE * gaussian(random)
          moved += v[c] * Math.tanh(Math.atanh(Math.max(-0.999999, Math.min(0.999999, h[c]))) + nudge[c])
        }
        gain = (loss(out, e.answer) - loss(moved, e.answer)) / NUDGE ** 2
      }
      for (let c = 0; c < cells; c++) {
        const slope = 1 - h[c] * h[c]
        const push = teaching === 'own' ? error * v[c] * slope : teaching === 'random' ? error * back[c] * slope : teaching === 'shared' ? gain * nudge[c] : 0
        for (const i of on) w[c * INPUTS + i] += rate * push * e.trace[i]
        b[c] += rate * push
        v[c] += rate * error * h[c]
      }
      bias += rate * error
    },
  }
}

/** Middle cells that also hear each other's last state, and see one frame at a time. Trained through time. `cut` silences the loops. */
export function looped(cells: number, rate: number, random: () => number): Learner & { cut: boolean } {
  const w = Float64Array.from({ length: cells * INPUTS }, () => gaussian(random) / Math.sqrt(INPUTS / 4))
  const u = Float64Array.from({ length: cells * cells }, () => (0.5 * gaussian(random)) / Math.sqrt(cells))
  for (let c = 0; c < cells; c++) u[c * cells + c] += 0.5
  const b = new Float64Array(cells)
  const v = Float64Array.from({ length: cells }, () => gaussian(random) / Math.sqrt(cells))
  let bias = 0
  const h = Array.from({ length: FRAMES + 1 }, () => new Float64Array(cells))
  const self = {
    cut: false,
    trained: cells * (INPUTS + cells + 2) + 1,
    reply(e: Example) {
      for (let t = 0; t < FRAMES; t++) {
        const x = e.frames[t]
        for (let c = 0; c < cells; c++) {
          let sum = b[c]
          for (let i = 0; i < INPUTS; i++) if (x[i]) sum += w[c * INPUTS + i] * x[i]
          if (!self.cut) for (let k = 0; k < cells; k++) sum += u[c * cells + k] * h[t][k]
          h[t + 1][c] = Math.tanh(sum)
        }
      }
      let out = bias
      for (let c = 0; c < cells; c++) out += v[c] * h[FRAMES][c]
      return out
    },
    teach(e: Example) {
      const out = self.reply(e)
      const error = e.answer / (1 + Math.exp(e.answer * out))
      let d = Float64Array.from({ length: cells }, (_, c) => error * v[c] * (1 - h[FRAMES][c] ** 2))
      for (let c = 0; c < cells; c++) v[c] += rate * error * h[FRAMES][c]
      bias += rate * error
      const changes: [number, Float64Array][] = []
      for (let t = FRAMES - 1; t >= 0; t--) {
        changes.push([t, d])
        const earlier = new Float64Array(cells)
        if (t > 0) for (let k = 0; k < cells; k++) {
          let sum = 0
          for (let c = 0; c < cells; c++) sum += d[c] * u[c * cells + k]
          earlier[k] = sum * (1 - h[t][k] ** 2)
        }
        d = earlier
      }
      for (const [t, push] of changes) {
        const x = e.frames[t]
        for (let c = 0; c < cells; c++) {
          const step = rate * push[c]
          for (let i = 0; i < INPUTS; i++) if (x[i]) w[c * INPUTS + i] += step * x[i]
          for (let k = 0; k < cells; k++) u[c * cells + k] += step * h[t][k]
          b[c] += step
        }
      }
    },
  }
  return self
}

export const MACHINES = ['original', 'originalLarge', 'fixedMiddle', 'layered', 'looped'] as const
export type Machine = (typeof MACHINES)[number]
export const MACHINE_LABELS: Record<Machine, string> = {
  original: '1958 style: 48 fixed random cells',
  originalLarge: '1958 style, larger: 1,824 cells',
  fixedMiddle: '1958 style, gentler learning',
  layered: 'Middle layer learns: 48 cells',
  looped: 'Middle layer learns and loops back: 28 cells',
}
/** Chosen so that the last three each train about 1,800 weights. */
export const CELLS: Record<Machine, number> = { original: 48, originalLarge: 1824, fixedMiddle: 1824, layered: 48, looped: 28 }
/** Best on practice seeds 1 and 2, one for each machine. The 1958 rule has no rate. */
export const RATE: Record<Machine, number> = { original: 0, originalLarge: 0, fixedMiddle: 0.01, layered: 0.03, looped: 0.01 }

export function build(machine: Machine, random: () => number): Learner {
  const rate = RATE[machine]
  if (machine === 'layered') return layered(CELLS.layered, rate, random)
  if (machine === 'looped') return looped(CELLS.looped, rate, random)
  return original(CELLS[machine], random, machine === 'fixedMiddle' ? rate : 0)
}

/**
 * Share of right replies on pictures drawn separately from the lessons. 0.5 is guessing. Drawn separately does not mean never seen:
 * `motion` has 36 possible pictures and `wrap` 72, so all of those came up in the lessons too. See the overlap in the test.
 */
export function exam(learner: Learner, task: Task, seed: number, pictures = EXAM): number {
  const random = seededRandom(deriveSeed(seed, 53))
  let right = 0
  for (let i = 0; i < pictures; i++) {
    const e = makeExample(task, random)
    if (learner.reply(e) * e.answer > 0) right++
  }
  return right / pictures
}

export function school(learner: Learner, task: Task, seed: number, lessons = LESSONS): Learner {
  const random = seededRandom(deriveSeed(seed, 52))
  for (let i = 0; i < lessons; i++) learner.teach(makeExample(task, random))
  return learner
}

export interface MachineResult { seed: number; task: Task; machine: Machine; right: number; /** The looped machine with its loops silenced after school. */ cut?: number }

export function runMachine(seed: number, task: Task, machine: Machine, lessons = LESSONS): MachineResult {
  const learner = school(build(machine, seededRandom(deriveSeed(seed, 51))), task, seed, lessons)
  const result: MachineResult = { seed, task, machine, right: exam(learner, task, seed) }
  if (machine === 'looped') {
    ;(learner as ReturnType<typeof looped>).cut = true
    result.cut = exam(learner, task, seed)
  }
  return result
}

export const TEACHINGS: Teaching[] = ['own', 'random', 'shared', 'none']
export const TEACHING_LABELS: Record<Teaching, string> = {
  own: 'Each cell its own share of the error',
  random: 'The error through random links',
  shared: 'One signal for all cells',
  none: 'Middle layer not taught',
}
export const SIZES = [24, 100, 1000] as const
/** Best on practice seeds 1 and 2, for each way of teaching and each size. */
export const TEACHING_RATE: Record<Teaching, [number, number, number]> = {
  own: [0.03, 0.03, 0.01], random: [0.1, 0.1, 0.01], shared: [0.01, 0.01, 0.002], none: [0.003, 0.01, 0.003],
}
export interface TeachingResult { seed: number; teaching: Teaching; cells: number; right: number }

export function runTeaching(seed: number, teaching: Teaching, size: 0 | 1 | 2, lessons = LESSONS): TeachingResult {
  const learner = layered(SIZES[size], TEACHING_RATE[teaching][size], seededRandom(deriveSeed(seed, 51)), teaching)
  return { seed, teaching, cells: SIZES[size], right: exam(school(learner, 'connected', seed, lessons), 'connected', seed) }
}
