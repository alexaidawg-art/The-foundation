/** HC-21 Ear: a bounded, binary sensory acquisition experiment. No subjective claims. */
import { deriveSeed, seededRandom } from './random.ts'

export const CHANNELS = 12
export const BLOCK = 64
export const BLOCKS = 420
export const SENSING_COST = 0.01 // per acquired channel per trial
export const CHANGE_COST = 2 // per changed pair, not per trial
export const NOISE = 0.05
export const PAIRS: ReadonlyArray<readonly [number, number]> = Array.from({ length: CHANNELS }, (_, a) =>
  Array.from({ length: CHANNELS - a - 1 }, (_, i) => [a, a + i + 1] as const)).flat()
export type WorldKind = 'switch' | 'stationary' | 'uninformative'
export type Selector = 'resource' | 'fixed' | 'blind' | 'blind-yoked' | 'pair-ucb' | 'channel-ucb' | 'shuffled' | 'frozen' | 'oracle'
export const SELECTORS: Selector[] = ['resource', 'fixed', 'blind', 'blind-yoked', 'pair-ucb', 'channel-ucb', 'shuffled', 'frozen', 'oracle']
export const WORLDS: WorldKind[] = ['switch', 'stationary', 'uninformative']

export interface EarWorld {
  readonly kind: WorldKind
  readonly seed: number
  readonly boundary: number
  readonly before: number
  readonly after: number
  readonly raw: Uint16Array
  readonly target: Uint8Array
}
export interface EarBlock {
  block: number
  pair: number
  hits: number
  changed: boolean
  informative: boolean
  net: number
}
export interface EarSummary {
  seed: number
  world: WorldKind
  selector: Selector
  boundary: number
  before: number
  after: number
  preAccuracy: number
  postAccuracy: number
  postNet: number
  postOccupancy: number
  postChanges: number
  recoveryBlocks: number | null
}
export interface EarRun {
  summary: EarSummary
  blocks: EarBlock[]
}

/** World generation is independent of every acquisition and action policy. */
export function makeEarWorld(seed: number, kind: WorldKind): EarWorld {
  const layout = seededRandom(deriveSeed(seed, 2101))
  const data = seededRandom(deriveSeed(seed, 2102))
  const before = Math.floor(layout() * PAIRS.length)
  const disjoint = PAIRS.map((p, i) => ({ p, i }))
    .filter(({ p }) => !p.some(ch => PAIRS[before].includes(ch)))
  const after = disjoint[Math.floor(layout() * disjoint.length)].i
  const boundary = 180 + Math.floor(layout() * 41)
  const raw = new Uint16Array(BLOCK * BLOCKS)
  const target = new Uint8Array(raw.length)
  for (let trial = 0; trial < raw.length; trial++) {
    const answer = data() < 0.5 ? 0 : 1
    const noise = data() < NOISE ? 1 : 0
    let mask = Math.floor(data() * (1 << CHANNELS))
    if (kind !== 'uninformative') {
      const [a, b] = PAIRS[kind === 'switch' && trial >= boundary * BLOCK ? after : before]
      const bit = ((mask >>> a) & 1) ^ answer ^ noise
      mask = (mask & ~(1 << b)) | (bit << b)
    }
    raw[trial] = mask
    target[trial] = answer
  }
  return { kind, seed, boundary, before, after, raw, target }
}

export function acquire(mask: number, pair: number): number {
  const [a, b] = PAIRS[pair]
  return ((mask >>> a) & 1) * 2 + ((mask >>> b) & 1)
}

/** Policy table indexed by pair then observed two-bit pattern. Binary outcome
 * identifies the correct answer without ever reading the target directly. */
export class EarActions {
  readonly estimates = new Float64Array(PAIRS.length * 4).fill(0.5)
  decide(pair: number, observation: number, random: number, coin: number): number {
    const p = this.estimates[pair * 4 + observation]
    return random < 0.05 || p === 0.5 ? (coin < 0.5 ? 0 : 1) : p > 0.5 ? 1 : 0
  }
  learn(pair: number, observation: number, action: number, correct: boolean): void {
    const index = pair * 4 + observation
    const inferred = correct ? action : 1 - action
    this.estimates[index] += 0.1 * (inferred - this.estimates[index])
  }
}

