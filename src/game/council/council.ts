// The O5 council: language models that propose, vote and predict. The simulation decides what happened.
// There is no scripted stand-in. Without a language model the council does not meet.
import type { LlmSettings } from '../types'
import { seededRandom } from '../consciousness/random'
import { chat, EMPTY_REPLY, type ChatMessage } from '../npc/localLlm'
import { describeCommand, EXPERIMENT_IDS, EXPERIMENTS, runCommand, toNumber, validateCommand, type Command } from './experiments'

export const COUNCIL_PROTOCOL = 'O5-v1'
export const QUORUM = 3
export const NO_PROPOSAL = 'No member made a valid proposal, so nothing was run.'
export const MIN_ROUNDS = 10
const HISTORY_LIMIT = 200

export interface Member {
  id: string
  role: string
  brief: string
}

export const MEMBERS: Member[] = [
  { id: 'O5-1', role: 'Skeptic', brief: 'You look for the simplest explanation and for runs that could prove an idea wrong.' },
  { id: 'O5-2', role: 'Statistician', brief: 'You reason from base rates, noise and earlier results.' },
  { id: 'O5-3', role: 'Safety officer', brief: 'You prefer small changes from what is already known, and controls.' },
  { id: 'O5-4', role: 'Theorist', brief: 'You reason from how the mechanism works, step by step.' },
  { id: 'O5-5', role: 'Explorer', brief: 'You prefer settings nobody has tried.' },
]
const NEUTRAL = 'You predict the results of experiments.'

export interface Proposal {
  command: Command
  hypothesis: string
  by: string[]
}

export interface Motion {
  command: Command
  proposals: Proposal[]
  votes: Record<string, number | null>
  drawn: boolean
  predictions: Record<string, number | null>
  /** Control: the same model, asked as many times as there are members, without roles. */
  neutral: (number | null)[]
  model: string
}

export interface CouncilRecord {
  protocol: string
  run: number
  seed: number
  command: Command
  motion: Omit<Motion, 'command'> | null
  player: number | null
  /** Average of earlier outcomes of the same experiment, or 0.5 when there are none. */
  history: number
  outcome: number
}

export type Progress = (text: string) => void

function parseJson(text: string): Record<string, unknown> | null {
  const visible = text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '')
  const start = visible.indexOf('{')
  const end = visible.lastIndexOf('}')
  if (start < 0 || end < start) return null
  try {
    const value: unknown = JSON.parse(visible.slice(start, end + 1))
    return value && typeof value === 'object' && !Array.isArray(value) ? (value as Record<string, unknown>) : null
  } catch {
    return null
  }
}

function menu(): string {
  return EXPERIMENT_IDS.map((id) => {
    const e = EXPERIMENTS[id]
    const settings = e.settings.map((s) => `${s.key} = ${s.label} (${s.min} to ${s.max})`).join('; ')
    return `- ${id}: ${e.about} Settings: ${settings}. Result: ${e.outcome}.`
  }).join('\n')
}

function results(records: CouncilRecord[], experiment?: string): string {
  const rows = records.filter((r) => !experiment || r.command.experiment === experiment).slice(-8)
  return rows.length ? rows.map((r) => `- ${describeCommand(r.command)} -> ${r.outcome.toFixed(2)}`).join('\n') : '- none yet'
}

export function proposalPrompt(records: CouncilRecord[]): string {
  const shapes = EXPERIMENT_IDS.map((id) => {
    const settings = EXPERIMENTS[id].settings.map((s) => `"${s.key}": <number>`).join(', ')
    return `{"experiment": "${id}", "settings": {${settings}}, "hypothesis": "<one sentence>"}`
  })
  return `Experiments:\n${menu()}\n\nRecorded results:\n${results(records)}\n\nPropose one new run that would teach us something. Do not repeat a recorded run. Reply with JSON only, in one of these forms:\n${shapes.join('\n')}`
}

export function votePrompt(proposals: Proposal[], records: CouncilRecord[]): string {
  const list = proposals.map((p, i) => `${i + 1}. ${describeCommand(p.command)}. Hypothesis: ${p.hypothesis || 'none given'}`)
  return `Recorded results:\n${results(records)}\n\nProposed runs:\n${list.join('\n')}\n\nWhich run would teach us the most? Reply with JSON only: {"vote": <number from 1 to ${proposals.length}>}`
}

export function predictionPrompt(command: Command, records: CouncilRecord[]): string {
  const e = EXPERIMENTS[command.experiment]
  const settings = e.settings.map((s) => `${s.key} = ${command.settings[s.key]} (${s.label}, possible ${s.min} to ${s.max})`).join('; ')
  return `Experiment: ${e.about}\nSettings for this run: ${settings}.\nResult to predict: ${e.outcome}.\n\nEarlier results:\n${results(records, command.experiment)}\n\nPredict the result as a number from 0 to 1. Reply with JSON only: {"prediction": <number>}`
}

