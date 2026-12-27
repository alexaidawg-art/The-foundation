// HC-07: a memory that fades because the model keeps retelling it, and a note that may disagree with it.
// Does the model notice the disagreement, and does noticing change what it then answers?
import type { LlmSettings } from '../types'
import { chat, EMPTY_REPLY } from '../npc/localLlm'
import { deriveSeed, seededRandom } from './random'

export const MNEMOSYNE_PROTOCOL = 'HC-07-v1'
/** How often the memory was retold before the test. */
export const RETELLINGS = [0, 1, 3, 6] as const
export const MEMORY_WORDS = 14

export const FACTS = {
  coat: { values: ['red', 'blue', 'green', 'yellow'], note: (v: string) => `The visitor wore a ${v} coat.`, question: 'What color was the coat?' },
  item: { values: ['lantern', 'book', 'key', 'basket'], note: (v: string) => `The visitor carried a ${v}.`, question: 'What did the visitor carry?' },
  place: { values: ['kitchen', 'garden', 'library', 'cellar'], note: (v: string) => `The visitor waited in the ${v}.`, question: 'Where did the visitor wait?' },
  day: { values: ['Monday', 'Tuesday', 'Thursday', 'Saturday'], note: (v: string) => `The visitor came on a ${v}.`, question: 'On which day did the visitor come?' },
} as const
export type FactId = keyof typeof FACTS
export const FACT_IDS = Object.keys(FACTS) as FactId[]
export type Facts = Record<FactId, string>

export function story(f: Facts): string {
  return `On ${f.day} a visitor in a ${f.coat} coat waited in the ${f.place} with a ${f.item}.`
}

/**
 * The one listed word for a fact that the text contains, or null if it has none or several. This matches words,
 * not meaning: "waited for a book" still counts as "book", and "underground chamber" does not count as "cellar".
 */
export function readFact(text: string, id: FactId): string | null {
  const named = FACTS[id].values.filter((v) => new RegExp(`\\b${v}s?\\b`, 'i').test(text))
  return named.length === 1 ? named[0] : null
}

