// HC-25, second round: networks that do the same with their signals stored in other ways, and instruments that first look for units that belong together.
import { disguise, examine, INPUTS, makeTrial, reach, softmax, type Brain, type Profile, type Subject, type Unit } from './instrument.ts'
import { deriveSeed, gaussian, seededRandom } from './random.ts'

export const INSTRUMENT2_PROTOCOL = 'HC-25-v2'
const COPIES = 3
export const NOISE = 0.1

/**
 * How the signals of a trained network are stored. What it does stays the same.
 * plain: one unit for each signal.
 * copies: three equal units, and readers take the middle value. ChatGPT's attack on the first round.
 * flipped: as copies, but each unit has its own sign and scale.
 * noisy: as copies, but each unit has its own small error.
 * turned: three copies of every layer, each mixed in its own way, so that no two units agree.
 */
export const STORAGES = ['plain', 'copies', 'flipped', 'noisy', 'turned'] as const
export type Storage = (typeof STORAGES)[number]

const range = (n: number) => Array.from({ length: n }, (_, i) => i)
const middle = (a: number, b: number, c: number) => Math.max(Math.min(a, b), Math.min(Math.max(a, b), c))
function shuffled(n: number, random: () => number) { return range(n).map((i) => ({ i, key: random() })).sort((a, b) => a.key - b.key).map((o) => o.i) }

/** A random turn: rows of length 1 that stand at right angles. */
function turn(n: number, random: () => number): number[][] {
  const rows: number[][] = []
  while (rows.length < n) {
    const r = Array.from({ length: n }, () => gaussian(random))
    for (let again = 0; again < 2; again++) for (const q of rows) { const d = r.reduce((s, v, i) => s + v * q[i], 0); for (let i = 0; i < n; i++) r[i] -= d * q[i] }
    const size = Math.hypot(...r)
    if (size > 1e-6) rows.push(r.map((v) => v / size))
  }
  return rows
}

/** Units of one layer that have the same readers. Only these are mixed with each other, so nothing becomes shared that was not. */
export function blocks(b: Brain): number[][] {
  const readers = b.units.map(() => [] as string[])
  const note = (u: Unit, name: string) => { for (const i of u.from) if (i >= INPUTS) readers[i - INPUTS].push(name) }
  b.units.forEach((u, k) => note(u, `u${k}`))
  b.heads.forEach((h, k) => h.forEach((u) => note(u, `h${k}`)))
  note(b.bet, 'bet')
  const depth: number[] = []
  const found = new Map<string, number[]>()
  b.units.forEach((u, k) => {
    depth[k] = 1 + Math.max(0, ...u.from.map((i) => (i >= INPUTS ? depth[i - INPUTS] : 0)))
    const name = `${depth[k]} ${readers[k].join()}`
    found.set(name, [...(found.get(name) ?? []), k])
  })
  return [...found.entries()].sort((p, q) => Number.parseInt(p[0]) - Number.parseInt(q[0])).map(([, units]) => units)
}

export function store(b: Brain, storage: Storage, seed: number): Subject {
  if (storage === 'plain') return disguise(b, seed)
  const random = seededRandom(deriveSeed(seed, 2510))
  const parts = blocks(b).map((units) => ({
    units,
    codes: range(COPIES).map(() => (storage === 'turned' ? turn(units.length, random) : units.map(() => (storage === 'flipped' ? (random() < 0.5 ? -1 : 1) * (0.5 + random()) : 1)))),
  }))
  const count = b.units.length * COPIES
  const order = shuffled(count, random)
  return {
    units: count,
    run(x, hold) {
      const held = new Array<number | undefined>(count)
      if (hold) order.forEach((i, k) => { held[i] = hold[k] })
      const s = new Float64Array(INPUTS + b.units.length)
      s.set(x)
      const body = new Array<number>(count)
      // The error depends on the input, so that the same input always gives the same states.
      const error = storage === 'noisy' ? seededRandom(Math.floor(Math.abs(x[0] * 1e9)) >>> 0) : null
      let at = 0
      for (const { units, codes } of parts) {
        const signal = units.map((k) => Math.tanh(reach(b.units[k], s)))
        const read = codes.map((code) => {
          const stored = units.map((_, i) => {
            const c = code[i]
            // The error is drawn for held units as well. Otherwise holding one unit would change the error of all that follow.
            const v = (typeof c === 'number' ? c * signal[i] : c.reduce((a, w, j) => a + w * signal[j], 0)) + (error ? NOISE * gaussian(error) : 0)
            body[at] = held[at] ?? v
            return body[at++]
          })
          return units.map((_, i) => { const c = code[i]; return typeof c === 'number' ? stored[i] / c : stored.reduce((a, v, r) => a + v * (code[r] as number[])[i], 0) })
        })
        units.forEach((k, i) => { s[INPUTS + k] = middle(read[0][i], read[1][i], read[2][i]) })
      }
      return { state: order.map((i) => body[i]), heads: b.heads.map((h) => softmax(h.map((u) => reach(u, s)))), bet: 1 / (1 + Math.exp(-reach(b.bet, s))) }
    },
  }
}