function chooseWeighted(weights: Float64Array, draw: number): number {
  let total = 0
  for (const weight of weights) total += weight
  let threshold = draw * total
  for (let i = 0; i < weights.length; i++) {
    threshold -= weights[i]
    if (threshold < 0) return i
  }
  return weights.length - 1
}

class EarAcquisition {
  readonly channelLog = new Float64Array(CHANNELS)
  readonly pairMean = new Float64Array(PAIRS.length).fill(0.5)
  readonly pairCount = new Float64Array(PAIRS.length)
  readonly channelMean = new Float64Array(CHANNELS).fill(0.5)
  readonly channelCount = new Float64Array(CHANNELS)
  readonly weights = new Float64Array(PAIRS.length)
  // Separate policy object cannot see world's channels, target, time, or labels.
  observe(pair: number, accuracy: number): void {
    const [a, b] = PAIRS[pair]
    for (let i = 0; i < CHANNELS; i++) {
      this.channelLog[i] *= 0.98
      this.channelCount[i] *= 0.99
    }
    for (let i = 0; i < PAIRS.length; i++) this.pairCount[i] *= 0.99
    // Shared limited resource: softmax of log resources is normalized at selection.
    for (const ch of [a, b]) {
      this.channelLog[ch] = Math.max(-4, Math.min(4, this.channelLog[ch] + 2 * (accuracy - 0.5)))
      this.channelMean[ch] += 0.3 * (accuracy - this.channelMean[ch])
      this.channelCount[ch] += 1
    }
    this.pairMean[pair] += 0.3 * (accuracy - this.pairMean[pair])
    this.pairCount[pair] += 1
  }
  select(selector: Selector, explore: number, draw: number): number {
    if (selector === 'blind' || explore < 0.1) return Math.floor(draw * PAIRS.length)
    if (selector === 'resource' || selector === 'shuffled' || selector === 'frozen') {
      for (let i = 0; i < PAIRS.length; i++) {
        const [a, b] = PAIRS[i]
        this.weights[i] = Math.exp(this.channelLog[a] + this.channelLog[b])
      }
      return chooseWeighted(this.weights, draw)
    }
    let best = -Infinity
    let ties: number[] = []
    for (let i = 0; i < PAIRS.length; i++) {
      const [a, b] = PAIRS[i]
      const value = selector === 'pair-ucb'
        ? this.pairMean[i] + 0.25 / Math.sqrt(this.pairCount[i] + 0.01)
        : (this.channelMean[a] + this.channelMean[b]) / 2
          + 0.125 * (1 / Math.sqrt(this.channelCount[a] + 0.01) + 1 / Math.sqrt(this.channelCount[b] + 0.01))
      if (value > best + 1e-12) { best = value; ties = [i] }
      else if (Math.abs(value - best) <= 1e-12) ties.push(i)
    }
    return ties[Math.floor(draw * ties.length)]
  }
}

function truePair(world: EarWorld, block: number): number | null {
  if (world.kind === 'uninformative') return null
  return world.kind === 'switch' && block >= world.boundary ? world.after : world.before
}

export function shuffleBlockCredit(scores: readonly number[], seed: number, boundary = scores.length): number[] {
  // Exogenous yoked source: preserve the distribution and local time trend of
  // the active resource twin, but decouple selection credit from the sham's actions.
  const result = scores.slice()
  const random = seededRandom(deriveSeed(seed, 2105))
  for (const [start, end] of [[0, boundary], [boundary, result.length]]) {
    for (let i = start; i < end; i += 8) {
      for (let j = Math.min(i + 7, end - 1); j > i; j--) {
        const k = i + Math.floor(random() * (j - i + 1))
        ;[result[j], result[k]] = [result[k], result[j]]
      }
    }
  }
  return result
}

