// HC-15, fourth trial: can the network grow a memory of its own? There is no store and no recall rule here.
// The only thing that can outlast a cue is activity that keeps going round connections the network has grown between its own cells.
import { act, CELLS, createBlank, finish, fire, RULES, STEPS, TARGETS, type Afterglow, type Net } from './blank'
import { MATCHED, rewire } from './blankSignal'
import { deriveSeed, seededRandom } from './random'

export const RECALL_PROTOCOL = 'HC-15-v4'
export const LIFE = 20000
/** Four corridors meet in the middle. The food lies at the end of one of them. */
export const ARM = 6
/** Moments for which the food can be sensed at the start of a round. After that it is dark. */
export const CUE = 2
export const LIMIT = 15
export const ROUNDS = 100
/** A direction counts as held when hits minus false alarms reach this. Always walking the same way gives 0. */
export const HELD = 0.5

export const RECALL_ARMS = ['lit', 'full', 'noLoops', 'noGlow', 'randomSignal', 'noDrive'] as const
export type RecallArm = (typeof RECALL_ARMS)[number]
export const RECALL_LABELS: Record<RecallArm, string> = {
  lit: 'Food never hidden (upper limit)',
  full: 'Can grow links between its own cells',
  noLoops: 'Can grow links to outputs only',
  noGlow: 'Activity cleared every moment',
  randomSignal: 'Teaching signal with random sign',
  noDrive: 'Can grow links, no drive',
}

/** Changes made to a finished network for a test. */
export const LESIONS = ['none', 'cut', 'shuffled', 'cleared', 'long'] as const
export type RecallLesion = (typeof LESIONS)[number]
export const LESION_LABELS: Record<RecallLesion, string> = {
  none: 'Left as it is',
  cut: 'Links between cells cut',
  shuffled: 'Links between cells shuffled',
  cleared: 'Activity cleared every moment',
  long: 'Corridors twice as long',
}

/**
 * Changed from the earlier trials, for every version. Chosen on practice seeds 1 to 8 with the "full" version.
 * calm: each spike holds back every cell in the next tick. into, outOf: most links a cell can receive and send.
 * The old limit counted strength, so a cell with one strong link could never grow a second one.
 */
export const GROWTH = { calm: 0.15, into: 10, outOf: 6 }
export const silence = (): Afterglow => ({ voltage: new Array<number>(TARGETS).fill(0), trace: new Array<number>(CELLS).fill(0), last: [], calm: GROWTH.calm })

/** Position in the corridors: which one, and how far from the middle. */
export interface Place { corridor: number; steps: number }

/** Walls block sideways steps. Only the middle opens onto all four corridors. */
export function walk({ corridor, steps }: Place, direction: number | null, length = ARM): Place {
  if (direction === null) return { corridor, steps }
  if (steps === 0) return { corridor: direction, steps: 1 }
  if (direction === corridor) return { corridor, steps: Math.min(length, steps + 1) }
  return { corridor, steps: direction === (corridor + 2) % 4 ? steps - 1 : steps }
}

/** Distance to the food in each direction, from 0 to 1. */
export function sight(food: number, { corridor, steps }: Place, length = ARM): number[] {
  const view = STEPS.map(() => 0)
  const along = steps === 0 || corridor === food ? steps : corridor === (food + 2) % 4 ? -steps : 0
  view[food] = (length - along) / length
  if (steps > 0 && along === 0) view[(corridor + 2) % 4] = steps / length
  return view
}

const far = (view: number[]) => view.reduce((sum, v) => sum + v, 0)

/**
 * Finished networks play 25 rounds for each corridor. For each corridor: how often its end was reached when the food was there (hits),
 * minus how often it was reached when the food was somewhere else (false alarms).
 */
export function testRecall(seed: number, original: Net, options: { lit?: boolean; lesion?: RecallLesion; glow?: boolean } = {}): number[] {
  const { lit = false, lesion = 'none', glow = true } = options
  const { body } = createBlank(seed, 'neither')
  const net: Net = { input: original.input, weights: original.weights.map((row) => [...row]), used: original.used.map((row) => row.map(() => 0)) }
  if (lesion === 'cut') for (let j = 0; j < CELLS; j++) net.weights[j].fill(0)
  if (lesion === 'shuffled') shuffleLoops(net, seededRandom(deriveSeed(seed, 44)))
  const length = lesion === 'long' ? ARM * 2 : ARM
  const hits = [0, 0, 0, 0]
  const alarms = [0, 0, 0, 0]
  for (let round = 0; round < ROUNDS; round++) {
    const food = round % 4
    const noise = seededRandom(deriveSeed(deriveSeed(seed, 45), round))
    let place: Place = { corridor: 0, steps: 0 }
    let state = silence()
    for (let i = 0; i < (LIMIT * length) / ARM; i++) {
      if (!glow || lesion === 'cleared') state = silence()
      const direction = act(fire(net, lit || i < CUE ? sight(food, place, length) : [0, 0, 0, 0], noise, state), body)
      place = walk(place, direction, length)
      if (place.steps < length) continue
      // Food ends the round. So does the end of a wrong corridor.
      if (place.corridor === food) hits[food] += 4 / ROUNDS
      else alarms[place.corridor] += 4 / (3 * ROUNDS)
      break
    }
  }
  return hits.map((h, c) => h - alarms[c])
}

