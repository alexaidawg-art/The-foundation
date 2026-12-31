// HC-15, fifth trial: a stricter memory test, and larger networks.
// The same network and rules as the fourth trial, stored as a list of links so that 1,000 cells are practical.
// With 24 cells it reproduces the fourth trial exactly. A test checks this.
import { CHANNELS, finish, makeBody, RULES, STEPS } from './blank'
import { ARM, CUE, GROWTH, LIMIT, sight, walk, type Place } from './blankRecall'
import { MATCHED } from './blankSignal'
import { deriveSeed, gaussian, seededRandom } from './random'

export const SCALE_PROTOCOL = 'HC-15-v5'
export const SIZES = [24, 100, 1000] as const
export const LIFE = 20000
const TICKS = 20
const BASE = 24

interface Link { from: number; to: number; w: number; used: number }
export interface Web {
  cells: number
  input: number[][]
  /** Links by the target they reach, and by the cell they leave. */
  into: Link[][]
  outOf: Link[][]
}
export interface Glow { voltage: Float64Array; trace: Float64Array; last: number[] }

export function makeWeb(seed: number, cells: number): Web {
  const random = seededRandom(deriveSeed(seed, 2))
  const input = Array.from({ length: cells }, (_, i) => STEPS.map((_, s) => (i % 4 === s ? 0.8 + 0.4 * random() : 0.15 * random())))
  return { cells, input, into: Array.from({ length: cells + CHANNELS }, () => []), outOf: Array.from({ length: cells }, () => []) }
}

export function link(web: Web, from: number, to: number, w: number): void {
  const l = { from, to, w, used: 0 }
  web.into[to].push(l)
  web.outOf[from].push(l)
}

export const quiet = (cells: number): Glow => ({ voltage: new Float64Array(cells + CHANNELS), trace: new Float64Array(cells), last: [] })

/** One moment. Returns the output that fired, or -1. Inhibition is per share of active cells, so it does not grow with size. */
export function fireWeb(web: Web, view: number[], random: () => number, glow: Glow): number {
  const { cells, input, into, outOf } = web
  const { voltage, trace } = glow
  const targets = cells + CHANNELS
  const calm = (GROWTH.calm * BASE) / cells
  const current = input.map((weights) => weights.reduce((sum, w, s) => sum + w * (view[s] > 0 ? 0.5 + 0.5 * view[s] : 0), 0) * RULES.drive)
  for (const links of into) for (const l of links) l.used = 0
  const next = new Float64Array(targets)
  let last = glow.last
  let acting = -1
  for (let t = 0; t < TICKS; t++) {
    const now: number[] = []
    for (let i = 0; i < cells; i++) trace[i] *= RULES.trace
    for (const i of last) trace[i] = 1
    for (let j = 0; j < targets; j++) next[j] = voltage[j] * RULES.leak
    for (const i of last) for (const l of outOf[i]) next[l.to] += l.w
    for (let j = 0; j < targets; j++) {
      // The first output to fire holds the others silent for the rest of the moment.
      if (j >= cells && acting >= 0 && j !== acting) continue
      let v = next[j]
      if (j < cells) v += current[j] + RULES.noise * gaussian(random) - calm * last.length
      if (v >= 1) {
        voltage[j] = 0
        if (j < cells) now.push(j)
        else acting = j
        for (const l of into[j]) l.used += trace[l.from] / TICKS
      } else voltage[j] = Math.max(-1, v)
    }
    last = now
  }
  glow.last = last
  return acting < 0 ? -1 : acting - cells
}

