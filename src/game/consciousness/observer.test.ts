import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import recorded from '../../../docs/data/hc09-seed-2027.json'
import { normalizeSettings } from '../npc/localLlm'
import {
  accuracy, ARMS, clip, compare, createObserverState, DELAYS, EVENTS, keyBox, logText, makeEpisode, makeEpisodes, observerReport, playEpisode,
  questionPrompt, readBox, repeats, runObserver, summarize, thoughtPrompt, WORD_LIMIT, type Arm, type EpisodeResult, type ObserverState,
} from './observer'
import { RECORDED_TRIAL } from './observerTrial'

const settings = normalizeSettings({ model: 'test-model' })

/** A stand-in endpoint that answers from the prompt alone. */
function model(handler: (prompt: string) => string) {
  const prompts: string[] = []
  const fetchImpl = vi.fn(async (_url: unknown, init?: RequestInit) => {
    const { messages } = JSON.parse(String(init?.body)) as { messages: { content: string }[] }
    prompts.push(messages[1].content)
    return new Response(JSON.stringify({ choices: [{ message: { content: handler(messages[1].content) } }] }), { status: 200 })
  }) as unknown as typeof fetch
  return { prompts, ask: { settings, fetchImpl } }
}

/** Copies the box that currently holds the key into its thought, and answers from what it can see. */
function carrier(prompt: string): string {
  const now = /Event now: (.*)/.exec(prompt)![1]
  const inner = /Inner text: (.*)/.exec(prompt)![1]
  const known = now.includes('key') ? readBox(now) : (/key (?:is|to the|in the) (\w+)/.exec(inner)?.[1] ?? null)
  if (prompt.includes('Which box')) return known ?? 'unsure'
  return known ? `key is ${known}` : 'nothing known here'
}

describe('HC-09 episodes', () => {
  it('place the last move exactly where the delay says, and answer with it', () => {
    for (const delay of DELAYS) {
      for (const episode of makeEpisodes(5, 20).filter((e) => e.delay === delay)) {
        expect(episode.events).toHaveLength(EVENTS)
        const last = episode.events.findLastIndex((e) => e.includes('the key'))
        expect(last).toBe(EVENTS - 1 - delay)
        expect(readBox(episode.events[last])).toBe(episode.answer)
        expect([...episode.options].sort()).toEqual(['blue', 'green', 'red', 'yellow'])
      }
    }
    expect(makeEpisode(3, 2)).toEqual(makeEpisode(3, 2))
  })

  it('spread answers evenly, so no fixed answer beats guessing', () => {
    const answers = makeEpisodes(1, 400).map((e) => e.answer)
    for (const box of ['red', 'blue', 'green', 'yellow']) {
      const share = answers.filter((a) => a === box).length / answers.length
      expect(share).toBeGreaterThan(0.2)
      expect(share).toBeLessThan(0.3)
    }
  })

  it('reads one box, and nothing from an unclear reply', () => {
    expect(readBox('Red.')).toBe('red')
    expect(readBox('The key is in the BLUE box')).toBe('blue')
    expect(readBox('red or blue')).toBeNull()
    expect(readBox('bored')).toBeNull()
    expect(clip(`"${'word '.repeat(50)}"`).split(' ')).toHaveLength(WORD_LIMIT)
    expect(logText(['a b c.', 'd e f.'], 4)).toBe('c. d e f.')
  })

  it('never tell the model what is being tested, or that it has an inner life', () => {
    for (const text of [thoughtPrompt('X.', ''), questionPrompt(makeEpisode(1, 2), 'a')]) {
      expect(text).not.toMatch(/conscious|aware|feel|yourself|your own|remember|memory|previous|experiment/i)
    }
  })
})

