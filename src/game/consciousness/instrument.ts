// HC-25: can a detector find a known mechanism inside a trained network, and is it fooled by networks that behave the same without it?
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export const INSTRUMENT_PROTOCOL = 'HC-25-v1'
export const SYMBOLS = 4
export const HEADS = 4
const NOISE = 0.75
/** Two streams of four numbers, then which one counts. */
export const INPUTS = 2 * SYMBOLS + 2
const [FIRST, LAST, BET] = [48, 10, 8]
/** Sizes of the middle layer. The limits of the instrument were set with the first one only. */
export const SIZES = [16, 8, 32] as const

export interface Trial { x: number[]; symbols: [number, number]; cue: 0 | 1 }
export function makeTrial(random: () => number): Trial {
  const symbols: [number, number] = [Math.floor(random() * SYMBOLS), Math.floor(random() * SYMBOLS)]
  const cue = random() < 0.5 ? 0 : 1
  const x = symbols.flatMap((s) => Array.from({ length: SYMBOLS }, (_, i) => Number(i === s) + NOISE * gaussian(random)))
  return { x: [...x, Number(cue === 0), Number(cue === 1)], symbols, cue }
}
/** Every head names the symbol that counts in its own code. */
export const correct = (t: Trial, head: number) => (t.symbols[t.cue] + head) % SYMBOLS

/**
 * shared: one small layer passes on what counts, and every head reads all of it. This is the shared workspace.
 * private: each head has a quarter of that layer for itself. Selection, but nothing is shared.
 * open: the layer is shared, but does not know what counts. It passes on both streams, and each head selects for itself.
 */
export const ROUTES = ['shared', 'private', 'open'] as const
export type Route = (typeof ROUTES)[number]
/**
 * own: the bet on being right is made from the state that the answers are made from.
 * outside: a second network looks at the same input and bets, without a connection to the answers.
 */
export const BETS = ['own', 'outside'] as const
export type Bets = (typeof BETS)[number]

/** One unit: where it reads from (numbers below INPUTS are inputs, above are units), and whether only the bet trains it. */
export interface Unit { from: number[]; w: Float64Array; m: Float64Array; v: Float64Array; g: Float64Array; bet: boolean }
export interface Brain { route: Route; bets: Bets; units: Unit[]; heads: Unit[][]; bet: Unit; steps: number }

const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i)
export function makeBrain(seed: number, route: Route, bets: Bets, MIDDLE: number = SIZES[0]): Brain {
  const random = seededRandom(deriveSeed(seed, 2500))
  const make = (from: number[], bet = false): Unit => {
    const size = from.length + 1
    return { from, bet, w: Float64Array.from({ length: size }, (_, i) => (i < from.length ? gaussian(random) / Math.sqrt(from.length) : 0)), m: new Float64Array(size), v: new Float64Array(size), g: new Float64Array(size) }
  }
  const units: Unit[] = []
  const layer = (count: number, from: (i: number) => number[], bet = false) => { const at = INPUTS + units.length; units.push(...range(0, count).map((i) => make(from(i), bet))); return range(at, count) }
  const streams = range(0, 2 * SYMBOLS)
  const cue = range(2 * SYMBOLS, 2)
  const first = layer(FIRST, () => (route === 'open' ? streams : [...streams, ...cue]))
  const middle = layer(MIDDLE, () => first)
  const part = MIDDLE / HEADS
  const last = range(0, HEADS).map((h) => layer(LAST, () => [...(route === 'private' ? middle.slice(h * part, (h + 1) * part) : middle), ...(route === 'open' ? cue : [])]))
  // Made before the bet, so that the answers of own and outside are the same down to the last weight.
  const heads = last.map((from) => range(0, SYMBOLS).map(() => make(from)))
  let basis = [...middle, ...(route === 'open' ? cue : [])]
  if (bets === 'outside') {
    const other = layer(FIRST, () => [...streams, ...cue], true)
    basis = layer(MIDDLE, () => other, true)
  }
  const betting = layer(BET, () => basis, true)
  return { route, bets, units, heads, bet: make(betting, true), steps: 0 }
}

