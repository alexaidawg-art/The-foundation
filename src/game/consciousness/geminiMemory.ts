/** Gemini challenge #1 and #2: explicit headless mechanisms, no subjective-memory claims. */
import { deriveSeed, seededRandom } from './random.ts'

export const REVISION_SEEDS = Array.from({length: 100}, (_, i) => 280101 + i)
export const BUDGET_SEEDS = Array.from({length: 100}, (_, i) => 280201 + i)
export const PRACTICE_SEEDS = [280001, 280002, 280003] as const
export const WORLDS = ['swap', 'falseCue', 'sham'] as const
export const REVISION_RULES = ['fixedDecay', 'surpriseOverwrite', 'recency', 'bayes'] as const
export type RevisionWorld = typeof WORLDS[number]
export type RevisionRule = typeof REVISION_RULES[number]
type Sign = -1 | 1
type Cue = Sign | 0
export const STEPS = 100
export const WINDOW = 12
export const RELIABILITY = 0.85

export interface RevisionEvidence {
  seed: number
  world: RevisionWorld
  boundary: number
  initial: Sign
  cues: Cue[]
  truth: Sign[]
  ties: Sign[]
}

/** Exogenous schedule is paired across policies and worlds, including boundary cue and tie draws. */
export function revisionEvidence(seed: number, world: RevisionWorld): RevisionEvidence {
  const start = seededRandom(deriveSeed(seed, 1))
  const initial: Sign = start() < 0.5 ? -1 : 1
  const boundary = 40 + Math.floor(start() * 21)
  const present = seededRandom(deriveSeed(seed, 2))
  const correct = seededRandom(deriveSeed(seed, 3))
  const tie = seededRandom(deriveSeed(seed, 4))
  const truth: Sign[] = [], cues: Cue[] = [], ties: Sign[] = []
  for (let t = 0; t < STEPS; t++) {
    const value = world === 'swap' && t >= boundary ? -initial as Sign : initial
    const visible = present() < 0.55
    const accurate = correct() < RELIABILITY
    truth.push(value)
    cues.push(t === boundary ? (world === 'sham' ? initial : -initial as Sign) :
      visible ? (accurate ? value : -value as Sign) : 0)
    ties.push(tie() < 0.5 ? -1 : 1)
  }
  return { seed, world, boundary, initial, truth, cues, ties }
}

/** Learners get a cue (possibly absent) only; neither boundary, world label nor truth. */
export function revisionUpdate(rule: RevisionRule, old: number, cue: Cue): number {
  if (rule === 'bayes') {
    const prior = 0.02 + 0.96 * old // change-hazard 0.02, constant at every step
    if (cue === 0) return prior
    const p = cue === 1 ? RELIABILITY : 1 - RELIABILITY
    return prior * p / (prior * p + (1 - prior) * (1 - p))
  }
  const decayed = old * (rule === 'recency' ? 0.65 : 0.95)
  if (rule === 'surpriseOverwrite' && cue !== 0 && decayed * cue < -1) return cue
  return decayed + cue
}
export function revisionPrediction(rule: RevisionRule, belief: number, tie: Sign): Sign {
  const x = rule === 'bayes' ? belief - 0.5 : belief
  return x > 0 ? 1 : x < 0 ? -1 : tie
}

export interface RevisionRecord {
  seed: number; world: RevisionWorld; rule: RevisionRule; boundary: number; initial: Sign
  preErrors: number; postErrors: number; boundaryWrong: boolean; staleChoiceBefore: boolean
  firstThreeCorrect: number | null; choices: string; cues: string
}