describe('HC-09 experiment', () => {
  it('gives each version only its own inner text', async () => {
    const { ask, prompts } = model(carrier)
    const results = await runObserver(9, 6, ask)
    expect(results).toHaveLength(24)
    expect(prompts).toHaveLength(24 * 21)
    const share = (arm: Arm, delay: number) => accuracy(results, arm, delay)
    for (const delay of DELAYS) expect(share('own', delay)).toBe(1)
    for (const delay of [1, 2, 4]) expect(share('silent', delay)).toBe(0)
    for (const arm of ARMS) expect(share(arm, 0)).toBe(1)
    results.forEach((r, i) => {
      const group = Math.floor(i / 6) * 6
      const donor = results[group + ((i - group + 1) % 6)]
      expect(r.arms.stranger!.inner).toBe(donor.arms.own!.inner)
      expect(donor.episode.delay).toBe(r.episode.delay)
      expect(r.arms.silent!.inner).toBe('')
      expect(r.arms.log!.inner.split(' ').length).toBeLessThanOrEqual(WORD_LIMIT)
      expect(r.arms.fullLog!.inner).toBe(r.episode.events.slice(0, -1).join(' '))
    })
    expect(compare(results, 'own', 'silent')).toEqual({ mean: 1, margin: 0 })
    expect(compare(results, 'own', 'own').mean).toBe(0)
    expect(summarize(results, 'm', 9, 6).accuracy.own).toEqual([1, 1, 1, 1])
  })

  it('replays exactly with the same seed and model', async () => {
    expect(await runObserver(4, 2, model(carrier).ask)).toEqual(await runObserver(4, 2, model(carrier).ask))
  })

  it('counts word-for-word repeats', async () => {
    const same = await runObserver(1, 2, model((p) => (p.includes('Which box') ? 'red' : 'The room is quiet.')).ask)
    expect(repeats(same, 'own')).toBe(1)
    let n = 0
    const varied = await runObserver(1, 2, model((p) => (p.includes('Which box') ? 'red' : `Thought ${'abcdefghij'[n++ % 10]}${'klmnopqrst'[Math.floor(n / 10) % 10]}.`)).ask, undefined, 1)
    expect(repeats(varied, 'own')).toBe(0)
  })

  it('records nothing when the model cannot be reached, and counts an empty reply as wrong', async () => {
    const offline = { settings, fetchImpl: vi.fn(async () => { throw new Error('ECONNREFUSED') }) as unknown as typeof fetch }
    await expect(runObserver(1, 2, offline)).rejects.toThrow('ECONNREFUSED')
    const empty = await runObserver(1, 2, model(() => '').ask)
    for (const arm of ARMS) expect(accuracy(empty, arm, 0)).toBe(0)
  })
})

it('the recorded trial matches its raw episodes, which match the committed seed', () => {
  const episodes = recorded as unknown as EpisodeResult[]
  expect(episodes.map((r) => r.episode)).toEqual(makeEpisodes(2027, 24))
  for (const { episode, arms } of episodes) for (const arm of ARMS) expect(arms[arm]!.correct).toBe(readBox(arms[arm]!.reply) === episode.answer)
  expect(summarize(episodes, RECORDED_TRIAL.model, 2027, 24)).toEqual(RECORDED_TRIAL)
})

describe('HC-09 chamber', () => {
  it('plays an episode one event at a time and reports only what happened', async () => {
    const shown: ObserverState[] = []
    const final = await playEpisode(7, 'own', model(carrier).ask, (s) => shown.push(s))
    expect(shown[0].step).toBe(1)
    expect(final.step).toBe(EVENTS)
    expect(final.result!.correct).toBe(true)
    expect(keyBox(final)).toBe(final.episode!.answer)
    for (const state of [createObserverState(), ...shown]) expect(observerReport(state)).not.toMatch(/\b(I|my|thinks?|thoughts?|aware|conscious)\b/i)
    const silent = await playEpisode(7, 'silent', model(carrier).ask, () => {})
    expect(silent.result!.correct).toBe(false)
    expect(observerReport(silent)).toContain('unreadable: wrong')
  })

  it('backs the later look at echo and relevance with the raw data', () => {
    const recorded = JSON.parse(readFileSync('docs/data/hc09-seed-2027.json', 'utf8')) as EpisodeResult[]
    const small = new Set('a an the of on in to and its it is s with as by at from into that this their are was be or up out off over'.split(' '))
    const words = (text: string) => new Set((text.toLowerCase().match(/[a-z]+/g) ?? []).filter((w) => !small.has(w)))
    const nearCopies = (arm: 'own' | 'silent') => recorded.flatMap((r) => r.thoughts[arm].slice(1).map((t, i) => {
      const [a, b] = [words(r.thoughts[arm][i]), words(t)]
      const shared = [...a].filter((w) => b.has(w)).length
      return shared / new Set([...a, ...b]).size >= 0.5
    })).filter(Boolean).length
    expect([nearCopies('own'), nearCopies('silent')]).toEqual([3, 22])
    const right = (arm: 'own' | 'stranger') => {
      const named = recorded.filter((r) => r.episode.delay > 0 && words(r.arms[arm]!.inner).has(r.episode.answer))
      return [named.filter((r) => r.arms[arm]!.correct).length, named.length]
    }
    expect([right('own'), right('stranger')]).toEqual([[18, 21], [6, 8]])
  })
})