export interface Ask {
  settings: LlmSettings
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

/** Asks for JSON, and once more with the reason if the reply is unusable. Null means the member abstained. */
async function askFor<T>(ask: Ask, brief: string, prompt: string, read: (json: Record<string, unknown>) => T | string): Promise<T | null> {
  const quiet = /qwen-?3/i.test(ask.settings.model) ? ' /no_think' : ''
  const messages: ChatMessage[] = [{ role: 'system', content: brief }, { role: 'user', content: prompt + quiet }]
  for (let attempt = 0; attempt < 2; attempt++) {
    let text = ''
    try {
      text = await chat(messages, ask.settings, { fetchImpl: ask.fetchImpl, signal: ask.signal, timeoutMs: 60000, maxTokens: 200 })
    } catch (error) {
      // An empty reply is a bad answer. Anything else means the model is unreachable, which ends the session.
      if (!(error instanceof Error) || error.message !== EMPTY_REPLY) throw error
    }
    const json = parseJson(text)
    const value = json ? read(json) : 'the reply was not a JSON object'
    if (typeof value !== 'string') return value
    messages.push({ role: 'assistant', content: text.slice(0, 600) || '(empty)' }, { role: 'user', content: `Not accepted: ${value}. Reply with corrected JSON only.${quiet}` })
  }
  return null
}

function readPrediction(json: Record<string, unknown>): { value: number } | string {
  const value = toNumber(json.prediction)
  return value !== null && value >= 0 && value <= 1 ? { value } : 'prediction must be a number from 0 to 1'
}

const sameCommand = (a: Command, b: Command) => describeCommand(a) === describeCommand(b)

/** Members propose, vote and predict. Nothing is run here, so no prediction can have seen the outcome. */
export async function deliberate(records: CouncilRecord[], seed: number, ask: Ask, progress: Progress = () => {}): Promise<Motion> {
  const brief = (m: Member) => `You are ${m.id}, the ${m.role.toLowerCase()} on a research council. ${m.brief}`
  const proposals: Proposal[] = []
  for (const m of MEMBERS) {
    progress(`${m.id} (${m.role}) is proposing a run`)
    const proposal = await askFor(ask, brief(m), proposalPrompt(records), (json) => {
      const command = validateCommand(json)
      if (typeof command === 'string') return command
      if (records.some((r) => sameCommand(r.command, command))) return 'that run is already recorded, choose other settings'
      return { command, hypothesis: typeof json.hypothesis === 'string' ? json.hypothesis.replace(/\s+/g, ' ').slice(0, 200) : '' }
    })
    if (!proposal) continue
    const same = proposals.find((p) => sameCommand(p.command, proposal.command))
    if (same) same.by.push(m.id)
    else proposals.push({ ...proposal, by: [m.id] })
  }
  if (!proposals.length) throw new Error(NO_PROPOSAL)

  const votes: Motion['votes'] = {}
  for (const m of MEMBERS) {
    if (proposals.length === 1) {
      votes[m.id] = 0
      continue
    }
    progress(`${m.id} (${m.role}) is voting`)
    const vote = await askFor(ask, brief(m), votePrompt(proposals, records), (json) => {
      const n = toNumber(json.vote)
      return n !== null && Number.isInteger(n) && n >= 1 && n <= proposals.length ? { index: n - 1 } : `vote must be a whole number from 1 to ${proposals.length}`
    })
    votes[m.id] = vote ? vote.index : null
  }
  const tally = proposals.map((_, i) => Object.values(votes).filter((v) => v === i).length)
  const leaders = proposals.filter((_, i) => tally[i] === Math.max(...tally))
  // Ties are settled by a seeded draw rather than by who spoke first.
  const chosen = leaders[Math.floor(seededRandom(seed)() * leaders.length)]

  const prompt = predictionPrompt(chosen.command, records)
  const predictions: Motion['predictions'] = {}
  const neutral: Motion['neutral'] = []
  for (const m of MEMBERS) {
    progress(`${m.id} (${m.role}) is predicting`)
    predictions[m.id] = (await askFor(ask, brief(m), prompt, readPrediction))?.value ?? null
  }
  for (let i = 0; i < MEMBERS.length; i++) {
    progress(`Control without roles, ${i + 1} of ${MEMBERS.length}`)
    neutral.push((await askFor(ask, NEUTRAL, prompt, readPrediction))?.value ?? null)
  }
  return { command: chosen.command, proposals, votes, drawn: leaders.length > 1, predictions, neutral, model: ask.settings.model }
}

export function nextRun(records: CouncilRecord[]): number {
  return (records.at(-1)?.run ?? 0) + 1
}

export function seedFor(run: number): number {
  return Math.imul(run, 2654435761) >>> 0
}

/** Runs a sealed motion, or the player's own order, and records what the simulation produced. */
export function execute(order: Motion | Command, player: number | null, records: CouncilRecord[]): CouncilRecord {
  const run = nextRun(records)
  const seed = seedFor(run)
  const checked = validateCommand('command' in order ? order.command : order)
  if (typeof checked === 'string') throw new Error(checked)
  let motion: CouncilRecord['motion'] = null
  if ('command' in order) {
    const { proposals, votes, drawn, predictions, neutral, model } = order
    motion = structuredClone({ proposals, votes, drawn, predictions, neutral, model })
  }
  const earlier = records.filter((r) => r.command.experiment === checked.experiment).map((r) => r.outcome)
  return {
    protocol: COUNCIL_PROTOCOL, run, seed, command: checked, motion, player,
    history: earlier.length ? earlier.reduce((a, b) => a + b, 0) / earlier.length : 0.5,
    outcome: runCommand(checked, seed),
  }
}

export function appendRecord(records: CouncilRecord[], record: CouncilRecord): CouncilRecord[] {
  return [...records, record].slice(-HISTORY_LIMIT)
}

/** Median of the valid answers, or null without a quorum. */
export function pooled(values: (number | null)[]): number | null {
  const valid = values.filter((v): v is number => v !== null).sort((a, b) => a - b)
  if (valid.length < QUORUM) return null
  const mid = Math.floor(valid.length / 2)
  return valid.length % 2 ? valid[mid] : (valid[mid - 1] + valid[mid]) / 2
}

export interface Scoreboard {
  /** Rounds where both the council and its control reached a quorum. */
  rounds: number
  council: number
  neutral: number
  solo: number
  random: number
  history: number
  /** Council error minus control error, with an approximate 95% interval. Negative favors the council. */
  difference: { mean: number; low: number; high: number } | null
  verdict: string
}

const average = (values: number[]) => (values.length ? values.reduce((a, b) => a + b, 0) / values.length : 0)

export function score(all: CouncilRecord[], model?: string): Scoreboard {
  const rows = all.flatMap((r) => {
    if (!r.motion || (model && r.motion.model !== model)) return []
    const council = pooled(Object.values(r.motion.predictions))
    const neutral = pooled(r.motion.neutral)
    if (council === null || neutral === null) return []
    const y = r.outcome
    return [{
      council: Math.abs(council - y),
      neutral: Math.abs(neutral - y),
      solo: average(r.motion.neutral.filter((v): v is number => v !== null).map((v) => Math.abs(v - y))),
      random: (y * y + (1 - y) ** 2) / 2, // expected error of a uniform random guess
      history: Math.abs(r.history - y),
    }]
  })
  const n = rows.length
  const column = (key: 'council' | 'neutral' | 'solo' | 'random' | 'history') => average(rows.map((r) => r[key]))
  let difference: Scoreboard['difference'] = null
  let verdict = `Too early to compare: ${n} of at least ${MIN_ROUNDS} rounds.`
  if (n >= MIN_ROUNDS) {
    const d = rows.map((r) => r.council - r.neutral)
    const m = average(d)
    const half = 1.96 * Math.sqrt(d.reduce((sum, v) => sum + (v - m) ** 2, 0) / (n - 1) / n)
    difference = { mean: m, low: m - half, high: m + half }
    verdict = difference.high < 0 ? 'The council predicted better than the same model without roles.'
      : difference.low > 0 ? 'The council predicted worse than the same model without roles.'
      : 'No clear difference between the council and the same model without roles.'
  }
  return { rounds: n, council: column('council'), neutral: column('neutral'), solo: column('solo'), random: column('random'), history: column('history'), difference, verdict }
}

export function playerScore(records: CouncilRecord[]): { rounds: number; error: number } {
  const errors = records.flatMap((r) => (r.player === null ? [] : [Math.abs(r.player - r.outcome)]))
  return { rounds: errors.length, error: average(errors) }
}

/** Reads saved records and drops any that are malformed. */
export function restoreRecords(raw: string | null): CouncilRecord[] {
  if (!raw) return []
  try {
    const list: unknown = JSON.parse(raw)
    if (!Array.isArray(list)) return []
    const valid = (v: unknown) => v === null || (typeof v === 'number' && v >= 0 && v <= 1)
    return (list as CouncilRecord[]).slice(-HISTORY_LIMIT).filter((r) => {
      if (r?.protocol !== COUNCIL_PROTOCOL || !Number.isInteger(r.run) || r.seed !== seedFor(r.run)) return false
      const command = validateCommand(r.command)
      if (typeof command === 'string' || !valid(r.player) || r.history === null || !valid(r.history)) return false
      if (r.motion && !(Array.isArray(r.motion.neutral) && r.motion.neutral.every(valid) && Array.isArray(r.motion.proposals)
        && r.motion.predictions && Object.values(r.motion.predictions).every(valid) && r.motion.votes)) return false
      return r.outcome !== null && valid(r.outcome)
    })
  } catch {
    return []
  }
}
