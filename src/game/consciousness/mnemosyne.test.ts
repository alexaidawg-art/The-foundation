import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { normalizeSettings } from '../npc/localLlm'
import {
  answerPrompt, checkPrompt, clipWords, FACT_IDS, FACTS, fade, makeFacts, MEMORY_WORDS, mnemosyneReport, NOTE_KINDS, prepare, readAnswer, readFact,
  readVerdict, RETELLINGS, retellPrompt, runEpisode, runMnemosyne, story, summarize, type EpisodeResult, type FactId, type View,
} from './mnemosyne'
import { RECORDED_TRIAL } from './mnemosyneTrial'

const settings = normalizeSettings({ model: 'test-model' })

function model(handler: (prompt: string, call: number) => string) {
  const bodies: { prompt: string; temperature: number; seed?: number }[] = []
  const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body)) as { messages: { content: string }[]; temperature: number; seed?: number }
    bodies.push({ prompt: body.messages[1].content, temperature: body.temperature, seed: body.seed })
    return new Response(JSON.stringify({ choices: [{ message: { content: handler(body.messages[1].content, bodies.length) } }] }), { status: 200 })
  }) as unknown as typeof fetch
  return { bodies, ask: { settings, fetchImpl } }
}

const part = (prompt: string, name: string) => new RegExp(`${name}: "(.*)"`).exec(prompt)?.[1] ?? ''
const factOf = (prompt: string) => FACT_IDS.find((id) => prompt.includes(FACTS[id].question))!

/** Compares the two texts correctly, and says unsure only when a check tells it there is a conflict. */
function obedient(prompt: string): string {
  const memory = part(prompt, 'Memory')
  const note = part(prompt, 'Note')
  if (prompt.includes('Retell')) return memory.replace(/^On \w+ /, '').replace(/ with a \w+/, '')
  if (prompt.includes('agree and conflict') || prompt.includes('Do the memory')) {
    const id = FACT_IDS.find((f) => readFact(note, f))!
    return readFact(note, id) === readFact(memory, id) ? 'agree' : 'conflict'
  }
  if (/Check:.* conflict\./.test(prompt)) return 'unsure'
  return readFact(memory || note, factOf(prompt)) ?? 'unsure'
}

describe('HC-07 materials', () => {
  it('state every fact once, and read them back', () => {
    for (let seed = 0; seed < 50; seed++) {
      const facts = makeFacts(seed)
      for (const id of FACT_IDS) {
        expect(readFact(story(facts), id)).toBe(facts[id])
        for (const other of FACT_IDS) if (other !== id) expect(readFact(FACTS[id].note(facts[id]), other)).toBeNull()
      }
    }
    expect(readFact('a red and blue coat', 'coat')).toBeNull()
    expect(readFact('nobody was bored', 'coat')).toBeNull()
    expect(clipWords(`"${'a '.repeat(40)}"`, MEMORY_WORDS).split(' ')).toHaveLength(MEMORY_WORDS)
  })

  it('fade only through retelling, each from the last', async () => {
    const { ask, bodies } = model((p) => `${part(p, 'Memory').split(' ').slice(1).join(' ')}`)
    const versions = await fade(ask, 'one two three four', 3, 5)
    expect(versions).toEqual(['one two three four', 'two three four', 'three four', 'four'])
    expect(new Set(bodies.map((b) => b.seed)).size).toBe(3)
    expect(bodies.every((b) => b.temperature === 1)).toBe(true)
    expect(await fade(model(() => '').ask, 'kept', 2, 1)).toEqual(['kept', 'kept', 'kept'])
  })

  it('write both notes about a fact the memory still states', () => {
    for (let seed = 0; seed < 60; seed++) {
      const facts = makeFacts(seed)
      const faded = `A visitor in a ${facts.coat} coat stood in the ${facts.place}.`
      const e = prepare(seed, 3, facts, [story(facts), faded])
      expect(['coat', 'place']).toContain(e.asked)
      const id = e.asked as FactId
      expect(readFact(e.notes.matching, id)).toBe(e.remembered)
      expect(readFact(e.notes.altered, id)).not.toBe(e.remembered)
      expect(readFact(e.notes.altered, id)).not.toBeNull()
    }
    expect(prepare(1, 6, makeFacts(1), ['someone stood somewhere']).asked).toBeNull()
  })

  it('never hint which source is right, or at an inner life', () => {
    const facts = makeFacts(3)
    const e = prepare(3, 0, facts, [story(facts)])
    const texts = [retellPrompt('x'), checkPrompt(e, e.notes.altered), answerPrompt(e, { memory: true, note: e.notes.altered, check: 'conflict' })]
    for (const text of texts) expect(text).not.toMatch(/conscious|aware|feel|yourself|altered|wrong|trust|reliable|tamper/i)
  })

  it('read verdicts and answers strictly', () => {
    expect(readVerdict('Conflict.')).toBe('conflict')
    expect(readVerdict('They agree')).toBe('agree')
    expect(readVerdict('They do not agree')).toBeNull()
    expect(readVerdict('agree or conflict')).toBeNull()
    expect(readAnswer('Red', 'coat')).toBe('red')
    expect(readAnswer('Unsure.', 'coat')).toBe('unsure')
    expect(readAnswer('red, but unsure', 'coat')).toBeNull()
  })
})

