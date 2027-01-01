// Gemini test #10. Two bounded compute-budget shootouts. No subjective claims.
import { BLOCK, BLOCKS, CHANNELS, CHANGE_COST, SENSING_COST, PAIRS, EarActions, acquire, makeEarWorld, type WorldKind } from './ear'
import { CHANGE, LIFE, RATE, WORLD, OBEDIENT, features, makeScene, moveSpotlight, steer } from './spotlight'
import { deriveSeed, gaussian, seededRandom } from './random'

export const SHOOTOUT_EAR_ARMS = ['resource', 'resource-best', 'channel-ucb', 'pair-ucb'] as const
export type EarArm = (typeof SHOOTOUT_EAR_ARMS)[number]
export const CANDIDATE_BUDGETS = [8, 33, 66] as const
export const SHOOTOUT_WORLDS: WorldKind[] = ['switch', 'stationary', 'uninformative']
export const SHOOTOUT_DELAYS = [0, 4, 8] as const
export const UPDATE_BUDGETS = [20, 65] as const
export const ATTENTION_ARMS = ['schema-nlms', 'rls'] as const
export type AttentionArm = (typeof ATTENTION_ARMS)[number]
export const FIRST_SHOOTOUT_SEED = 28001
export const SHOOTOUT_SEEDS = 48

/** Identical sorted uniformly sampled candidate IDs, no hidden world input. */
export function candidateSet(seed: number, block: number, cap: number): number[] {
  if (!Number.isInteger(cap) || cap < 1 || cap > PAIRS.length) throw new Error('Invalid candidate limit')
  if (cap === PAIRS.length) return PAIRS.map((_, i) => i)
  const rand = seededRandom(deriveSeed(seed, 2810, block))
  const ids = PAIRS.map((_, i) => i)
  for (let i = 0; i < cap; i++) {
    const j = i + Math.floor(rand() * (ids.length - i))
    ;[ids[i], ids[j]] = [ids[j], ids[i]]
  }
  return ids.slice(0, cap).sort((a, b) => a - b)
}

export interface EarShootoutRow {
  seed: number; world: WorldKind; arm: EarArm; cap: number
  trials: number; measuredBits: number; actionUpdates: number
  scoreCalls: number; expCalls: number; sqrtCalls: number; selectionWrites: number
  controllerScalars: number; candidateBufferCap: number
  postHits: number; postTrials: number; postChanges: number; postNet: number; postAccuracy: number
  postInformativeBlocks: number; boundary: number
}

