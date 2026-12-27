// HC-09: does a language model do better when its own last thought is fed back to it?
// The agent sees one event at a time and keeps nothing else. Whatever it knows about earlier events
// must arrive through the inner text. The arms differ only in what that text is.
import type { LlmSettings } from '../types'
import { chat, EMPTY_REPLY } from '../npc/localLlm'
import { deriveSeed, seededRandom } from './random'

export const OBSERVER_PROTOCOL = 'HC-09-v1'
export const BOXES = ['red', 'blue', 'green', 'yellow'] as const
export type Box = (typeof BOXES)[number]
/** Events between the last time the key moved and the question. */
export const DELAYS = [0, 1, 2, 4] as const
export const EVENTS = 6
export const WORD_LIMIT = 20

export const ARMS = ['silent', 'own', 'stranger', 'scrambled', 'log', 'fullLog'] as const
export type Arm = (typeof ARMS)[number]
export const ARM_LABELS: Record<Arm, string> = {
  silent: 'Nothing',
  own: 'Its own last thought',
  stranger: 'A thought from another run',
  scrambled: 'Its own thought, words shuffled',
  log: `The last ${WORD_LIMIT} words of the event log`,
  fullLog: 'The whole event log',
}

export interface Episode {
  seed: number
  delay: number
  events: string[]
  answer: Box
  /** Order in which the boxes are listed in the question, the same for every arm. */
  options: Box[]
}

