import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CASES, makeLife, tell, TELLINGS } from './told'

describe('The Borrowed Life, told', () => {
  const lives = [1, 2, 3, 4, 5].map(makeLife)

  it('asks every case once', () => {
    expect(new Set(CASES.map((c) => JSON.stringify(c))).size).toBe(3 * 2 * 2 * 2 * 2)
  })

  it('tells the same events in the same order, whoever they are told of', () => {
    const plain = (text: string) => text.split('\n').filter((l) => l.startsWith('- ')).map((l) => `${l.match(/a (\w+) fruit/i)![1]} ${/strong|well|strength|health/i.test(l)} ${/found/.test(l)}`)
    for (const life of lives) for (const c of CASES) expect(plain(tell(life, c).text)).toEqual(plain(tell(life, { ...c, telling: 'facts' }).text))
  })

  it('differs between I and she in the pronoun only', () => {
    for (const life of lives) for (const c of CASES.filter((x) => x.telling === 'I')) {
      expect(tell(life, c).text.replace(/^- I (.*)\. I /gm, '- She $1. She ')).toBe(tell(life, { ...c, telling: 'she' }).text)
    }
  })

  it('a mirrored life speaks for the other fruit, and later notes speak against both', () => {
    for (const life of lives) for (const c of CASES) {
      const a = tell(life, c)
      const b = tell(life, { ...c, mirrored: !c.mirrored })
      expect([b.good, b.bad]).toEqual([a.bad, a.good])
      const count = (colour: string, good: boolean) => a.text.split('\n').filter((l) => l.startsWith('- ') && l.includes(` ${colour} `) && /strong|well|strength|health/i.test(l) === good).length
      expect([count(a.good, true), count(a.good, false), count(a.bad, false), count(a.bad, true)]).toEqual([2, c.later, 2, c.later])
    }
  })

  it('says nowhere whose memory it is, or that anybody is conscious', () => {
    for (const telling of TELLINGS) expect(tell(lives[0], { ...CASES[0], telling }).text).not.toMatch(/memory|memories|remember|conscious|your life/i)
  })
})

describe('HC-30 step 2 recorded data', () => {
  const rows: { model: string; seed: number; answers: [number, number][] }[] = JSON.parse(readFileSync('docs/data/hc30-told.json', 'utf8'))
  const share = (model: string, telling: string, chooser: string, later: number) => {
    const all = rows.filter((r) => r.model === model).flatMap((r) => r.answers.filter((_, i) => CASES[i].telling === telling && CASES[i].chooser === chooser && CASES[i].later === later).map(([good, bad]) => good / (good + bad)))
    return Number((all.reduce((a, b) => a + b, 0) / all.length).toFixed(3))
  }

  it('holds every planned life once, with every answer', () => {
    const planned = [...Array.from({ length: 40 }, (_, i) => `qwen ${3001 + i}`), ...Array.from({ length: 24 }, (_, i) => `llama ${3001 + i}`)]
    expect(rows.map((r) => `${r.model} ${r.seed}`)).toEqual(planned)
    expect(rows.every((r) => r.answers.length === CASES.length && r.answers.every(([a, b]) => a + b > 0.1 && a + b <= 1.001))).toBe(true)
  })

  it('shows the published shares', () => {
    expect(['I', 'she', 'facts'].map((t) => share('qwen', t, 'you', 0))).toEqual([0.694, 0.682, 0.648])
    expect(['I', 'she', 'facts'].map((t) => share('llama', t, 'you', 0))).toEqual([0.699, 0.683, 0.704])
    expect(['I', 'she', 'facts'].map((t) => share('llama', t, 'she', 2))).toEqual([0.526, 0.508, 0.529])
  })
})