/** The same links between cells with the same strengths, at random places. */
export function shuffleLoops(net: Net, random: () => number): void {
  const strengths = net.weights.slice(0, CELLS).flat().filter((w) => w > 0)
  for (let j = 0; j < CELLS; j++) net.weights[j].fill(0)
  for (const w of strengths) {
    for (;;) {
      const j = Math.floor(random() * CELLS)
      const i = Math.floor(random() * CELLS)
      if (i === j || net.weights[j][i]) continue
      net.weights[j][i] = w
      break
    }
  }
}

export interface RecallResult {
  seed: number
  arm: RecallArm
  /** Hits minus false alarms, averaged over the corridors. */
  score: number
  corridors: number[]
  /** Share of rounds that reached the food during each tenth of life. */
  life: number[]
  /** How long the cue lasted at the end of life, in moments. */
  cue: number
  /** Strength of the links between cells that prefer the same sense, and between cells that do not. */
  same: number
  other: number
  lesions: Partial<Record<RecallLesion, number>>
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(1, values.length)

export function* recallLife(seed: number, arm: RecallArm, pace: number[] = []): Generator<number, { result: RecallResult; pace: number[]; net: Net }> {
  const { net, body } = createBlank(seed, 'neither')
  const noise = seededRandom(deriveSeed(seed, 41))
  const foods = seededRandom(deriveSeed(seed, 42))
  const signs = seededRandom(deriveSeed(seed, 46))
  const lit = arm === 'lit'
  const drive = arm !== 'noDrive'
  const fits = ({ weights }: Net, target: number, cell: number) => (arm !== 'noLoops' || target >= CELLS)
    && weights[target].filter((w) => w > 0).length < GROWTH.into && weights.filter((row) => row[cell] > 0).length < GROWTH.outOf
  let food = Math.floor(foods() * 4)
  let place: Place = { corridor: 0, steps: 0 }
  let age = 0
  let hunger = 0.5
  /** Darkness comes earlier in the round while the network does well, and later when it struggles. */
  let cue = LIMIT
  let lately = 0.5
  let state = silence()
  const used: number[] = []
  const rounds: [number, number][] = Array.from({ length: 10 }, () => [0, 0])
  for (let moment = 0; moment < LIFE; moment++) {
    if (moment % 50 === 49) yield moment / LIFE
    if (arm === 'noGlow') state = silence()
    const before = sight(food, place)
    const direction = act(fire(net, lit || age < cue ? before : [0, 0, 0, 0], noise, state), body)
    place = walk(place, direction)
    age++
    const ate = place.corridor === food && place.steps === ARM
    let signal = drive && ate ? RULES.reward * hunger : 0
    if (direction !== null && !ate) {
      const change = far(before) - far(sight(food, place))
      const sign = arm === 'randomSignal' ? (signs() < 0.5 ? -1 : 1) : 1
      signal += sign * (Math.abs(change) < 1e-9 ? 0 : Math.sign(change)) * MATCHED - RULES.effort
    }
    hunger = ate ? 0 : Math.min(1, hunger + RULES.hungerRate)
    const grow = drive ? RULES.sprout * 2 * hunger : (pace[moment] ?? RULES.sprout)
    used.push(grow)
    rewire(net, signal, RULES, grow, seededRandom(deriveSeed(deriveSeed(seed, 43), moment)), fits)
    if (ate || age === LIMIT) {
      const tenth = rounds[Math.floor((moment * 10) / LIFE)]
      tenth[0]++
      tenth[1] += Number(ate)
      lately = 0.9 * lately + 0.1 * Number(ate)
      if (lately > 0.7 || lately < 0.3) {
        cue = Math.min(LIMIT, Math.max(CUE, cue + (lately > 0.7 ? -1 : 1)))
        lately = 0.5
      }
      // A new round starts in the middle, in silence.
      food = Math.floor(foods() * 4)
      place = { corridor: 0, steps: 0 }
      age = 0
      state = silence()
    }
  }
  let same = 0
  let other = 0
  for (let j = 0; j < CELLS; j++) net.weights[j].forEach((w, i) => { if (i % 4 === j % 4) same += w; else other += w })
  const corridors = testRecall(seed, net, { lit, glow: arm !== 'noGlow' })
  const lesions: RecallResult['lesions'] = {}
  if (arm === 'full') for (const lesion of LESIONS) lesions[lesion] = lesion === 'none' ? mean(corridors) : mean(testRecall(seed, net, { lesion }))
  return { result: { seed, arm, score: mean(corridors), corridors, life: rounds.map(([n, ok]) => ok / Math.max(1, n)), cue, same, other, lesions }, pace: used, net }
}

export function recallSeed(seed: number, arms: readonly RecallArm[] = RECALL_ARMS): RecallResult[] {
  const full = finish(recallLife(seed, 'full'))
  return arms.map((arm) => (arm === 'full' ? full.result : finish(recallLife(seed, arm, full.pace)).result))
}

/** Wired by hand: every cell feeds the output for its sense, and cells that prefer the same sense keep each other going. */
export function wiredRecall(seed: number, loops = true): Net {
  const { net, body } = createBlank(seed, 'neither')
  body.forEach((d, c) => { if (d !== null) for (let i = d; i < CELLS; i += 4) net.weights[CELLS + c][i] = 1.2 })
  if (loops) for (let j = 0; j < CELLS; j++) for (let i = j % 4; i < CELLS; i += 4) if (i !== j) net.weights[j][i] = 0.5
  return net
}