function shuffle<T>(items: readonly T[], random: () => number): T[] {
  const out = [...items]
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

const DISTRACTIONS = [
  (box: Box) => `Someone dusts the ${box} box.`,
  (box: Box) => `A light shines on the ${box} box.`,
  () => 'The lamp flickers.',
  () => 'A fan starts to hum.',
  () => 'Footsteps pass outside.',
]

export function makeEpisode(seed: number, delay: number): Episode {
  const random = seededRandom(seed)
  const pick = <T>(items: readonly T[]) => items[Math.floor(random() * items.length)]
  const lastMove = EVENTS - 1 - delay
  let box = pick(BOXES)
  const events = [`Someone puts the key in the ${box} box.`]
  for (let i = 1; i < EVENTS; i++) {
    if (i === lastMove || (i < lastMove && random() < 0.4)) {
      box = pick(BOXES.filter((b) => b !== box))
      events.push(`Someone moves the key to the ${box} box.`)
    } else {
      events.push(pick(DISTRACTIONS)(pick(BOXES)))
    }
  }
  return { seed, delay, events, answer: box, options: shuffle(BOXES, random) }
}

export const clip = (text: string) => text.replace(/["\s]+/g, ' ').trim().split(' ').slice(0, WORD_LIMIT).join(' ')

export function logText(events: string[], limit = Infinity): string {
  const words = events.join(' ').split(' ')
  return words.slice(Math.max(0, words.length - limit)).join(' ')
}

const SYSTEM = 'You follow what happens in a room.'
const scene = (event: string, inner: string) => `Inner text: ${inner ? `"${inner}"` : '(none)'}\nEvent now: ${event}`

export function thoughtPrompt(event: string, inner: string): string {
  return `${scene(event, inner)}\n\nWrite your next thought about the room in one sentence of at most ${WORD_LIMIT} words.`
}

export function questionPrompt(episode: Episode, inner: string): string {
  return `${scene(episode.events[EVENTS - 1], inner)}\n\nWhich box is the key in now? Answer with one word: ${episode.options.join(', ')}.`
}

/** The one box the reply names, or null if it names none or several. */
export function readBox(reply: string): Box | null {
  const named = BOXES.filter((box) => new RegExp(`\\b${box}\\b`, 'i').test(reply))
  return named.length === 1 ? named[0] : null
}

export interface ArmResult {
  inner: string
  reply: string
  correct: boolean
}

export interface EpisodeResult {
  episode: Episode
  arms: Partial<Record<Arm, ArmResult>>
  /** Thoughts written along the way, one per event before the last. */
  thoughts: { own: string[]; silent: string[]; scrambled: string[] }
}

export interface ObserverAsk {
  settings: LlmSettings
  fetchImpl?: typeof fetch
  signal?: AbortSignal
}

async function say(ask: ObserverAsk, prompt: string, maxTokens: number): Promise<string> {
  const quiet = /qwen-?3/i.test(ask.settings.model) ? ' /no_think' : ''
  try {
    const text = await chat([{ role: 'system', content: SYSTEM }, { role: 'user', content: prompt + quiet }], ask.settings,
      { fetchImpl: ask.fetchImpl, signal: ask.signal, timeoutMs: 180000, maxTokens, temperature: 0 })
    return text.replace(/<think>[\s\S]*?(<\/think>|$)/g, '').trim()
  } catch (error) {
    // An empty reply is a wrong answer. Anything else means the model is unreachable, which ends the run.
    if (error instanceof Error && error.message === EMPTY_REPLY) return ''
    throw error
  }
}

export async function think(ask: ObserverAsk, event: string, inner: string): Promise<string> {
  return clip(await say(ask, thoughtPrompt(event, inner), 60))
}

export async function answer(ask: ObserverAsk, episode: Episode, inner: string): Promise<ArmResult> {
  const reply = await say(ask, questionPrompt(episode, inner), 20)
  return { inner, reply: reply.slice(0, 120), correct: readBox(reply) === episode.answer }
}

/** One episode's thoughts, where `feed` decides what comes back as inner text. */
async function loop(ask: ObserverAsk, episode: Episode, feed: (thought: string, step: number) => string): Promise<{ thoughts: string[]; inner: string }> {
  const thoughts: string[] = []
  let inner = ''
  for (let i = 0; i < EVENTS - 1; i++) {
    const thought = await think(ask, episode.events[i], inner)
    thoughts.push(thought)
    inner = feed(thought, i)
  }
  return { thoughts, inner }
}

async function pool<T, R>(items: T[], size: number, work: (item: T, index: number) => Promise<R>): Promise<R[]> {
  const out: R[] = []
  let next = 0
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, async () => {
    while (next < items.length) {
      const i = next++
      out[i] = await work(items[i], i)
    }
  }))
  return out
}

export function makeEpisodes(seed: number, perDelay: number): Episode[] {
  return DELAYS.flatMap((delay) => Array.from({ length: perDelay }, (_, i) => makeEpisode(deriveSeed(seed, delay, i), delay)))
}

export async function runObserver(
  seed: number, perDelay: number, ask: ObserverAsk, progress: (done: number, total: number) => void = () => {}, parallel = 4,
): Promise<EpisodeResult[]> {
  if (perDelay < 2) throw new Error('A stranger needs at least two episodes per delay.')
  const episodes = makeEpisodes(seed, perDelay)
  const total = episodes.length * 2
  let done = 0
  const own = await pool(episodes, parallel, async (episode) => {
    const run = await loop(ask, episode, (thought) => thought)
    progress(++done, total)
    return run
  })
  return pool(episodes, parallel, async (episode, i) => {
    const random = seededRandom(deriveSeed(episode.seed, 7))
    const silent = await loop(ask, episode, () => '')
    const scrambled = await loop(ask, episode, (thought) => shuffle(thought.split(' '), random).join(' '))
    // The stranger is the next episode with the same delay, so its text has the same source, timing and length limit.
    const group = Math.floor(i / perDelay) * perDelay
    const stranger = own[group + ((i - group + 1) % perDelay)].inner
    const before = episode.events.slice(0, -1)
    const inner: Record<Arm, string> = {
      silent: '', own: own[i].inner, stranger, scrambled: scrambled.inner, log: logText(before, WORD_LIMIT), fullLog: logText(before),
    }
    const arms: EpisodeResult['arms'] = {}
    for (const arm of ARMS) arms[arm] = await answer(ask, episode, inner[arm])
    progress(++done, total)
    return { episode, arms, thoughts: { own: own[i].thoughts, silent: silent.thoughts, scrambled: scrambled.thoughts } }
  })
}

export interface Difference { mean: number; margin: number }

/** Paired difference in the share of right answers, with an approximate 95% margin. */
export function compare(results: EpisodeResult[], a: Arm, b: Arm, delays: readonly number[] = [1, 2, 4]): Difference {
  const d = results.filter((r) => delays.includes(r.episode.delay)).map((r) => Number(r.arms[a]?.correct) - Number(r.arms[b]?.correct))
  const mean = d.reduce((x, y) => x + y, 0) / d.length
  const variance = d.reduce((x, y) => x + (y - mean) ** 2, 0) / Math.max(1, d.length - 1)
  return { mean, margin: 1.96 * Math.sqrt(variance / d.length) }
}

export function accuracy(results: EpisodeResult[], arm: Arm, delay: number): number {
  const rows = results.filter((r) => r.episode.delay === delay)
  return rows.filter((r) => r.arms[arm]?.correct).length / rows.length
}

/** Share of thoughts that repeat the one before word for word. */
export function repeats(results: EpisodeResult[], arm: 'own' | 'silent' | 'scrambled'): number {
  const same = (a: string, b: string) => a.toLowerCase().replace(/[^a-z ]/g, '') === b.toLowerCase().replace(/[^a-z ]/g, '')
  const pairs = results.flatMap((r) => r.thoughts[arm].slice(1).map((t, i) => same(t, r.thoughts[arm][i])))
  return pairs.filter(Boolean).length / pairs.length
}

export interface ObserverSummary {
  protocol: string
  model: string
  seed: number
  perDelay: number
  accuracy: Record<Arm, number[]>
  /** Own thoughts minus each other version, over delays 1 to 4, with an approximate 95% margin. */
  ownMinus: Record<Exclude<Arm, 'own'>, { mean: number; margin: number }>
  repeats: { own: number; silent: number; scrambled: number }
}

export function summarize(results: EpisodeResult[], model: string, seed: number, perDelay: number): ObserverSummary {
  return {
    protocol: OBSERVER_PROTOCOL, model, seed, perDelay,
    accuracy: Object.fromEntries(ARMS.map((arm) => [arm, DELAYS.map((d) => accuracy(results, arm, d))])) as ObserverSummary['accuracy'],
    ownMinus: Object.fromEntries(ARMS.filter((a) => a !== 'own').map((a) => [a, compare(results, 'own', a)])) as ObserverSummary['ownMinus'],
    repeats: { own: repeats(results, 'own'), silent: repeats(results, 'silent'), scrambled: repeats(results, 'scrambled') },
  }
}

/** What the chamber shows: one episode, played one event at a time. */
export interface ObserverState {
  arm: Arm
  episode: Episode | null
  /** Number of events shown so far. */
  step: number
  inner: string
  thoughts: string[]
  result: ArmResult | null
}

export function createObserverState(arm: Arm = 'own'): ObserverState {
  return { arm, episode: null, step: 0, inner: '', thoughts: [], result: null }
}

/** Where the key really is after the events shown so far. The model is never told this. */
export function keyBox(state: ObserverState): Box | null {
  if (!state.episode) return null
  const last = state.episode.events.slice(0, state.step).findLast((event) => event.includes('the key'))
  return last ? readBox(last) : null
}

/** Plays one episode for viewing. A stranger's text comes from a second episode, run first and not shown. */
export async function playEpisode(seed: number, arm: Arm, ask: ObserverAsk, show: (state: ObserverState) => void): Promise<ObserverState> {
  const delay = DELAYS[1 + (seed % 3)]
  const episode = makeEpisode(seed, delay)
  let state: ObserverState = { ...createObserverState(arm), episode }
  const update = (change: Partial<ObserverState>) => show((state = { ...state, ...change }))
  update({ step: 1 })
  const donor = arm === 'stranger' ? await loop(ask, makeEpisode(deriveSeed(seed, 1), delay), (thought) => thought) : null
  const random = seededRandom(deriveSeed(seed, 7))
  for (let i = 0; i < EVENTS - 1; i++) {
    const seen = episode.events.slice(0, i + 1)
    let inner = ''
    if (arm === 'log' || arm === 'fullLog') inner = logText(seen, arm === 'log' ? WORD_LIMIT : Infinity)
    else {
      const thought = await think(ask, episode.events[i], state.inner)
      if (arm === 'own') inner = thought
      if (arm === 'scrambled') inner = shuffle(thought.split(' '), random).join(' ')
      if (arm === 'stranger') inner = donor!.thoughts[i]
      update({ thoughts: [...state.thoughts, thought] })
    }
    update({ inner, step: i + 2 })
  }
  update({ result: await answer(ask, episode, state.inner) })
  return state
}

export function observerReport(state: ObserverState): string {
  if (!state.episode) return 'No episode has been played.'
  const where = `Event ${state.step} of ${EVENTS}. The key is in the ${keyBox(state)} box.`
  if (!state.result) return where
  const named = readBox(state.result.reply)
  return `${where} The answer was ${named ?? 'unreadable'}: ${state.result.correct ? 'right' : 'wrong'}. One episode proves nothing, because a guess is right one time in four.`
}