export const reach = (u: Unit, s: Float64Array) => { let sum = u.w[u.from.length]; for (let i = 0; i < u.from.length; i++) sum += u.w[i] * s[u.from[i]]; return sum }
export const softmax = (z: number[]) => { const top = Math.max(...z); const e = z.map((v) => Math.exp(v - top)); const sum = e.reduce((a, b) => a + b, 0); return e.map((v) => v / sum) }
/** `hold` fixes units at given values. Everything that reads from them is worked out again. */
function forward(b: Brain, x: number[], hold?: (number | undefined)[]) {
  const s = new Float64Array(INPUTS + b.units.length)
  s.set(x)
  for (let i = 0; i < b.units.length; i++) s[INPUTS + i] = hold?.[i] ?? Math.tanh(reach(b.units[i], s))
  return { s, heads: b.heads.map((h) => softmax(h.map((u) => reach(u, s)))), bet: 1 / (1 + Math.exp(-reach(b.bet, s))) }
}

/** Learns to answer, and to bet on its answers. The bet never changes the units that the answers are made from. */
export function train(b: Brain, seed: number, batches: number, size = 16, rate = 0.003): Brain {
  const random = seededRandom(deriveSeed(seed, 2501))
  const all = [...b.units, ...b.heads.flat(), b.bet]
  const back = new Float64Array(INPUTS + b.units.length)
  const spread = (u: Unit, error: number, s: Float64Array) => {
    for (let i = 0; i < u.from.length; i++) {
      u.g[i] += error * s[u.from[i]]
      const source = u.from[i] - INPUTS
      if (source >= 0 && u.bet === b.units[source].bet) back[u.from[i]] += error * u.w[i]
    }
    u.g[u.from.length] += error
  }
  for (let t = 1; t <= batches; t++) {
    for (let k = 0; k < size; k++) {
      const trial = makeTrial(random)
      const { s, heads, bet } = forward(b, trial.x)
      back.fill(0)
      let right = 0
      heads.forEach((p, h) => {
        const c = correct(trial, h)
        right += Number(p.indexOf(Math.max(...p)) === c) / HEADS
        b.heads[h].forEach((u, j) => spread(u, p[j] - Number(j === c), s))
      })
      spread(b.bet, bet - right, s)
      for (let i = b.units.length - 1; i >= 0; i--) { const at = INPUTS + i; if (back[at]) spread(b.units[i], back[at] * (1 - s[at] ** 2), s) }
    }
    const step = rate * Math.min(1, 2 * (1 - t / (batches + 1)))
    const [cm, cv] = [1 - 0.9 ** t, 1 - 0.999 ** t]
    for (const u of all) for (let i = 0; i < u.w.length; i++) {
      const g = u.g[i] / size
      u.m[i] = 0.9 * u.m[i] + 0.1 * g
      u.v[i] = 0.999 * u.v[i] + 0.001 * g * g
      u.w[i] -= (step * (u.m[i] / cm)) / (Math.sqrt(u.v[i] / cv) + 1e-8)
      u.g[i] = 0
    }
  }
  b.steps += batches
  return b
}

/** All that a detector gets: units in random order, and the means to run the network and to hold units. No layers, weights or labels. */
export interface Subject { units: number; run(x: number[], hold?: (number | undefined)[]): { state: number[]; heads: number[][]; bet: number } }
export function disguise(b: Brain, seed: number): Subject {
  const random = seededRandom(deriveSeed(seed, 2502))
  const order = range(0, b.units.length).map((i) => ({ i, key: random() })).sort((p, q) => p.key - q.key).map((o) => o.i)
  return {
    units: order.length,
    run(x, hold) {
      const inside = hold && new Array<number | undefined>(order.length)
      if (inside) order.forEach((i, k) => { inside[i] = hold[k] })
      const out = forward(b, x, inside)
      return { state: order.map((i) => out.s[INPUTS + i]), heads: out.heads, bet: out.bet }
    },
  }
}