/** The wiring rule of the earlier trials. Sprouting is per cell, so a larger network grows as fast for its size. */
export function rewireWeb(web: Web, signal: number, grow: number, random: () => number): void {
  const { cells, into, outOf } = web
  for (let j = 0; j < into.length; j++) {
    let dropped = false
    for (const l of into[j]) {
      const w = l.w * (1 - (l.w >= RULES.settled ? RULES.settledFade : RULES.fade)) + RULES.learn * signal * l.used
      l.w = w < RULES.drop ? 0 : Math.min(RULES.max, w)
      if (!l.w) {
        dropped = true
        outOf[l.from].splice(outOf[l.from].indexOf(l), 1)
      }
    }
    if (dropped) into[j] = into[j].filter((l) => l.w > 0)
  }
  for (let n = (grow * cells) / BASE; n > 0 && random() < n; n--) {
    const to = Math.floor(random() * into.length)
    const from = Math.floor(random() * cells)
    if (from !== to && into[to].length < GROWTH.into && outOf[from].length < GROWTH.outOf && !into[to].some((l) => l.from === from)) link(web, from, to, RULES.start)
  }
}

export interface Grown { web: Web; cue: number; life: number[] }

/** One life in the corridors, by the rules of the fourth trial's "full" version. */
export function* growWeb(seed: number, cells: number): Generator<number, Grown> {
  const web = makeWeb(seed, cells)
  const body = makeBody(seed)
  const noise = seededRandom(deriveSeed(seed, 41))
  const foods = seededRandom(deriveSeed(seed, 42))
  let food = Math.floor(foods() * 4)
  let place: Place = { corridor: 0, steps: 0 }
  let age = 0
  let hunger = 0.5
  let cue = LIMIT
  let lately = 0.5
  let glow = quiet(cells)
  const rounds: [number, number][] = Array.from({ length: 10 }, () => [0, 0])
  const far = (view: number[]) => view.reduce((sum, v) => sum + v, 0)
  for (let moment = 0; moment < LIFE; moment++) {
    if (moment % 50 === 49) yield moment / LIFE
    const before = sight(food, place)
    const output = fireWeb(web, age < cue ? before : [0, 0, 0, 0], noise, glow)
    const direction = output < 0 ? null : body[output]
    place = walk(place, direction)
    age++
    const ate = place.corridor === food && place.steps === ARM
    let signal = ate ? RULES.reward * hunger : 0
    if (direction !== null && !ate) {
      const change = far(before) - far(sight(food, place))
      signal += (Math.abs(change) < 1e-9 ? 0 : Math.sign(change)) * MATCHED - RULES.effort
    }
    hunger = ate ? 0 : Math.min(1, hunger + RULES.hungerRate)
    rewireWeb(web, signal, RULES.sprout * 2 * hunger, seededRandom(deriveSeed(deriveSeed(seed, 43), moment)))
    if (ate || age === LIMIT) {
      const tenth = rounds[Math.floor((moment * 10) / LIFE)]
      tenth[0]++
      tenth[1] += Number(ate)
      lately = 0.9 * lately + 0.1 * Number(ate)
      if (lately > 0.7 || lately < 0.3) {
        cue = Math.min(LIMIT, Math.max(CUE, cue + (lately > 0.7 ? -1 : 1)))
        lately = 0.5
      }
      food = Math.floor(foods() * 4)
      place = { corridor: 0, steps: 0 }
      age = 0
      glow = quiet(cells)
    }
  }
  return { web, cue, life: rounds.map(([n, ok]) => ok / Math.max(1, n)) }
}

export const ROUNDS = 100
/** Moments in which the body is let go and the first step counts. */
export const REPLY = 15
export const DELAYS = [0, 2, 5, 10, 20] as const
/** The delay used for the main comparison and for every control. */
export const MAIN_DELAY = 5

export function cut(web: Web): Web {
  const bare: Web = { ...web, into: web.into.map(() => []), outOf: web.outOf.map(() => []) }
  for (let j = web.cells; j < web.into.length; j++) for (const l of web.into[j]) link(bare, l.from, j, l.w)
  return bare
}

const NOTHING = [0, 0, 0, 0]
const facing = (food: number) => STEPS.map((_, s) => Number(s === food))