export function runRevision(seed: number, world: RevisionWorld, rule: RevisionRule): RevisionRecord {
  const evidence = revisionEvidence(seed, world)
  let belief = rule === 'bayes' ? 0.5 : 0
  const decisions: Sign[] = []
  for (let t = 0; t < STEPS; t++) {
    belief = revisionUpdate(rule, belief, evidence.cues[t])
    decisions.push(revisionPrediction(rule, belief, evidence.ties[t]))
  }
  const { boundary, initial, truth, cues } = evidence
  const err = (a: number, b: number) => decisions.slice(a, b).filter((x, i) => x !== truth[a + i]).length
  let firstThreeCorrect: number | null = null
  for (let t = boundary; t <= STEPS - 3; t++) {
    if (err(t, t + 3) === 0) { firstThreeCorrect = t - boundary; break }
  }
  return {
    seed, world, rule, boundary, initial, preErrors: err(boundary - WINDOW, boundary),
    postErrors: err(boundary, boundary + WINDOW),
    boundaryWrong: decisions[boundary] !== truth[boundary],
    staleChoiceBefore: decisions[boundary - 1] === initial,
    firstThreeCorrect,
    choices: decisions.map(x => x === 1 ? '+' : '-').join(''),
    cues: cues.map(x => x === 1 ? '+' : x === -1 ? '-' : '.').join(''),
  }
}

export const CAPACITIES = [8, 24, 64] as const
export const DELAYS = [4, 16, 64, 128] as const
export const RETENTION_RULES = ['fifo', 'lru', 'surprise', 'reservoir', 'lfu'] as const
export type RetentionRule = typeof RETENTION_RULES[number]
export type Capacity = typeof CAPACITIES[number]
export const MEMORY_STEPS = 512
export const MEMORY_CONTEXTS = 4
interface Stimulus { context: number; signal: 0 | 1; payload: number }
interface Event extends Stimulus { id: number; rare: boolean; query: number | null; incidental: number | null }

export function memoryEvidence(seed: number): Event[] {
  const context = seededRandom(deriveSeed(seed, 31))
  const kind = seededRandom(deriveSeed(seed, 32))
  const payload = seededRandom(deriveSeed(seed, 33))
  const queries = seededRandom(deriveSeed(seed, 34))
  const access = seededRandom(deriveSeed(seed, 35))
  const flip = seededRandom(deriveSeed(seed, 36))
  const preferred = Array.from({length: MEMORY_CONTEXTS}, () => flip() < 0.5 ? 0 : 1)
  return Array.from({length: MEMORY_STEPS}, (_, id) => {
    const c = Math.floor(context() * MEMORY_CONTEXTS)
    const rare = kind() < 0.12
    const signal = (rare ? 1 - preferred[c] : preferred[c]) as 0 | 1
    const delay = DELAYS[Math.floor(queries() * DELAYS.length)]
    // Re-access older information, with intentionally repeated access to multiples of 7.
    // Importance is independent of signal rarity and payload.
    const hot = access() < 0.7
    const draw = access()
    const oldest = Math.max(0, id - 128)
    const candidates = Array.from({length: id - oldest}, (_, j) => oldest + j)
    const hotCandidates = candidates.filter(i => i % 7 === 0)
    const pool = hot && hotCandidates.length ? hotCandidates : candidates
    const incidental = pool.length ? pool[Math.floor(draw * pool.length)] : null
    return { id, context: c, signal, payload: Math.floor(payload() * 65536),
      rare, query: id >= 128 ? id - delay : null, incidental }
  })
}

interface Slot { id: number; payload: number; priority: number; touched: number; reads: number }
interface Counter { hits: number; trials: number }
interface DelayCounter { delay: number; routine: Counter; rare: Counter }
export interface BudgetRecord {
  seed: number; capacity: Capacity; rule: RetentionRule; live: Counter; liveRoutine: Counter; liveRare: Counter
  incidental: Counter; probes: DelayCounter[]; maxSlots: number; writes: number
  readVisits: number; evictionVisits: number; finalSlots: number[]
}
function count(bucket: Counter, hit: boolean) { bucket.trials++; if (hit) bucket.hits++ }
function counter(): Counter { return {hits: 0, trials: 0} }

