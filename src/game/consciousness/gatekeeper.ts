// HC-20, second trial: a filter that can say how sure it is, and one that learns its own rule.
import { act, ACTIONS, best, BLINK, EXPLORE, Layer, LIFE, LOOK_AHEAD, makeWorld, MOVES, RATE, report, ROOM, same, SEE, SENSES, spot, toward, walls, type Net, type Spot, type World } from './chorus'
import { TEST, TRADE } from './filter'
import { deriveSeed, gaussian, seededRandom } from './random'

export const GATEKEEPER_PROTOCOL = 'HC-20-v2'
export const EXTRA = 20
/**
 * none: no extra processes. truthful and phantom: as in the first trial, and phantoms always report.
 * matched: made-up places, reported exactly when a truthful process would report. choir: all phantoms agree on one made-up place.
 * neutral: phantoms that count, but whose direction and presence are both left out of the input.
 */
export const COMPANIES = ['none', 'truthful', 'phantom', 'matched', 'choir', 'neutral'] as const
export type Company = (typeof COMPANIES)[number]
/**
 * How reports are joined. Every keeper hands over the same inputs: two directions and two numbers for how sure it is.
 * open: all count the same. relative: earned trust, always "sure" (the first trial). told: the same direction, and how sure it is.
 * abstain: an unsure report, direction and presence, also gets weaker. sham: as abstain, but the trust belongs to other processes.
 * learned: as abstain, with a rule learned from checks. coin: the same learner, taught by coin flips.
 */
export const KEEPERS = ['open', 'relative', 'told', 'abstain', 'sham', 'learned', 'coin'] as const
export type Keeper = (typeof KEEPERS)[number]
export const COMPANY_LABELS: Record<Company, string> = { none: 'Alone', truthful: 'Truthful', phantom: 'Phantoms', matched: 'Matched', choir: 'Choir', neutral: 'Neutral' }
export const KEEPER_LABELS: Record<Keeper, string> = {
  open: 'All count the same', relative: 'Trust, always sure', told: 'Trust, says how sure', abstain: 'Trust, weaker when unsure', sham: 'Trust of another process',
  learned: 'Learned from checks', coin: 'Learned from coin flips',
}
/** Trust adding up to this much counts as fully sure. */
export const ENOUGH = 0.5
const HOLD = 1 / 20
const FORGET = 0.9
const SHARPNESS = 4
const CELLS = 40
export const INPUTS = 29
const FEATURES = 5
const HIDDEN = 8
const GATE_RATE = 0.05

type Claims = [Spot | null, Spot | null]
interface Voice { real: boolean; claims: Claims; age: [number, number]; random: () => number; hidden: Claims; made: Claims }

/** A small network, one for all processes, that guesses from a process's record whether its claim will prove right. */
export class Judge {
  readonly w: Float64Array
  readonly v: Float64Array
  private readonly h = new Float64Array(HIDDEN)
  constructor(random: () => number) {
    this.w = Float64Array.from({ length: HIDDEN * FEATURES }, () => gaussian(random) * 0.5)
    this.v = new Float64Array(HIDDEN + 1)
  }
  guess(f: number[]): number {
    let sum = this.v[HIDDEN]
    for (let c = 0; c < HIDDEN; c++) {
      let s = 0
      for (let i = 0; i < FEATURES; i++) s += this.w[c * FEATURES + i] * f[i]
      this.h[c] = Math.tanh(s)
      sum += this.v[c] * this.h[c]
    }
    return 1 / (1 + Math.exp(-sum))
  }
  learn(f: number[], right: boolean): void {
    const error = GATE_RATE * (Number(right) - this.guess(f))
    for (let c = 0; c < HIDDEN; c++) {
      const push = error * this.v[c] * (1 - this.h[c] ** 2)
      this.v[c] += error * this.h[c]
      for (let i = 0; i < FEATURES; i++) this.w[c * FEATURES + i] += push * f[i]
    }
    this.v[HIDDEN] += error
  }
}

