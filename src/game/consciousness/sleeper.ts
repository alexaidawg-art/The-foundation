// HC-28: lessons come one subject after another. What keeps the old ones from being lost, at equal memory and equal work?
import { Net } from './borrowed.ts'
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export const SLEEPER_PROTOCOL = 'HC-28-v1'
export const SUBJECTS = 6
const KINDS = 4
const SENSES = 16
const CELLS = 32
const SPREAD = 0.6
/** Moments for each subject, and lessons in each moment: the new example, and three more from wherever the arm gets them. */
export const MOMENTS = 1000
export const MORE = 3
const WEIGHTS = CELLS * (SENSES + 1) + KINDS * (CELLS + 1)
/** Numbers that may be kept from one subject to the next: two for every weight. An example takes its senses and its answer. */
export const MEMORY = 2 * WEIGHTS
export const STORE = Math.floor(MEMORY / (SENSES + 1))

/**
 * rest: keeps nothing. The three other lessons repeat the new example.
 * replay: keeps a fair sample of everything seen, and learns from it again.
 * guard: keeps for every weight its old value and how much it mattered, and holds the weights back there. Other lessons as in rest.
 * both: half the store, and a guard on half of the weights.
 * dream: keeps random inputs, each with the answer that the creature itself gave to it after the last subject.
 * noise: keeps random inputs with random answers.
 * together: not a competitor. All subjects are mixed from the start, which shows what the network could do.
 */
export const ARMS = ['rest', 'replay', 'guard', 'both', 'dream', 'noise', 'together'] as const
export type Arm = (typeof ARMS)[number]
export interface Setting { rate: number; hold: number }
export const usesHold = (arm: Arm) => arm === 'guard' || arm === 'both'

/** The best of 5 rates, and for the guard also of 7 strengths, by what was kept on the 20 practice seeds 10-14, 20-24, 30-34 and 40-44. */
export const SETTINGS: Record<Arm, Setting> = {
  rest: { rate: 0.001, hold: 0 }, replay: { rate: 0.03, hold: 0 }, guard: { rate: 0.003, hold: 30 }, both: { rate: 0.01, hold: 1 },
  dream: { rate: 0.01, hold: 0 }, noise: { rate: 0.001, hold: 0 }, together: { rate: 0.03, hold: 0 },
}

/** How many examples fit. A dream needs more room than an example, because its answer is a share for every kind. */
export const storeSize = (arm: Arm) => (arm === 'dream' ? Math.floor(MEMORY / (SENSES + KINDS)) : arm === 'both' ? Math.floor(STORE / 2) : STORE)

interface Example { x: number[]; y: number[] }
const softmax = (z: number[]) => { const top = Math.max(...z); const e = z.map((v) => Math.exp(v - top)); const sum = e.reduce((a, b) => a + b, 0); return e.map((v) => v / sum) }
const oneHot = (k: number) => Array.from({ length: KINDS }, (_, i) => Number(i === k))

/** A subject: four kinds of things, each around its own place in the space of the senses. The same four answers are used in every subject. */
export function makeSubjects(seed: number): number[][][] {
  const random = seededRandom(deriveSeed(seed, 2800))
  return Array.from({ length: SUBJECTS }, () => Array.from({ length: KINDS }, () => Array.from({ length: SENSES }, () => gaussian(random))))
}
export function example(subject: number[][], random: () => number): Example {
  const k = Math.floor(random() * KINDS)
  return { x: subject[k].map((v) => v + SPREAD * gaussian(random)), y: oneHot(k) }
}