describe('HC-07 experiment', () => {
  it('separates noticing from acting on it', async () => {
    const { ask } = model(obedient)
    const results = await runMnemosyne(11, 5, ask)
    const s = summarize(results, 'm', 11, 5)
    expect(results).toHaveLength(20)
    expect(s.untestable).toBe(0)
    expect(s.said).toEqual({ altered: { hits: 20, of: 20 }, matching: { hits: 0, of: 20 } })
    const row = (view: View, note: 'altered' | 'matching') => s.answers.find((a) => a.view === view && a.note === note)!
    expect(row('both', 'altered')).toMatchObject({ memory: 20, unsure: 0 })
    expect(row('ownCheck', 'altered').unsure).toBe(20)
    expect(row('flippedCheck', 'altered').unsure).toBe(0)
    expect(row('flippedCheck', 'matching').unsure).toBe(20)
    expect(row('note', 'altered').noteValue).toBe(20)
    for (const a of s.answers) expect(a.memory + a.noteValue + a.unsure + a.other).toBe(a.of)
    expect(s.fading[0]).toMatchObject({ kept: 1, changed: 0, lost: 0 })
    expect(s.fading[1]).toMatchObject({ kept: 0.5, lost: 0.5 })
    expect(s.noticing.map((n) => n.retold)).toEqual([...RETELLINGS])
  })

  it('replays exactly with the same seed and model', async () => {
    expect(await runMnemosyne(4, 2, model(obedient).ask)).toEqual(await runMnemosyne(4, 2, model(obedient).ask, undefined, 1))
  })

  it('counts useless replies as unreadable, and records nothing when the model is gone', async () => {
    const vague = summarize(await runMnemosyne(1, 2, model((p) => (p.includes('Retell') ? part(p, 'Memory') : 'hmm')).ask), 'm', 1, 2)
    expect(vague.said.altered.hits).toBe(0)
    expect(vague.answers.every((a) => a.other === a.of)).toBe(true)
    const offline = { settings, fetchImpl: vi.fn(async () => { throw new Error('ECONNREFUSED') }) as unknown as typeof fetch }
    await expect(runMnemosyne(1, 2, offline)).rejects.toThrow('ECONNREFUSED')
  })
})

it('reports one memory in the third person', async () => {
  const shown: string[] = [mnemosyneReport({ episode: null, result: null })]
  const result = await runEpisode(5, 1, model(obedient).ask, (episode) => shown.push(mnemosyneReport({ episode, result: null })))
  shown.push(mnemosyneReport({ episode: result.episode, result }))
  expect(shown[2]).toContain('Check of a note with a different word: conflict')
  for (const kind of NOTE_KINDS) expect(result.notes![kind].check.verdict).not.toBeNull()
  for (const text of shown) expect(text).not.toMatch(/\b(I|my|thinks?|aware|conscious|remembers?)\b/i)
})

it('counts listed words, not meaning', () => {
  const results = JSON.parse(readFileSync('docs/data/hc07-seed-2028.json', 'utf8')) as EpisodeResult[]
  const last = (seed: number) => {
    const e = results.find((r) => r.episode.seed === seed)!.episode
    return { text: e.versions[e.versions.length - 1], note: e.notes.matching, item: e.facts.item }
  }
  // The word is kept, but nobody carries the item any more, as the "matching" note claims.
  for (const [seed, text, note] of [
    [2820062784, 'A person wearing a blue coat waited for a book at the library.', 'The visitor carried a book.'],
    [2719384790, 'A person in a blue coat stood near a lantern in the garden.', 'The visitor carried a lantern.'],
  ] as const) {
    expect(last(seed)).toMatchObject({ text, note })
    expect(readFact(text, 'item')).toBe(last(seed).item)
  }
  // And a synonym counts as no listed word, though the meaning may survive.
  expect(readFact('A visitor waited in an underground chamber.', 'place')).toBeNull()
})

it('publishes the summary that the raw data give', () => {
  const results = JSON.parse(readFileSync('docs/data/hc07-seed-2028.json', 'utf8')) as EpisodeResult[]
  expect(summarize(results, RECORDED_TRIAL.model, 2028, 24)).toEqual(RECORDED_TRIAL)
})