export interface Brain { layer: Net; judge: Judge }
export interface Gate extends Brain {
  company: Company
  keeper: Keeper
  world: World
  voices: Voice[]
  right: Float64Array
  wrong: Float64Array
  /** Which process's trust each process gets. Only the sham uses it. */
  owner: number[]
  explore: () => number
  trade: () => number
  coin: () => number
  /** Third trial only: adds to the input, or takes over the move. Without them everything runs as in the second trial. */
  hint?: (gate: Gate, x: Float64Array) => void
  steer?: (gate: Gate) => number | null
  /** Third trial only: finds from the last room are forgotten in a new one. */
  forgets?: boolean
  /** HC-23 only. */
  rate?: { start: number; end: number }
  x: Float64Array
  /** How many processes name each place now, for food and for water, and how many name any. */
  named: [Float64Array, Float64Array]
  any: [number, number]
  moment: number
  tally: { near: number; closer: number; share: number; shares: number; blind: number; blinds: number; brier: number; checks: number }
}

export function makeBrain(seed: number): Brain {
  const all = Array.from({ length: INPUTS }, (_, i) => i)
  return { layer: new Layer(INPUTS, Array.from({ length: CELLS }, () => all), seededRandom(deriveSeed(seed, 200))), judge: new Judge(seededRandom(deriveSeed(seed, 201))) }
}

/** Every kind of chance, and every process, has a stream of its own. */
export function makeGate(seed: number, company: Company, keeper: Keeper, brain = makeBrain(seed), heldBack = false, choosy = false): Gate {
  const stream = (i: number) => seededRandom(deriveSeed(seed, (heldBack ? 400 : 300) + i))
  const count = 3 + (company === 'none' ? 0 : EXTRA)
  const gate: Gate = {
    ...brain, company, keeper,
    world: makeWorld(stream(0), false, { place: stream(1), drop: stream(2), look: stream(3), gust: stream(4), choosy, heldBack, blind: false }),
    voices: Array.from({ length: count }, (_, i): Voice => ({ real: i < 3 || company === 'truthful', claims: [null, null], age: [0, 0], random: stream(10 + (company === 'choir' && i > 2 ? 3 : i)), hidden: [null, null], made: [null, null] })),
    right: new Float64Array(count), wrong: new Float64Array(count), owner: Array.from({ length: count }, (_, i) => i),
    explore: stream(5), trade: stream(6), coin: stream(7), x: new Float64Array(INPUTS), named: [new Float64Array(ROOM * ROOM), new Float64Array(ROOM * ROOM)], any: [0, 0], moment: 0,
    tally: { near: 0, closer: 0, share: 0, shares: 0, blind: 0, blinds: 0, brier: 0, checks: 0 },
  }
  if (keeper === 'sham') shuffle(gate.owner, gate.trade)
  claim(gate)
  gate.x = join(gate)
  return gate
}

function shuffle(list: number[], random: () => number): void {
  for (let i = list.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[list[i], list[j]] = [list[j], list[i]]
  }
}

function claim({ world, voices, company, named, any }: Gate): void {
  voices.forEach((v, n) => {
    const before = v.claims
    if (n === 0) v.claims = [world.seen[0] ? world.sites[0] : null, world.seen[1] ? world.sites[1] : null]
    else if (n === 1) v.claims = [...world.recent]
    else if (n === 2) v.claims = [...world.found]
    else if (company === 'truthful' || company === 'matched') {
      if (world.trip === 0) v.hidden = [null, null]
      for (const i of [0, 1]) {
        const s = world.sites[i]
        const [glimpse, made] = [v.random(), spot(v.random)]
        if (glimpse < BLINK && Math.max(Math.abs(s.x - world.me.x), Math.abs(s.y - world.me.y)) <= SEE) {
          if (!v.hidden[i]) v.made[i] = made
          v.hidden[i] = s
        }
      }
      v.claims = company === 'truthful' ? [...v.hidden] : [v.hidden[0] && v.made[0], v.hidden[1] && v.made[1]]
    } else {
      v.claims = [...before]
      for (const i of [0, 1]) {
        const [change, made] = [v.random(), spot(v.random)]
        if (!before[i] || change < HOLD) v.claims[i] = made
      }
    }
    for (const i of [0, 1]) v.age[i] = v.claims[i] && before[i] && same(v.claims[i]!, before[i]!) ? v.age[i] + 1 : 0
  })
  for (const i of [0, 1]) {
    named[i].fill(0)
    any[i] = 0
    for (const v of voices) if (v.claims[i]) {
      named[i][v.claims[i]!.y * ROOM + v.claims[i]!.x]++
      any[i]++
    }
  }
}