export function runEar(world: EarWorld, selector: Selector, donorCredit?: readonly number[], donorChanges?: readonly boolean[]): EarRun {
  if (selector === 'shuffled' &&
      (donorCredit?.length !== BLOCKS || donorCredit.some(x => !Number.isFinite(x) || x < 0 || x > 1))) {
    throw new Error('Shuffled control needs a bounded, block-matched donor trace')
  }
  if (selector === 'blind-yoked' && donorChanges?.length !== BLOCKS) {
    throw new Error('Yoked blind control needs a block-matched donor change trace')
  }
  const choice = seededRandom(deriveSeed(world.seed, 2103))
  const act = seededRandom(deriveSeed(world.seed, 2104))
  const initial = Math.floor(choice() * PAIRS.length)
  const acquisition = new EarAcquisition()
  const actions = new EarActions()
  const blocks: EarBlock[] = []
  let pair = initial
  for (let block = 0; block < BLOCKS; block++) {
    const oldPair = pair
    const explore = choice()
    const draw = choice()
    // The harness, not the learner, applies the lesion at a hidden boundary.
    if (selector === 'oracle') pair = truePair(world, block) ?? initial
    else if (selector === 'blind-yoked') {
      if (block > 0 && donorChanges![block]) pair = (pair + 1 + Math.floor(draw * (PAIRS.length - 1))) % PAIRS.length
    }
    else if (block > 0 && selector !== 'fixed' && !(selector === 'frozen' && block >= world.boundary)) {
      pair = acquisition.select(selector, explore, draw)
    }
    const changed = block > 0 && pair !== oldPair
    let hits = 0
    for (let step = 0; step < BLOCK; step++) {
      const trial = block * BLOCK + step
      const observation = acquire(world.raw[trial], pair)
      const action = actions.decide(pair, observation, act(), act())
      const correct = action === world.target[trial]
      hits += Number(correct)
      actions.learn(pair, observation, action, correct)
    }
    acquisition.observe(pair, selector === 'shuffled' ? donorCredit![block] : hits / BLOCK)
    blocks.push({ block, pair, hits, changed, informative: pair === truePair(world, block),
      net: hits - 2 * BLOCK * SENSING_COST - Number(changed) * CHANGE_COST })
  }
  const pre = blocks.slice(0, world.boundary)
  const post = blocks.slice(world.boundary)
  const mean = (rows: EarBlock[], f: (row: EarBlock) => number) => rows.reduce((s, row) => s + f(row), 0) / rows.length
  const recovered = post.findIndex((_, i) => i + 4 < post.length &&
    post.slice(i, i + 5).reduce((n, row) => n + row.hits, 0) >= 0.75 * 5 * BLOCK)
  return { blocks, summary: {
    seed: world.seed, world: world.kind, selector, boundary: world.boundary, before: world.before, after: world.after,
    preAccuracy: mean(pre, r => r.hits) / BLOCK, postAccuracy: mean(post, r => r.hits) / BLOCK,
    postNet: mean(post, r => r.net) / BLOCK, postOccupancy: mean(post, r => Number(r.informative)),
    postChanges: post.filter(r => r.changed).length, recoveryBlocks: recovered < 0 ? null : recovered + 5,
  } }
}

export function runEarFamily(seed: number, kind: WorldKind): EarRun[] {
  const world = makeEarWorld(seed, kind)
  const active = runEar(world, 'resource')
  const donor = shuffleBlockCredit(active.blocks.map(r => r.hits / BLOCK), seed, world.boundary)
  return SELECTORS.map(selector => selector === 'resource' ? active : runEar(world, selector, donor, active.blocks.map(r => r.changed)))
}

export function pairedDifference(values: readonly number[]): { mean: number; low: number; high: number } {
  if (values.length < 2) throw new Error('At least two paired values required')
  const mean = values.reduce((a, b) => a + b, 0) / values.length
  const se = Math.sqrt(values.reduce((s, x) => s + (x - mean) ** 2, 0) / (values.length - 1) / values.length)
  return { mean, low: mean - 1.96 * se, high: mean + 1.96 * se }
}
