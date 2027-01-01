// HC-20, third trial: does a made-up destination help while nothing is known?
import { ACTIONS, LIFE, ROOM, same, SEE, spot, toward, type Spot } from './chorus'
import { live, makeBrain, makeGate, type Brain, type Gate } from './gatekeeper'
import { deriveSeed, seededRandom } from './random'

export const HUNCH_PROTOCOL = 'HC-20-v3'
/**
 * What fills the gap while no sense or memory reports a place. The two numbers for how sure it is stay at 0 in every case.
 * none: nothing. presence: only "there is a report", without a direction. restless: a new made-up place every moment.
 * steady: one made-up place, kept until it is reached. search: a place where much has not been in view yet, kept until it is reached.
 * Its record lags by one moment, and the first place in a new room still goes by the last room. Kept as recorded; survey is the corrected one.
 * wander: nothing, and moves are random while neither food nor water is known.
 */
export const HUNCHES = ['none', 'presence', 'restless', 'steady', 'search', 'wander'] as const
/**
 * Follow-up after review. survey: search with an up-to-date record. late: steady, but only while neither food nor water is known,
 * the same moments in which wander moves at random.
 */
export const FOLLOW_UP = ['steady', 'late', 'wander', 'search', 'survey'] as const
export type Hunch = (typeof HUNCHES)[number] | (typeof FOLLOW_UP)[number]
export const HUNCH_LABELS: Record<Hunch, string> = {
  none: 'No hunch', presence: 'Only "there is something"', restless: 'A new made-up place every moment', steady: 'One made-up place until reached',
  search: 'Heads for what it has not seen', survey: 'Heads for what it has not seen, up to date', late: 'One made-up place, only if neither is known', wander: 'Moves at random',
}
export const HUNCH_TEST = 24000
const CELLS = ROOM * ROOM
const at = (i: number): Spot => ({ x: i % ROOM, y: Math.floor(i / ROOM) })
const near = (a: Spot, b: Spot) => Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) <= SEE

/** What a hunch has to go on: where the body has looked in this room. Never where things are. */
export interface Seeker { gate: Gate; goal: Spot | null; seen: boolean[]; searching: boolean; dark: number; views: number; since: number; waits: number[] }

const unknown = (gate: Gate, i: number) => gate.voices.every((v) => !v.claims[i])
export const lost = (gate: Gate) => unknown(gate, 0) && unknown(gate, 1)

export function makeSeeker(seed: number, hunch: Hunch, brain: Brain = makeBrain(seed), heldBack = false): Seeker {
  const gate = makeGate(seed, 'none', 'relative', brain, heldBack)
  gate.forgets = true
  const random = seededRandom(deriveSeed(seed, heldBack ? 501 : 500))
  const self: Seeker = { gate, goal: null, seen: Array<boolean>(CELLS).fill(false), searching: true, dark: 0, views: 0, since: 0, waits: [] }
  const current = Array<boolean>(CELLS).fill(false)
  let room = gate.world.sites
  const invent = (me: Spot): Spot => {
    // Every kind draws the same number of times.
    const [made, tie] = [spot(random), random()]
    if (hunch !== 'search' && hunch !== 'survey') return made
    const seen = hunch === 'survey' ? current : self.seen
    const gain = Array.from({ length: CELLS }, (_, i) => (same(at(i), me) ? -1 : seen.filter((s, j) => !s && near(at(i), at(j))).length))
    const most = Math.max(...gain)
    const choices = gain.flatMap((g, i) => (g === most ? [i] : []))
    return at(choices[Math.floor(tie * choices.length)])
  }
  gate.hint = ({ world }, x) => {
    if (hunch === 'none' || hunch === 'wander') return
    if (hunch === 'survey') {
      if (world.sites !== room) current.fill(false)
      room = world.sites
      view(current, world.me)
    }
    if (hunch === 'restless' || !self.goal || world.trip === 0 || same(self.goal, world.me)) self.goal = invent(world.me)
    if (hunch === 'late' && !lost(gate)) return
    for (const i of [0, 1]) if (unknown(gate, i)) {
      if (hunch === 'presence') x[5 * i] = 1
      else toward(x, 5 * i, world.me, self.goal)
    }
  }
  if (hunch === 'wander') gate.steer = () => (lost(gate) ? Math.floor(random() * ACTIONS) : null)
  look(self)
  gate.hint(gate, gate.x)
  return self
}

/** Marks what is in view from `me`, and counts what is new. */
function view(seen: boolean[], me: Spot): number {
  let fresh = 0
  for (let i = 0; i < CELLS; i++) if (!seen[i] && near(at(i), me)) {
    seen[i] = true
    fresh++
  }
  return fresh
}
const look = (self: Seeker) => view(self.seen, self.gate.world.me)

/** One moment. It also keeps count of how much new ground comes into view while nothing is known, and how long the first find in each room takes. */
export function seek(self: Seeker, learning: boolean, length = LIFE): number {
  const { gate } = self
  const { world } = gate
  const room = world.sites
  const blank = lost(gate)
  const worth = live(gate, learning, length)
  self.since++
  const found = world.found.some(Boolean)
  if (world.sites !== room) {
    if (self.searching) self.waits.push(self.since)
    self.seen.fill(false)
    self.since = 0
    self.searching = true
  } else if (found && self.searching) {
    self.waits.push(self.since)
    self.searching = false
  }
  const fresh = look(self)
  if (blank && world.sites === room) {
    self.dark++
    self.views += fresh
  }
  return worth
}

export interface Trip {
  /** Worth per 100 moments. */
  worth: number
  /** Moments until the first find in a new room, on average. A room without a find counts in full. */
  wait: number
  /** New squares in view per 100 moments in which nothing was known. */
  views: number
  /** Share of moments in which nothing was known. */
  dark: number
}
export interface HunchResult extends Trip { seed: number; hunch: Hunch; /** The steady creature, tested with another hunch. */ swapped?: Partial<Record<Hunch, Trip>> }

function examine(seed: number, hunch: Hunch, brain: Brain): Trip {
  const self = makeSeeker(seed, hunch, brain, true)
  let worth = 0
  for (let t = 0; t < HUNCH_TEST; t++) worth += seek(self, false)
  return { worth: (worth / HUNCH_TEST) * 100, wait: self.waits.reduce((a, b) => a + b, 0) / self.waits.length, views: (self.views / self.dark) * 100, dark: self.dark / HUNCH_TEST }
}

export function runHunch(seed: number, hunch: Hunch, life = LIFE): HunchResult {
  const school = makeSeeker(seed, hunch)
  while (school.gate.moment < life) seek(school, true, life)
  const { layer, judge } = school.gate
  const swapped = hunch === 'steady' ? Object.fromEntries((['none', 'presence', 'restless', 'search'] as const).map((h) => [h, examine(seed, h, { layer, judge })])) : undefined
  return { seed, hunch, ...examine(seed, hunch, { layer, judge }), ...(swapped && { swapped }) }
}