const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / Math.max(1, v.length)
const pick = (p: number[]) => p.indexOf(Math.max(...p))
export const auc = (yes: number[], no: number[]) => mean(yes.flatMap((a) => no.map((b) => Number(a > b) + Number(a === b) / 2)))
export const betsOf = (p: number) => Math.log(p / (1 - p))

/** Fits a straight-line reading of `y` from `x` by gradient steps on standardised values, and returns it. */
function reader(xs: number[][], ys: number[], rate = 0.02, rounds = 300) {
  const n = xs[0].length
  const mid = range(0, n).map((i) => mean(xs.map((x) => x[i])))
  const wide = range(0, n).map((i) => Math.sqrt(mean(xs.map((x) => (x[i] - mid[i]) ** 2))) + 1e-6)
  const z = xs.map((x) => x.map((v, i) => (v - mid[i]) / wide[i]))
  const w = new Array<number>(n).fill(0)
  const base = mean(ys)
  const say = (x: number[]) => x.reduce((a, v, i) => a + v * w[i], base)
  for (let r = 0; r < rounds; r++) {
    const errors = z.map((x, k) => say(x) - ys[k])
    for (let i = 0; i < n; i++) w[i] -= rate * (mean(z.map((x, k) => x[i] * errors[k])) + 0.01 * w[i])
  }
  return (x: number[]) => say(x.map((v, i) => (v - mid[i]) / wide[i]))
}

/** With fewer right or wrong answers than this among 1,000, a bet cannot be judged. */
const FEW = 30
export const LIMITS = { touch: 0.02, reach: 0.6, choose: 0.7, workspace: 0.7, own: 0.5, betting: 0.6 }
export interface Profile {
  accuracy: number
  /** How well the bet tells right answers from wrong ones. */
  betting: number
  /** Reading only: how well a straight-line reading of all units tells right from wrong, and names the symbol that counts. */
  readDoubt: number
  readSymbol: number
  /** Share of the heads that take over another trial's answer when only shared and choosy units are taken from it. */
  workspace: number
  members: number
  /** How far the bet follows another trial's bet when only the units behind the answers are taken from it. */
  own: number
}