/** What the learned rule may look at: the record of the process, the age of its claim, and how many others say the same. Never the truth. */
function facts({ voices, right, wrong, named, any }: Gate, n: number, i: number): number[] {
  const mine = voices[n].claims[i]!
  const others = any[i] - 1
  return [1, right[n] / 5, wrong[n] / 5, Math.min(1, voices[n].age[i] / 20), others ? (named[i][mine.y * ROOM + mine.x] - 1) / others : 0]
}

/** How much the claim of process `n` about need `i` counts now. */
export function weight(gate: Gate, n: number, i: number): number {
  const { keeper, voices, right, wrong, owner } = gate
  if (!voices[n].claims[i]) return 0
  if (keeper === 'open') return 1
  if (keeper === 'learned' || keeper === 'coin') return gate.judge.guess(facts(gate, n, i)) ** SHARPNESS
  const o = owner[n]
  return ((right[o] + 1) / (right[o] + wrong[o] + 2)) ** SHARPNESS
}

const one = new Float64Array(5)
const senses = new Float64Array(SENSES)
function join(gate: Gate): Float64Array {
  const x = new Float64Array(INPUTS)
  const { world, voices, keeper, company, tally } = gate
  for (const i of [0, 1]) {
    let [total, good, truth] = [0, 0, false]
    voices.forEach((v, n) => {
      const w = weight(gate, n, i)
      if (!w) return
      total += w
      if (same(v.claims[i]!, world.sites[i])) { good += w; truth = true }
      if (company === 'neutral' && n > 2) return
      one.fill(0)
      toward(one, 0, world.me, v.claims[i])
      for (let k = 0; k < 5; k++) x[5 * i + k] += w * one[k]
    })
    if (!total) continue
    const sure = keeper === 'open' || keeper === 'relative' ? 1 : Math.min(1, total / ENOUGH)
    for (let k = 0; k < 5; k++) x[5 * i + k] *= (keeper === 'told' ? 1 : sure) / total
    x[27 + i] = sure
    // For the record only: does the weight sit on what is true, and how sure is the keeper when nobody is right?
    if (truth) { tally.share += good / total; tally.shares++ } else { tally.blind += sure; tally.blinds++ }
  }
  for (const p of [0, 3, 4]) report(world, p, senses)
  x.set(senses.subarray(10, 15), 10)
  x.set(senses.subarray(35, 43), 15)
  walls(world, x, 23)
  gate.hint?.(gate, x)
  return x
}

/** Reality judges, as in the first trial: a find, or an empty place under the body. The learned rule is taught by the same events. */
function check(gate: Gate, ate: number, known: (number[] | null)[][], learning: boolean): void {
  const { world, voices, right, wrong, keeper, judge, tally, coin } = gate
  if (ate < 0 && world.trip === 0) return
  voices.forEach((v, n) => {
    for (const i of ate >= 0 ? [ate] : [0, 1]) {
      const c = v.claims[i]
      if (!c || (ate < 0 && !same(c, world.me))) continue
      const ok = ate >= 0 && same(c, world.found[ate]!)
      right[n] = right[n] * FORGET + Number(ok)
      wrong[n] = wrong[n] * FORGET + Number(!ok)
      const f = known[n]?.[i]
      if (!f) continue
      tally.brier += (judge.guess(f) - Number(ok)) ** 2
      tally.checks++
      if (learning) judge.learn(f, keeper === 'coin' ? coin() < 0.5 : ok)
    }
  })
}