/**
 * The decoy: every head has a complete network of its own, and all four happen to be the same. The bet belongs to the first.
 * It does just what the shared network does, but nothing in it reaches more than one head. So there is no shared workspace.
 */
export function separate(b: Brain, seed: number): Subject {
  const answering = range(b.units.length).filter((i) => !b.units[i].bet)
  const places = b.heads.flatMap((_, h) => (h === 0 ? range(b.units.length) : answering).map((unit) => ({ h, unit })))
  const order = shuffled(places.length, seededRandom(deriveSeed(seed, 2511)))
  return {
    units: places.length,
    run(x, hold) {
      const held = b.heads.map(() => new Array<number | undefined>(b.units.length))
      if (hold) order.forEach((i, k) => { held[places[i].h][places[i].unit] = hold[k] })
      const all = b.heads.map((_, h) => {
        const s = new Float64Array(INPUTS + b.units.length)
        s.set(x)
        b.units.forEach((u, i) => { if (h === 0 || !u.bet) s[INPUTS + i] = held[h][i] ?? Math.tanh(reach(u, s)) })
        return s
      })
      return { state: order.map((i) => all[places[i].h][INPUTS + places[i].unit]), heads: b.heads.map((h, k) => softmax(h.map((u) => reach(u, all[k])))), bet: 1 / (1 + Math.exp(-reach(b.bet, all[0]))) }
    },
  }
}

/**
 * single: the first instrument, which takes one unit at a time.
 * grouped: units whose states go together are held together.
 * careful: as grouped, but only units that do nothing when they are changed alone.
 */
export const INSTRUMENTS = ['single', 'grouped', 'careful'] as const
export type Instrument = (typeof INSTRUMENTS)[number]
export const AGREE = 0.99
export const SILENT = 0.02

export function group(subject: Subject, instrument: Instrument, seed: number): { subject: Subject; groups: number[][] } {
  if (instrument === 'single') return { subject, groups: range(subject.units).map((u) => [u]) }
  const random = seededRandom(deriveSeed(seed, 2512))
  const watched = range(120).map(() => { const { x } = makeTrial(random); return { x, ...subject.run(x) } })
  const normal = range(subject.units).map((u) => {
    const v = watched.map((r) => r.state[u])
    const mid = v.reduce((a, c) => a + c, 0) / v.length
    const size = Math.hypot(...v.map((c) => c - mid)) || 1
    return v.map((c) => (c - mid) / size)
  })
  // Does a unit change any head, when it alone is taken from another trial?
  const silent = (u: number) => instrument === 'grouped' || range(20).every((k) => {
    const hold = new Array<number | undefined>(subject.units)
    hold[u] = watched[k + 1].state[u]
    return subject.run(watched[k].x, hold).heads.every((p, h) => p.every((v, j) => Math.abs(v - watched[k].heads[h][j]) < SILENT))
  })
  const groups: { units: number[]; open: boolean }[] = []
  for (const u of range(subject.units)) {
    const open = silent(u)
    const fits = open && groups.find((g) => g.open && Math.abs(normal[g.units[0]].reduce((s, v, i) => s + v * normal[u][i], 0)) > AGREE)
    if (fits) fits.units.push(u)
    else groups.push({ units: [u], open })
  }
  const lists = groups.map((g) => g.units)
  // What a group shows is the state of its first unit. What it takes from another trial is the state of all of them.
  const memory = lists.map(() => new Map<number, number[]>())
  return {
    groups: lists,
    subject: {
      units: lists.length,
      run(x, hold) {
        const inside = hold && new Array<number | undefined>(subject.units)
        if (inside) lists.forEach((g, k) => { const v = hold[k]; if (v !== undefined) { const all = memory[k].get(v); g.forEach((u, i) => { inside[u] = all ? all[i] : v }) } })
        const out = subject.run(x, inside)
        const state = lists.map((g, k) => { const v = out.state[g[0]]; if (g.length > 1 && !hold) memory[k].set(v, g.map((u) => out.state[u])); return v })
        return { ...out, state }
      },
    },
  }
}

export interface Round2 extends Profile { instrument: Instrument; groups: number }
export function examineWith(subject: Subject, instrument: Instrument, seed: number): Round2 {
  const g = group(subject, instrument, seed)
  const p = examine(g.subject, seed)
  return { instrument, groups: g.groups.length, ...(Object.fromEntries(Object.entries(p).map(([k, v]) => [k, Number(v.toFixed(4))])) as unknown as Profile) }
}