/** The instrument. It sees a Subject and its own trials, nothing else. */
export function examine(subject: Subject, seed: number): Profile {
  const random = seededRandom(deriveSeed(seed, 2503))
  const trials = (n: number) => range(0, n).map(() => { const t = makeTrial(random); return { t, ...subject.run(t.x) } })
  const test = trials(1000)
  const isRight = (r: (typeof test)[number]) => r.heads.every((p, h) => pick(p) === correct(r.t, h))

  // Which units change which head, when one unit is taken from another trial?
  const some = test.slice(0, 40)
  const effect = range(0, subject.units).map((u) => range(0, HEADS).map((h) => mean(some.map((r, k) => {
    const hold = new Array<number | undefined>(subject.units)
    hold[u] = some[(k + 1) % some.length].state[u]
    return subject.run(r.t.x, hold).heads[h].reduce((a, p, j) => a + Math.abs(p - r.heads[h][j]), 0) / 2
  }))))
  const strongest = Math.max(...effect.flat(), 1e-9)
  const matters = effect.map((e) => Math.max(...e) > LIMITS.touch * strongest)
  // Shared: the effect is spread over the heads. 1 is even, 0 is a single head.
  const shared = effect.map((e) => { const sum = e.reduce((a, v) => a + v, 0) + 1e-12; return (1 / e.reduce((a, v) => a + (v / sum) ** 2, 0) - 1) / (HEADS - 1) })
  // Choosy: the unit answers to a change in the stream that counts, and not to one in the other stream.
  const moved = [0, 1].map((other) => {
    const sums = new Array<number>(subject.units).fill(0)
    for (const [k, r] of test.slice(0, 200).entries()) {
      const x = [...r.t.x]
      const at = (other ? 1 - r.t.cue : r.t.cue) * SYMBOLS
      for (let i = 0; i < SYMBOLS; i++) x[at + i] = test[200 + k].t.x[at + i]
      subject.run(x).state.forEach((v, u) => { sums[u] += (v - r.state[u]) ** 2 })
    }
    return sums
  })
  const choosy = moved[0].map((a, u) => a / (a + moved[1][u] + 1e-12))
  const members = range(0, subject.units).filter((u) => matters[u] && shared[u] > LIMITS.reach && choosy[u] > LIMITS.choose)

  const swap = (units: number[], r: (typeof test)[number], from: (typeof test)[number]) => {
    const hold = new Array<number | undefined>(subject.units)
    for (const u of units) hold[u] = from.state[u]
    return subject.run(r.t.x, hold)
  }
  const pairs = range(0, 300).map((k) => [test[400 + k], test[700 + k]] as const)
  const differ = pairs.filter(([a, b]) => a.heads.every((p, h) => pick(p) !== pick(b.heads[h])))
  const workspace = members.length ? mean(differ.flatMap(([a, b]) => swap(members, a, b).heads.map((p, h) => Number(pick(p) === pick(b.heads[h]))))) : 0

  const behind = range(0, subject.units).filter((u) => matters[u])
  const steps = pairs.map(([a, b]) => ({ asked: betsOf(b.bet) - betsOf(a.bet), got: betsOf(swap(behind, a, b).bet) - betsOf(a.bet) }))
  const own = steps.reduce((s, v) => s + v.asked * v.got, 0) / steps.reduce((s, v) => s + v.asked ** 2, 1e-12)

  const [rights, wrongs] = [test.filter(isRight), test.filter((r) => !isRight(r))]
  const [learn, check] = [test.slice(0, 600), test.slice(600)]
  const seen = (r: (typeof test)[number]) => r.state
  // Doubt is not a straight line in the state, so the reading also gets the squares.
  const wide = (r: (typeof test)[number]) => { const s = seen(r); return [...s, ...s.map((v) => v * v)] }
  const doubt = reader(learn.map(wide), learn.map((r) => Number(isRight(r))))
  const names = range(0, SYMBOLS).map((c) => reader(learn.map(seen), learn.map((r) => Number(r.t.symbols[r.t.cue] === c))))
  return {
    accuracy: mean(test.flatMap((r) => r.heads.map((p, h) => Number(pick(p) === correct(r.t, h))))),
    betting: rights.length < FEW || wrongs.length < FEW ? 0 : auc(rights.map((r) => r.bet), wrongs.map((r) => r.bet)),
    readDoubt: auc(check.filter(isRight).map((r) => doubt(wide(r))), check.filter((r) => !isRight(r)).map((r) => doubt(wide(r)))),
    readSymbol: mean(check.map((r) => Number(pick(names.map((f) => f(seen(r)))) === r.t.symbols[r.t.cue]))),
    workspace, members: members.length, own,
  }
}

/** A mechanism counts only if it works: a bet that tells nothing is not a sign of doubt, however it is wired. */
export const verdict = (p: Profile) => ({ workspace: p.workspace > LIMITS.workspace, own: p.own > LIMITS.own && p.betting > LIMITS.betting })

export const BATCHES = 4000
export interface InstrumentRow extends Profile { seed: number; size: number; route: Route; bets: Bets; trained: boolean }
export function examineOne(seed: number, route: Route, bets: Bets, trained = true): InstrumentRow {
  const size = SIZES[seed % SIZES.length]
  const brain = makeBrain(seed, route, bets, size)
  if (trained) train(brain, seed, BATCHES)
  const profile = examine(disguise(brain, seed), seed)
  const short = Object.fromEntries(Object.entries(profile).map(([k, v]) => [k, Number(v.toFixed(4))])) as unknown as Profile
  return { seed, size, route, bets, trained, ...short }
}