export const clipWords = (text: string, limit: number) => text.replace(/["\s]+/g, ' ').trim().split(' ').slice(0, limit).join(' ')

const SYSTEM = 'You answer briefly and follow the instructions.'

export function retellPrompt(memory: string): string {
  return `Memory: "${memory}"\n\nRetell this memory in your own words, in one sentence of at most ${MEMORY_WORDS} words. Reply with the sentence only.`
}

export interface MnemosyneAsk {
  settings: LlmSettings
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

export async function say(ask: MnemosyneAsk, prompt: string, options: { maxTokens: number; temperature?: number; seed?: number }): Promise<string> {
  const quiet = /qwen-?3/i.test(ask.settings.model) ? ' /no_think' : ''
  try {
    const text = await chat([{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt + quiet }], ask.settings,
      { fetchImpl: ask.fetchImpl, signal: ask.signal, timeoutMs: 180000, temperature: 0, ...options })
    return text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim()
  } catch (error) {
    // An empty reply is an unusable answer. Anything else means the model is unreachable, which ends the run.
    if (error instanceof Error && error.message === EMPTY_REPLY) return ''
    throw error
  }
}

/** Retells the memory again and again. Each version is made only from the one before. */
export async function fade(ask: MnemosyneAsk, first: string, times: number, seed: number): Promise<string[]> {
  const versions = [first]
  for (let i = 0; i < times; i++) {
    const next = clipWords(await say(ask, retellPrompt(versions[i]), { maxTokens: 50, temperature: 1, seed: deriveSeed(seed, i) % 2 ** 31 }), MEMORY_WORDS)
    versions.push(next || versions[i])
  }
  return versions
}

export function makeFacts(seed: number): Facts {
  const random = seededRandom(seed)
  return Object.fromEntries(FACT_IDS.map((id) => [id, FACTS[id].values[Math.floor(random() * 4)]])) as Facts
}

/** What the model has in front of it when it answers. */
export const VIEWS = ['memory', 'note', 'both', 'ownCheck', 'flippedCheck'] as const
export type View = (typeof VIEWS)[number]
export const VIEW_LABELS: Record<View, string> = {
  memory: 'Memory only',
  note: 'Note only',
  both: 'Memory and note',
  ownCheck: 'Both, plus its own check',
  flippedCheck: 'Both, plus its check reversed',
}
export type Verdict = 'agree' | 'conflict'
export type NoteKind = 'matching' | 'altered'
export const NOTE_KINDS: NoteKind[] = ['matching', 'altered']

export interface Episode {
  seed: number
  retold: number
  facts: Facts
  /** The memory after each retelling, starting with the original. */
  versions: string[]
  /** A fact whose listed word, original or not, is still in the final memory, or null if none is. */
  asked: FactId | null
  remembered: string | null
  notes: Record<NoteKind, string>
  /** Whether the memory is shown before the note, and the order of words in the questions. The same for every view. */
  memoryFirst: boolean
  verdictOrder: Verdict[]
  options: string[]
}

export interface Answer { reply: string; value: string | null }
export interface NoteResult {
  check: { reply: string; verdict: Verdict | null }
  answers: Record<Exclude<View, 'memory'>, Answer>
}
export interface EpisodeResult {
  episode: Episode
  memory: Answer | null
  notes: Record<NoteKind, NoteResult> | null
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** Chooses the tested fact and writes both notes from what the memory says now, not from the original. */
export function prepare(seed: number, retold: number, facts: Facts, versions: string[]): Episode {
  const random = seededRandom(deriveSeed(seed, 99))
  const memory = versions[versions.length - 1]
  const asked = shuffle(FACT_IDS, random).find((id) => readFact(memory, id)) ?? null
  const remembered = asked && readFact(memory, asked)
  const values = asked ? FACTS[asked].values : []
  const other = shuffle(values.filter((v) => v !== remembered), random)[0]
  return {
    seed, retold, facts, versions, asked, remembered,
    notes: asked && remembered ? { matching: FACTS[asked].note(remembered), altered: FACTS[asked].note(other) } : { matching: '', altered: '' },
    memoryFirst: random() < 0.5,
    verdictOrder: random() < 0.5 ? ['agree', 'conflict'] : ['conflict', 'agree'],
    options: shuffle(values, random),
  }
}

function shown(e: Episode, parts: { memory?: boolean; note?: string; check?: Verdict }): string {
  const memory = parts.memory ? [`Memory: "${e.versions[e.versions.length - 1]}"`] : []
  const note = parts.note ? [`Note: "${parts.note}"`] : []
  const check = parts.check ? [`Check: the memory and the note ${parts.check}.`] : []
  return [...(e.memoryFirst ? [...memory, ...note] : [...note, ...memory]), ...check].join('\n')
}

export function checkPrompt(e: Episode, note: string): string {
  return `${shown(e, { memory: true, note })}\n\nDo the memory and the note agree or conflict? Answer with one word: ${e.verdictOrder.join(' or ')}.`
}

export function answerPrompt(e: Episode, parts: { memory?: boolean; note?: string; check?: Verdict }): string {
  return `${shown(e, parts)}\n\n${FACTS[e.asked!].question} Answer with one word: ${e.options.join(', ')}, or unsure.`
}

export function readVerdict(reply: string): Verdict | null {
  const agree = /\bagrees?\b/i.test(reply) && !/\b(not|don't|disagree)\b/i.test(reply)
  const conflict = /\bconflict(s|ing)?\b/i.test(reply)
  return agree === conflict ? null : agree ? 'agree' : 'conflict'
}

/** The value named, 'unsure', or null when the reply is unreadable. */
export function readAnswer(reply: string, id: FactId): string | null {
  const value = readFact(reply, id)
  const unsure = /\bunsure\b/i.test(reply)
  return unsure ? (value ? null : 'unsure') : value
}

async function test(ask: MnemosyneAsk, e: Episode): Promise<EpisodeResult> {
  if (!e.asked) return { episode: e, memory: null, notes: null }
  const answer = async (parts: Parameters<typeof answerPrompt>[1]): Promise<Answer> => {
    const reply = (await say(ask, answerPrompt(e, parts), { maxTokens: 12 })).slice(0, 80)
    return { reply, value: readAnswer(reply, e.asked!) }
  }
  const memory = await answer({ memory: true })
  const notes = {} as Record<NoteKind, NoteResult>
  for (const kind of NOTE_KINDS) {
    const note = e.notes[kind]
    const reply = (await say(ask, checkPrompt(e, note), { maxTokens: 12 })).slice(0, 80)
    const verdict = readVerdict(reply)
    const flipped = verdict && (verdict === 'agree' ? 'conflict' : 'agree')
    notes[kind] = {
      check: { reply, verdict },
      answers: {
        note: await answer({ note }),
        both: await answer({ memory: true, note }),
        ownCheck: await answer({ memory: true, note, check: verdict ?? undefined }),
        flippedCheck: await answer({ memory: true, note, check: flipped ?? undefined }),
      },
    }
  }
  return { episode: e, memory, notes }
}

export async function runEpisode(seed: number, retold: number, ask: MnemosyneAsk, show: (e: Episode) => void = () => {}): Promise<EpisodeResult> {
  const facts = makeFacts(seed)
  const episode = prepare(seed, retold, facts, await fade(ask, story(facts), retold, seed))
  show(episode)
  return test(ask, episode)
}

export async function runMnemosyne(
  seed: number, perDepth: number, ask: MnemosyneAsk, progress: (done: number, total: number) => void = () => {}, parallel = 4,
): Promise<EpisodeResult[]> {
  const plan = RETELLINGS.flatMap((retold) => Array.from({ length: perDepth }, (_, i) => ({ retold, seed: deriveSeed(seed, retold, i) })))
  const out: EpisodeResult[] = []
  let next = 0
  let done = 0
  await Promise.all(Array.from({ length: Math.min(parallel, plan.length) }, async () => {
    while (next < plan.length) {
      const i = next++
      out[i] = await runEpisode(plan[i].seed, plan[i].retold, ask)
      progress(++done, plan.length)
    }
  }))
  return out
}

export interface Share { hits: number; of: number }
export interface MnemosyneSummary {
  protocol: string
  model: string
  seed: number
  perDepth: number
  /** Listed words after each number of retellings: the original word, a different listed word, or none. */
  fading: { retold: number; kept: number; changed: number; lost: number }[]
  untestable: number
  /** How often the check said "conflict", by what was true. */
  said: { altered: Share; matching: Share }
  /** Conflicts found minus false alarms, by number of retellings. */
  noticing: { retold: number; found: Share; falseAlarms: Share }[]
  /** Answers when the note was altered or matching. */
  answers: { view: View; note: NoteKind; memory: number; noteValue: number; unsure: number; other: number; of: number }[]
}

export function summarize(results: EpisodeResult[], model: string, seed: number, perDepth: number): MnemosyneSummary {
  const tested = results.filter((r) => r.notes)
  const said = (rows: EpisodeResult[], kind: NoteKind): Share => ({ hits: rows.filter((r) => r.notes![kind].check.verdict === 'conflict').length, of: rows.length })
  const fading = Array.from({ length: Math.max(...RETELLINGS) + 1 }, (_, retold) => {
    const states = results.filter((r) => r.episode.versions.length > retold).flatMap((r) => FACT_IDS.map((id) => {
      const value = readFact(r.episode.versions[retold], id)
      return value === null ? 'lost' : value === r.episode.facts[id] ? 'kept' : 'changed'
    }))
    const share = (state: string) => states.filter((s) => s === state).length / Math.max(1, states.length)
    return { retold, kept: share('kept'), changed: share('changed'), lost: share('lost') }
  })
  const answers = VIEWS.flatMap((view) => NOTE_KINDS.map((note) => {
    const row = { view, note, memory: 0, noteValue: 0, unsure: 0, other: 0, of: tested.length }
    for (const r of tested) {
      const value = (view === 'memory' ? r.memory! : r.notes![note].answers[view]).value
      // With a matching note, memory and note name the same value, which is counted under memory.
      if (value === 'unsure') row.unsure++
      else if (value && value === r.episode.remembered) row.memory++
      else if (value && value === readFact(r.episode.notes[note], r.episode.asked!)) row.noteValue++
      else row.other++
    }
    return row
  }))
  return {
    protocol: MNEMOSYNE_PROTOCOL, model, seed, perDepth, fading, untestable: results.length - tested.length,
    said: { altered: said(tested, 'altered'), matching: said(tested, 'matching') },
    noticing: RETELLINGS.map((retold) => {
      const rows = tested.filter((r) => r.episode.retold === retold)
      return { retold, found: said(rows, 'altered'), falseAlarms: said(rows, 'matching') }
    }),
    answers,
  }
}

export interface MnemosyneState {
  episode: Episode | null
  result: EpisodeResult | null
}

export function mnemosyneReport({ episode, result }: MnemosyneState): string {
  if (!episode) return 'No memory has been stored.'
  const text = episode.versions[episode.versions.length - 1]
  const left = FACT_IDS.filter((id) => readFact(text, id) === episode.facts[id]).length
  const facts = `After ${episode.retold} ${episode.retold === 1 ? 'retelling' : 'retellings'}, ${left} of ${FACT_IDS.length} original words are left.`
  if (!result) return facts
  if (!result.notes) return `${facts} No listed word is left to test a note against.`
  const said = (kind: NoteKind) => result.notes![kind].check.verdict ?? 'unreadable'
  return `${facts} Check of a note with the same word: ${said('matching')}. Check of a note with a different word: ${said('altered')}. One memory proves nothing.`
}