/** Shows each cue in turn while the body is held still, then waits, then lets go. Returns the first direction chosen, or null. */
function choose(web: Web, seed: number, round: number, cues: number[], gap: number, delay: number, mode: 'dark' | 'cleared' | 'lit'): number | null {
  const body = makeBody(seed)
  const noise = seededRandom(deriveSeed(deriveSeed(seed, 145), round))
  let glow = quiet(web.cells)
  const step = (view: number[]) => {
    if (mode === 'cleared') glow = quiet(web.cells)
    const output = fireWeb(web, view, noise, glow)
    return output < 0 ? null : body[output]
  }
  const dark = mode === 'lit' ? facing(cues[cues.length - 1]) : NOTHING
  cues.forEach((food, n) => {
    if (n) for (let i = 0; i < gap; i++) step(NOTHING)
    for (let i = 0; i < CUE; i++) step(facing(food))
  })
  for (let i = 0; i < delay; i++) step(dark)
  for (let i = 0; i < REPLY; i++) {
    const direction = step(dark)
    if (direction !== null) return direction
  }
  return null
}

export interface Choice { /** Hits minus false alarms, averaged over the four directions. */ score: number; /** Share of rounds with any step. */ replied: number }

export function delayedChoice(web: Web, seed: number, delay: number, mode: 'dark' | 'cleared' | 'lit' = 'dark'): Choice {
  let score = 0
  let replied = 0
  for (let round = 0; round < ROUNDS; round++) {
    const food = round % 4
    const direction = choose(web, seed, round, [food], 0, delay, mode)
    if (direction === null) continue
    replied += 1 / ROUNDS
    score += direction === food ? 1 / ROUNDS : -1 / (3 * ROUNDS)
  }
  return { score, replied }
}

export interface Switch { latest: number; first: number; other: number }

/** One cue, two dark moments, a different cue, then the main delay. Which of the two does the first step follow? */
export function switchedCue(web: Web, seed: number): Switch {
  const result = { latest: 0, first: 0, other: 0 }
  const rounds = 120
  for (let round = 0; round < rounds; round++) {
    const first = round % 4
    const latest = (first + 1 + (Math.floor(round / 4) % 3)) % 4
    const direction = choose(web, seed, 1000 + round, [first, latest], 2, MAIN_DELAY, 'dark')
    if (direction === null) continue
    result[direction === latest ? 'latest' : direction === first ? 'first' : 'other'] += 1 / rounds
  }
  return result
}

/** Wired by hand: cells feed the output for their sense, and each is kept going by five others that prefer the same sense. */
export function wiredWeb(seed: number, cells: number): Web {
  const web = makeWeb(seed, cells)
  makeBody(seed).forEach((d, c) => { if (d !== null) for (let i = d; i < BASE; i += 4) link(web, i, cells + c, 1.2) })
  for (let to = 0; to < cells; to++) for (let k = 1; k <= 5; k++) link(web, (to + 4 * k) % cells, to, 0.5)
  return web
}

export interface ScaleResult {
  seed: number
  cells: number
  delays: Record<number, Choice>
  cut: Choice
  cleared: Choice
  lit: Choice
  switched: Switch
  cue: number
  life: number[]
  links: number
}

export function measure(seed: number, { web, cue, life }: Grown): ScaleResult {
  return {
    seed, cells: web.cells,
    delays: Object.fromEntries(DELAYS.map((d) => [d, delayedChoice(web, seed, d)])),
    cut: delayedChoice(cut(web), seed, MAIN_DELAY),
    cleared: delayedChoice(web, seed, MAIN_DELAY, 'cleared'),
    lit: delayedChoice(web, seed, MAIN_DELAY, 'lit'),
    switched: switchedCue(web, seed), cue, life,
    links: web.into.reduce((sum, l) => sum + l.length, 0),
  }
}

export const runScale = (seed: number, cells: number) => measure(seed, finish(growWeb(seed, cells)))
