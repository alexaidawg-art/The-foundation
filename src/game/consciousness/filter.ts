// HC-20: many processes say where food and water are. Some say what they saw, some make it up.
// Is it the number of processes that does harm, or the lack of a filter? Suggested by Alex after HC-19.
import { act, ACTIONS, best, BLINK, EXPLORE, Layer, LIFE, LOOK_AHEAD, makeWorld, MOVES, RATE, report, same, SEE, SENSES, spot, toward, walls, type Spot, type World } from './chorus'
import { deriveSeed, seededRandom } from './random'

export const FILTER_PROTOCOL = 'HC-20-v1'
/** truthful: extra pairs of eyes with a short memory. phantom: hold on to a made-up place. static: a new made-up place every moment. */
export const KINDS = ['truthful', 'phantom', 'static'] as const
export type Kind = (typeof KINDS)[number]
/**
 * open: every report counts the same. trust: reports count by how often their process proved right.
 * swapped: the same weights, given to the wrong processes.
 * genuine: made-up reports are left out by hand. Memories that are out of date still count in full.
 */
export const GATES = ['open', 'trust', 'swapped', 'genuine'] as const
export type Gate = (typeof GATES)[number]
export const EXTRAS = [0, 5, 10, 20] as const
/** After this many moments the processes trade channels, so trust has to be earned again. */
export const TRADE = 1000
const HOLD = 1 / 20
const FORGET = 0.9
const SHARPNESS = 4
export const TEST = 6000
const CELLS = 40
const INPUTS = 27

type Claims = [Spot | null, Spot | null]
interface Reporter { real: boolean; claims: Claims }

export interface Mind {
  extra: number
  kind: Kind
  gate: Gate
  world: World
  random: () => number
  /** Sight, working memory and episodic memory first, then the extra ones. */
  reporters: Reporter[]
  right: Float64Array
  wrong: Float64Array
  layer: Layer
  x: Float64Array
  moment: number
  /** Moments when a sight or memory pointed at something truly there, and how often the best-valued move pointed toward it. (Not the move made: a few are random, and walls can stop it.) */
  /** Exploratory: made-up reports are dropped while sight or memory reports a place too (known), or while neither does (unknown). */
  mute?: 'known' | 'unknown'
  chances: number
  followed: number
}

export function makeMind(seed: number, extra: number, kind: Kind, gate: Gate, layer?: Layer, stream = 82): Mind {
  const all = Array.from({ length: INPUTS }, (_, i) => i)
  const reporters = Array.from({ length: 3 + extra }, (_, i): Reporter => ({ real: i < 3 || kind === 'truthful', claims: [null, null] }))
  const mind: Mind = {
    extra, kind, gate, world: makeWorld(seededRandom(deriveSeed(seed, stream))), random: seededRandom(deriveSeed(seed, stream + 1)), reporters,
    right: new Float64Array(reporters.length), wrong: new Float64Array(reporters.length),
    layer: layer ?? new Layer(INPUTS, Array.from({ length: CELLS }, () => all), seededRandom(deriveSeed(seed, 81))), x: new Float64Array(INPUTS), moment: 0, chances: 0, followed: 0,
  }
  claim(mind)
  mind.x = pool(mind)
  return mind
}

function claim({ world, reporters, kind, random }: Mind): void {
  reporters[0].claims = [world.seen[0] ? world.sites[0] : null, world.seen[1] ? world.sites[1] : null]
  reporters[1].claims = [...world.recent]
  reporters[2].claims = [...world.found]
  for (const r of reporters.slice(3)) {
    if (kind === 'truthful' && world.trip === 0) r.claims = [null, null]
    for (const i of [0, 1]) {
      if (kind === 'truthful') {
        const s = world.sites[i]
        if (Math.max(Math.abs(s.x - world.me.x), Math.abs(s.y - world.me.y)) <= SEE && random() < BLINK) r.claims[i] = s
      } else if (!r.claims[i] || kind === 'static' || random() < HOLD) r.claims[i] = spot(random)
    }
  }
}

/** How much each process counts now. */
export function weights({ gate, reporters, right, wrong }: Mind): number[] {
  if (gate === 'open') return reporters.map(() => 1)
  if (gate === 'genuine') return reporters.map((r) => Number(r.real))
  const trust = reporters.map((_, i) => ((right[i] + 1) / (right[i] + wrong[i] + 2)) ** SHARPNESS)
  const shift = Math.ceil(reporters.length / 2)
  return gate === 'trust' ? trust : trust.map((_, i) => trust[(i + shift) % trust.length])
}

const one = new Float64Array(5)
const senses = new Float64Array(SENSES)
/**
 * Weights are relative. If only distrusted processes report, their direction still comes in at full strength: this filter cannot abstain.
 * One average direction for food and one for water, whatever the number of processes. So the learning layer has the same size everywhere.
 */