/** One moment. With `learning`, both the creature and its learned rule learn from what came of it. */
export function live(gate: Gate, learning: boolean, length = LIFE): number {
  const { layer, world, x, voices, explore, tally } = gate
  const [chance, any] = [explore(), Math.floor(explore() * ACTIONS)]
  const action = gate.steer?.(gate) ?? (chance < (learning ? EXPLORE : 0.05) ? any : best(layer.run(x)))
  const real = world.sites.filter((s, i) => voices.slice(0, 3).some((v) => v.claims[i] && same(v.claims[i]!, s)))
  if (real.length) {
    const [dx, dy] = MOVES[action]
    const far = (s: Spot, a: number, b: number) => Math.abs(s.x - a) + Math.abs(s.y - b)
    const [nx, ny] = [Math.max(0, Math.min(6, world.me.x + dx)), Math.max(0, Math.min(6, world.me.y + dy))]
    tally.near++
    tally.closer += Number(real.some((s) => far(s, nx, ny) < far(s, world.me.x, world.me.y)))
  }
  const room = world.sites
  const [dx, dy] = MOVES[action]
  const to = { x: Math.max(0, Math.min(ROOM - 1, world.me.x + dx)), y: Math.max(0, Math.min(ROOM - 1, world.me.y + dy)) }
  const ate = room.findIndex((s) => same(s, to))
  const learns = gate.keeper === 'learned' || gate.keeper === 'coin'
  // Only for claims that this move puts to the test.
  const known = learns ? voices.map((v, n) => [0, 1].map((i) => (v.claims[i] && (ate === i || (ate < 0 && same(v.claims[i]!, to))) ? facts(gate, n, i) : null))) : []
  const worth = act(world, action)
  check(gate, ate, known, learning)
  if (++gate.moment % TRADE === 0) {
    // The processes trade places with their records, so trust has to be earned again.
    const order = voices.map((_, i) => i)
    shuffle(order, gate.trade)
    for (const list of [gate.right, gate.wrong]) list.set(order.map((o) => list[o]))
    if (gate.keeper === 'sham') shuffle(gate.owner, gate.trade)
  }
  if (gate.forgets && world.sites !== room) world.found = [null, null]
  claim(gate)
  const next = join(gate)
  if (learning) {
    const { start, end } = gate.rate ?? RATE
    const ahead = Math.max(...layer.run(next))
    layer.learn(x, action, worth + LOOK_AHEAD * ahead - layer.run(x)[action], start + (end - start) * Math.min(1, gate.moment / length))
  }
  gate.x = next
  return worth
}

export interface GateResult {
  seed: number
  company: Company
  keeper: Keeper
  /** Worth per 100 moments. */
  worth: number
  /** Share of moves made that really came closer to something there, when sight or memory reports it. */
  closer: number
  /** Share of the weight on true claims, when there is one. */
  share: number
  /** How sure the keeper is when somebody reports, but nobody is right. */
  blind: number
  /** Mean squared error of the learned rule's guesses. 0.25 is a coin. */
  brier: number | null
}

export function runGate(seed: number, company: Company, keeper: Keeper, life = LIFE): GateResult {
  const school = makeGate(seed, company, keeper)
  while (school.moment < life) live(school, true, life)
  const exam = makeGate(seed, company, keeper, school, true)
  let worth = 0
  for (let t = 0; t < TEST; t++) worth += live(exam, false)
  const { near, closer, share, shares, blind, blinds, brier, checks } = exam.tally
  return { seed, company, keeper, worth: (worth / TEST) * 100, closer: closer / near, share: share / shares, blind: blind / blinds, brier: checks ? brier / checks : null }
}

/** Every condition of the trial, for one seed. */
export const GATE_CONDITIONS: [Company, Keeper][] = COMPANIES.flatMap((c) => KEEPERS.filter((k) => c !== 'neutral' || k === 'relative' || k === 'told' || k === 'abstain').map((k): [Company, Keeper] => [c, k]))