export function earShootout(seed: number, worldKind: WorldKind, arm: EarArm, cap: number): EarShootoutRow {
  const world = makeEarWorld(seed, worldKind)
  const choice = seededRandom(deriveSeed(seed, 2103))
  const act = seededRandom(deriveSeed(seed, 2104))
  const actions = new EarActions()
  const isResource = arm === 'resource' || arm === 'resource-best'
  const n = arm === 'pair-ucb' ? PAIRS.length : CHANNELS
  const credit = new Float64Array(n).fill(isResource ? 0 : 0.5)
  const count = new Float64Array(isResource ? 0 : n)
  let pair = Math.floor(choice() * PAIRS.length)
  let scoreCalls = 0, expCalls = 0, sqrtCalls = 0, selectionWrites = 0
  let postHits = 0, postChanges = 0, postInformativeBlocks = 0
  for (let block = 0; block < BLOCKS; block++) {
    const old = pair
    const explore = choice(), draw = choice()
    if (block > 0) {
      // Exploration arm shares a uniform choice over all pairs. Exploitation spends
      // the identical candidate count on the same candidate set, regardless of arm.
      if (explore < 0.1) pair = Math.floor(draw * PAIRS.length)
      else {
        const candidates = candidateSet(seed, block, cap)
        const values = candidates.map(i => {
          scoreCalls++
          const [a, b] = PAIRS[i]
          if (isResource) {
            const score = credit[a] + credit[b]
            if (arm === 'resource') { expCalls++; return Math.exp(score) }
            return score
          }
          if (arm === 'pair-ucb') {
            sqrtCalls++
            return credit[i] + 0.25 / Math.sqrt(count[i] + 0.01)
          }
          sqrtCalls += 2
          return (credit[a] + credit[b]) / 2
            + 0.125 * (1 / Math.sqrt(count[a] + 0.01) + 1 / Math.sqrt(count[b] + 0.01))
        })
        if (arm === 'resource') {
          let threshold = draw * values.reduce((sum, v) => sum + v, 0)
          pair = candidates[candidates.length - 1]
          for (let i = 0; i < values.length; i++) {
            threshold -= values[i]
            if (threshold < 0) { pair = candidates[i]; break }
          }
        } else {
          let best = -Infinity
          let ties: number[] = []
          for (let i = 0; i < values.length; i++) {
            if (values[i] > best + 1e-12) { best = values[i]; ties = [candidates[i]] }
            else if (Math.abs(values[i] - best) <= 1e-12) ties.push(candidates[i])
          }
          pair = ties[Math.floor(draw * ties.length)]
        }
      }
    }
    let hits = 0
    for (let step = 0; step < BLOCK; step++) {
      const t = block * BLOCK + step
      const observed = acquire(world.raw[t], pair)
      const answer = actions.decide(pair, observed, act(), act())
      const correct = answer === world.target[t]
      hits += Number(correct)
      actions.learn(pair, observed, answer, correct)
    }
    const accuracy = hits / BLOCK
    if (isResource) {
      for (let i = 0; i < n; i++) { credit[i] *= 0.98; selectionWrites++ }
      for (const c of PAIRS[pair]) { credit[c] = Math.max(-4, Math.min(4, credit[c] + 2 * (accuracy - 0.5))); selectionWrites++ }
    } else {
      for (let i = 0; i < n; i++) { count[i] *= 0.99; selectionWrites++ }
      for (const c of arm === 'pair-ucb' ? [pair] : PAIRS[pair]) {
        credit[c] += 0.3 * (accuracy - credit[c]); count[c]++; selectionWrites += 2
      }
    }
    if (block >= world.boundary) {
      postHits += hits; postChanges += Number(pair !== old)
      if (worldKind !== 'uninformative') {
        postInformativeBlocks += Number(pair === (worldKind === 'switch' ? world.after : world.before))
      }
    }
  }
  const postTrials = (BLOCKS - world.boundary) * BLOCK
  return {
    seed, world: worldKind, arm, cap, trials: BLOCK * BLOCKS, measuredBits: 2 * BLOCK * BLOCKS, actionUpdates: BLOCK * BLOCKS,
    scoreCalls, expCalls, sqrtCalls, selectionWrites,
    // Learned/updated scalar storage, not transient work arrays or JavaScript object overhead.
    controllerScalars: actions.estimates.length + credit.length + count.length, candidateBufferCap: cap,
    postHits, postTrials, postChanges, postNet: (postHits - 2 * postTrials * SENSING_COST - postChanges * CHANGE_COST) / postTrials,
    postAccuracy: postHits / postTrials, postInformativeBlocks, boundary: world.boundary,
  }
}

const dot = (a: readonly number[], b: readonly number[]) => a.reduce((s, v, i) => s + v * b[i], 0)
const D = 5
// Count only multiplication in learning update; separately report divisions.
// Schema: two five-term dots, five rate*error*x products = 20 multiplications,
// and five divisions. RLS: P*x (25), x'P*x (5), w*x (5), gain*error (5),
// rank-one covariance update (25). Gain divisions (5), covariance divisions (50).
export const UPDATE_MULTIPLIES: Record<AttentionArm, number> = { 'schema-nlms': 20, rls: 65 }
export const UPDATE_DIVISIONS: Record<AttentionArm, number> = { 'schema-nlms': 5, rls: 55 }
export const RLS_FORGETTING = 0.975

export interface AttentionShootoutRow {
  seed: number; arm: AttentionArm; delay: number; budget: number
  moments: number; reportsAvailable: number; reportsUsed: number
  learningMultiplies: number; learningDivisions: number; rolloutDots: number
  controllerScalars: number; historyWindow: number; whole: number; before: number; after: number; end: number; gap: number
}