/**
 * The bounded store never sees event rarity, future queries or the true payload on retrieval.
 * A shared visible-frequency predictor computes novelty from the signal BEFORE updating.
 */
export class PayloadStore {
  readonly slots: Slot[] = []
  private seen: number[] = Array(MEMORY_CONTEXTS).fill(2)
  private ones: number[] = Array(MEMORY_CONTEXTS).fill(1)
  private random: () => number
  private arrivals = 0
  maxSlots = 0
  writes = 0
  readVisits = 0
  evictionVisits = 0
  readonly capacity: Capacity
  readonly rule: RetentionRule
  constructor(capacity: Capacity, rule: RetentionRule, seed: number) {
    this.capacity = capacity
    this.rule = rule
    this.random = seededRandom(deriveSeed(seed, 37))
  }
  remember(id: number, stimulus: Stimulus) {
    const { context, signal, payload } = stimulus
    const p = this.ones[context] / this.seen[context]
    const priority = 1 - (signal === 1 ? p : 1 - p)
    this.ones[context] += signal
    this.seen[context]++
    this.arrivals++
    const draw = this.random() // same stream consumed per arrival for every arm
    const entry: Slot = {id, payload, priority, touched: id, reads: 0}
    if (this.slots.length < this.capacity) { this.slots.push(entry); this.writes++ }
    else if (this.rule === 'reservoir') {
      // Standard reservoir: replacement probability K / arrival count.
      const j = Math.floor(draw * this.arrivals)
      if (j < this.capacity) { this.slots[j] = entry; this.writes++ }
    } else {
      let victim = 0
      const score = (s: Slot): number => this.rule === 'fifo' ? s.id :
        this.rule === 'lru' ? s.touched : this.rule === 'lfu' ? s.reads : s.priority
      // Count candidate comparisons for all scan-based alternatives.
      for (let j = 1; j < this.slots.length; j++) {
        this.evictionVisits++
        if (score(this.slots[j]) < score(this.slots[victim]) ||
          (score(this.slots[j]) === score(this.slots[victim]) && this.slots[j].id < this.slots[victim].id)) victim = j
      }
      if (this.rule !== 'surprise' || entry.priority >= this.slots[victim].priority) {
        this.slots[victim] = entry; this.writes++
      }
    }
    this.maxSlots = Math.max(this.maxSlots, this.slots.length)
  }
  read(id: number, now: number, touch = true): number | null {
    for (const slot of this.slots) {
      if (touch) this.readVisits++
      if (slot.id !== id) continue
      if (touch) { slot.touched = now; slot.reads++ }
      return slot.payload
    }
    return null
  }
}

export function runBudget(seed: number, capacity: Capacity, rule: RetentionRule): BudgetRecord {
  const events = memoryEvidence(seed)
  const memory = new PayloadStore(capacity, rule, seed)
  const live = counter(), liveRoutine = counter(), liveRare = counter(), incidental = counter()
  const probes: DelayCounter[] = DELAYS.map(delay => ({delay, rare: counter(), routine: counter()}))
  for (const event of events) {
    const now = event.id
    if (event.incidental !== null) {
      const e = events[event.incidental]
      count(incidental, memory.read(e.id, now) === e.payload)
    }
    for (const p of probes) if (now >= 128) {
      const target = events[now - p.delay]
      count(target.rare ? p.rare : p.routine, memory.read(target.id, now, false) === target.payload)
    }
    if (event.query !== null) {
      const target = events[event.query]
      const hit = memory.read(target.id, now) === target.payload
      count(live, hit); count(target.rare ? liveRare : liveRoutine, hit)
    }
    memory.remember(now, {context: event.context, signal: event.signal, payload: event.payload})
  }
  return {seed, capacity, rule, live, liveRoutine, liveRare, incidental, probes, maxSlots: memory.maxSlots,
    writes: memory.writes, readVisits: memory.readVisits, evictionVisits: memory.evictionVisits,
    finalSlots: memory.slots.map(s => s.id).sort((a,b) => a-b)}
}