function pool(mind: Mind): Float64Array {
  const x = new Float64Array(INPUTS)
  const { world, reporters } = mind
  const w = weights(mind)
  for (const i of [0, 1]) {
    let total = 0
    const known = reporters.slice(0, 3).some((r) => r.claims[i]) ? 'known' : 'unknown'
    reporters.forEach((r, n) => {
      if (!r.claims[i] || !w[n] || (!r.real && mind.mute === known)) return
      one.fill(0)
      toward(one, 0, world.me, r.claims[i])
      total += w[n]
      for (let k = 0; k < 5; k++) x[5 * i + k] += w[n] * one[k]
    })
    if (total) for (let k = 0; k < 5; k++) x[5 * i + k] /= total
  }
  // The gust next to the body, both needs, and the forecast of the gust, as in HC-19. These are always true.
  for (const p of [0, 3, 4]) report(world, p, senses)
  x.set(senses.subarray(10, 15), 10)
  x.set(senses.subarray(35, 43), 15)
  walls(world, x, 23)
  return x
}

/** Reality has the last word: a report is right if something was found where it said, and wrong if the place was empty or it was elsewhere. */
export function check(mind: Mind, ate: number): void {
  const { world, reporters, right, wrong } = mind
  if (ate < 0 && world.trip === 0) return
  reporters.forEach((r, n) => {
    const judge = (ok: boolean) => {
      right[n] = right[n] * FORGET + Number(ok)
      wrong[n] = wrong[n] * FORGET + Number(!ok)
    }
    if (ate >= 0) {
      if (r.claims[ate]) judge(same(r.claims[ate], world.found[ate]!))
    } else for (const c of r.claims) if (c && same(c, world.me)) judge(false)
  })
}

/** One moment. With `learning`, it also learns from what came of it. */
export function step(mind: Mind, learning: boolean, length = LIFE): number {
  const { layer, world, random, x, reporters } = mind
  const q = layer.run(x)
  const action = random() < (learning ? EXPLORE : 0.05) ? Math.floor(random() * ACTIONS) : best(q)
  const real = world.sites.filter((s, i) => reporters.slice(0, 3).some((r) => r.claims[i] && same(r.claims[i], s)))
  if (real.length) {
    mind.chances++
    const [dx, dy] = MOVES[best(q)]
    if (real.some((s) => dx * (s.x - world.me.x) + dy * (s.y - world.me.y) > 0)) mind.followed++
  }
  const worth = act(world, action)
  check(mind, world.needs.indexOf(0))
  if (++mind.moment % TRADE === 0) {
    for (let i = mind.right.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      for (const list of [mind.right, mind.wrong]) [list[i], list[j]] = [list[j], list[i]]
    }
  }
  claim(mind)
  const next = pool(mind)
  if (learning) {
    const ahead = Math.max(...layer.run(next))
    layer.learn(x, action, worth + LOOK_AHEAD * ahead - layer.run(x)[action], RATE.start + (RATE.end - RATE.start) * Math.min(1, mind.moment / length))
  }
  mind.x = next
  return worth
}

export interface Score { /** Worth per 100 moments. */ worth: number; /** How often the best-valued move points toward something truly there, when sight or memory reports it. */ followed: number }

/** Separately drawn rooms and no more learning. Trust starts from nothing here too, because it is part of living, not of schooling. */
export function exam(seed: number, extra: number, kind: Kind, gate: Gate, layer: Layer, mute?: Mind['mute']): Score {
  const mind = makeMind(seed, extra, kind, gate, layer, 84)
  mind.mute = mute
  mind.x = pool(mind)
  let worth = 0
  for (let t = 0; t < TEST; t++) worth += step(mind, false)
  return { worth: (worth / TEST) * 100, followed: mind.followed / mind.chances }
}

export function school(seed: number, extra: number, kind: Kind, gate: Gate, life = LIFE): Layer {
  const mind = makeMind(seed, extra, kind, gate)
  while (mind.moment < life) step(mind, true, life)
  return mind.layer
}

export interface FilterResult extends Score {
  seed: number
  extra: number
  kind: Kind
  gate: Gate
  /** Raised with trust, then tested with the filter taken away. */
  opened?: Score
}

export function runFilter(seed: number, extra: number, kind: Kind, gate: Gate, life = LIFE): FilterResult {
  const layer = school(seed, extra, kind, gate, life)
  return { seed, extra, kind, gate, ...exam(seed, extra, kind, gate, layer), ...(gate === 'trust' && extra ? { opened: exam(seed, extra, kind, 'open', layer) } : {}) }
}

/** Every condition of the trial, for one seed. */
export const CONDITIONS: [number, Kind, Gate][] = [
  [0, 'truthful', 'open'], [0, 'truthful', 'trust'],
  ...EXTRAS.slice(1).flatMap((n) => KINDS.flatMap((kind) => GATES.filter((g) => kind !== 'truthful' || g === 'open' || g === 'trust').map((g): [number, Kind, Gate] => [n, kind, g]))),
]