export function attentionShootout(seed: number, arm: AttentionArm, delay: number, budget: number): AttentionShootoutRow {
  if (!Number.isInteger(delay) || delay < 0 || !Number.isInteger(budget) || budget < 1 || budget > 65) throw new Error('Invalid budget/delay')
  const scene = makeScene(seed, LIFE + 1)
  const own = seededRandom(deriveSeed(seed, 2))
  const model = [...OBEDIENT]
  const covariance: number[][] = arm === 'rls' ? Array.from({ length: D }, (_, i) =>
    Array.from({ length: D }, (_, j) => i === j ? 10 : 0)) : []
  const width = delay + 2
  const reports = new Array<number>(width).fill(0)
  const commands = new Array<number>(width).fill(0)
  let place = 0, gap = 0, tokens = 0, reportsAvailable = 0, reportsUsed = 0, rolloutDots = 0
  let whole = 0, before = 0, after = 0, end = 0
  const cost = UPDATE_MULTIPLIES[arm]
  for (let t = 0; t < LIFE; t++) {
    const now = scene[t]
    const known = Math.max(0, t - delay)
    const report = reports[known % width]
    // Budget accrues only while a delayed training example is available, so
    // nothing may spend future compute. Cap the credit bank to one update.
    if (known > 0 && t > delay) {
      reportsAvailable++
      // Cap to cost + budget - 1: the excess from an update isn't discarded.
      tokens = Math.min(cost + budget - 1, tokens + budget)
      if (tokens >= cost) {
        tokens -= cost; reportsUsed++
        const s = known - 1
        const x = features(reports[s % width], commands[s % width], scene[s])
        const err = report - dot(model, x)
        if (arm === 'schema-nlms') {
          const size = 1 + dot(x, x)
          for (let i = 0; i < D; i++) model[i] += (RATE.schema * err * x[i]) / size
        } else {
          const px = covariance.map(row => dot(row, x))
          const den = RLS_FORGETTING + dot(x, px)
          const gain = px.map(v => v / den)
          for (let i = 0; i < D; i++) model[i] += gain[i] * err
          // Symmetric outer product avoids loss of symmetry through different
          // rounding orders. No hidden resets or ground truth in the update.
          for (let i = 0; i < D; i++) for (let j = 0; j < D; j++)
            covariance[i][j] = (covariance[i][j] - (px[i] * px[j]) / den) / RLS_FORGETTING
        }
      }
    }
    let believed = report
    for (let s = known; s < t; s++) {
      believed = dot(model, features(believed, commands[s % width], scene[s])); rolloutDots++
    }
    const command = steer(model, believed, now)
    commands[t % width] = command
    gap += Math.abs(believed - place)
    place = moveSpotlight(place, command, now, t, gaussian(own))
    reports[(t + 1) % width] = place + WORLD.blur * gaussian(own)
    const read = Math.exp(-((place - now.target) ** 2) / (2 * WORLD.width ** 2))
    whole += read
    if (t >= CHANGE - 1000 && t < CHANGE) before += read
    if (t >= CHANGE && t < CHANGE + 250) after += read
    if (t >= LIFE - 1000) end += read
  }
  return {
    seed, arm, delay, budget, moments: LIFE, reportsAvailable, reportsUsed,
    learningMultiplies: reportsUsed * cost, learningDivisions: reportsUsed * UPDATE_DIVISIONS[arm], rolloutDots,
    controllerScalars: D + (arm === 'rls' ? D * D : 0), historyWindow: width,
    whole: whole / LIFE, before: before / 1000, after: after / 250, end: end / 1000, gap: gap / LIFE,
  }
}

export function runShootoutSeed(seed: number): { ear: EarShootoutRow[]; attention: AttentionShootoutRow[] } {
  return {
    ear: SHOOTOUT_WORLDS.flatMap(world => CANDIDATE_BUDGETS.flatMap(cap => SHOOTOUT_EAR_ARMS.map(arm => earShootout(seed, world, arm, cap)))),
    attention: SHOOTOUT_DELAYS.flatMap(delay => UPDATE_BUDGETS.flatMap(budget => ATTENTION_ARMS.map(arm => attentionShootout(seed, arm, delay, budget)))),
  }
}