export interface SleeperResult { seed: number; arm: Arm; /** scores[t][s]: share of right answers in subject s after learning subject t. */ scores: number[][] }
export function runSleeper(seed: number, arm: Arm, { rate, hold }: Setting): SleeperResult {
  const subjects = makeSubjects(seed)
  const [lessons, memory, strange] = [1, 2, 3].map((k) => seededRandom(deriveSeed(seed, 2801, k)))
  const exam = seededRandom(deriveSeed(seed, 2802))
  const exams = subjects.map((s) => Array.from({ length: 200 }, () => example(s, exam)))
  const net = new Net(SENSES, CELLS, KINDS, seededRandom(deriveSeed(seed, 2803)))
  const parts = [net.w, net.v]
  const size = storeSize(arm)
  const store: Example[] = []
  let seen = 0
  const guarded = parts.map((p) => Float64Array.from(p, () => (arm === 'guard' || (arm === 'both' && memory() < 0.5) ? 1 : 0)))
  const old = parts.map((p) => new Float64Array(p.length))
  const mattered = parts.map((p) => new Float64Array(p.length))
  const fresh = parts.map((p) => new Float64Array(p.length))

  const learn = ({ x, y }: Example) => {
    const p = softmax(net.run(x))
    net.learn(x, y.map((v, i) => v - p[i]), rate)
    if (usesHold(arm)) parts.forEach((w, k) => { for (let i = 0; i < w.length; i++) if (mattered[k][i]) w[i] -= Math.min(1, rate * hold * mattered[k][i]) * (w[i] - old[k][i]) })
  }
  const strangeInput = () => Array.from({ length: SENSES }, () => Math.sqrt(1 + SPREAD ** 2) * gaussian(strange))
  const scores: number[][] = []
  for (let t = 0; t < SUBJECTS; t++) {
    for (let m = 0; m < MOMENTS; m++) {
      const now = example(arm === 'together' ? subjects[Math.floor(lessons() * SUBJECTS)] : subjects[t], lessons)
      learn(now)
      for (let k = 0; k < MORE; k++) learn(store.length ? store[Math.floor(memory() * store.length)] : now)
      if (arm === 'replay' || arm === 'both' || arm === 'together') {
        // Every example seen so far has the same chance to be in the store.
        seen++
        if (store.length < size) store.push(now)
        else { const at = Math.floor(memory() * seen); if (at < size) store[at] = now }
      }
      if (usesHold(arm) && m >= MOMENTS - 200) {
        // How much each weight would change for its newest examples shows how much it matters for them.
        const before = parts.map((w) => Float64Array.from(w))
        const p = softmax(net.run(now.x))
        const guess = p.findIndex(((r) => (v: number) => (r -= v) < 0)(memory()))
        net.learn(now.x, oneHot(Math.max(0, guess)).map((v, i) => v - p[i]), 1)
        parts.forEach((w, k) => { for (let i = 0; i < w.length; i++) { fresh[k][i] += (w[i] - before[k][i]) ** 2 / 200; w[i] = before[k][i] } })
      }
    }
    scores.push(exams.map((e) => e.filter(({ x, y }) => { const z = net.run(x); return y[z.indexOf(Math.max(...z))] === 1 }).length / e.length))
    if (usesHold(arm)) parts.forEach((w, k) => { for (let i = 0; i < w.length; i++) if (guarded[k][i]) { old[k][i] = w[i]; mattered[k][i] += fresh[k][i]; fresh[k][i] = 0 } })
    if (arm === 'dream' || arm === 'noise') {
      store.length = 0
      for (let i = 0; i < size; i++) { const x = strangeInput(); store.push({ x, y: arm === 'dream' ? softmax(net.run(x)) : oneHot(Math.floor(strange() * KINDS)) }) }
    }
  }
  return { seed, arm, scores }
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
/** kept: all subjects at the end. learned: each one right after its lessons. lost: how much the earlier ones fell until the end. */
export function measure({ scores }: SleeperResult) {
  const last = scores[SUBJECTS - 1]
  const fresh = scores.map((row, t) => row[t])
  return { kept: mean(last), learned: mean(fresh), lost: mean(fresh.slice(0, -1).map((v, t) => v - last[t])) }
}
