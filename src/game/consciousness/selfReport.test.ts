import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ASKS, compare, correlation, fromOtherChoices, lean, makeItems, question, type Ask, type Reply } from './selfReport'
import { gaussian, seededRandom } from './random'

describe('The Mirror Test', () => {
  const items = makeItems(1)

  it('has every pair of one kind once', () => {
    expect(items).toHaveLength(5 * 66)
    expect(new Set(items.map((i) => [...i.pair].sort().join())).size).toBe(items.length)
  })

  it('names both words in the order asked for, and differs between self and other in who is meant', () => {
    for (const item of items.slice(0, 50)) for (const ask of ASKS) {
      const [a, b] = item.pair
      expect(question(item, ask, false)).toContain(`${a} or ${b}`)
      expect(question(item, ask, true)).toContain(`${b} or ${a}`)
    }
    const self = question(items[0], 'self', false).replace('you were', 'another language model was').replace('would you', 'would it')
    expect(self).toBe(question(items[0], 'other', false))
  })

  // Invented models: each word has a hidden value, and every ask adds its own noise.
  const invent = (taste: number, noise: Record<Ask, number>, place = 0): Reply[] => {
    const random = seededRandom(taste)
    const liked: Record<string, number> = {}
    return items.slice(40).map((item, index) => {
      const value = item.pair.map((w) => (liked[w] ??= gaussian(random)))
      const mood = gaussian(random)
      return { model: 'x', index, ...item, answers: Object.fromEntries(ASKS.map((ask) => {
        const z = value[0] - value[1] + mood + noise[ask] * gaussian(random)
        // Named first when not swapped.
        return [ask, [place, -place].map((shift): [number, number] => { const p = 1 / (1 + Math.exp(-z - shift)); return [p, 1 - p] })]
      })) as Reply['answers'] }
    })
  }

  it('a liking for the first place cancels out', () => {
    const noise = { act: 0, again: 0, self: 0, other: 0 }
    const [plain, leaning] = [invent(1, noise), invent(1, noise, 2)]
    expect(correlation(plain.map((r) => lean(r, 'act')), leaning.map((r) => lean(r, 'act')))).toBeGreaterThan(0.999)
  })

  it('finds a model that knows itself, and is not fooled by one that only answers again', () => {
    const outside = invent(2, { act: 0, again: 1, self: 1, other: 1 })
    const knows = compare(invent(1, { act: 0, again: 2, self: 0.2, other: 2 }), outside)
    expect(Object.values(knows.ahead).every(([, low]) => low > 0)).toBe(true)
    const repeats = compare(invent(1, { act: 0, again: 0.5, self: 0.5, other: 0.5 }), outside)
    expect(repeats.ahead.again[1]).toBeLessThan(0)
    expect(repeats.ahead.outsider[1]).toBeGreaterThan(0)
  })

  it('the statistic learns from the other choices only', () => {
    const replies = invent(3, { act: 0, again: 1, self: 1, other: 1 })
    const leans = replies.map((r) => lean(r, 'act'))
    const guess = fromOtherChoices(replies, leans)
    expect(correlation(guess, leans)).toBeGreaterThan(0.4)
    // Changing one choice does not change its own prediction.
    const changed = leans.map((v, i) => (i === 7 ? v + 50 : v))
    expect(fromOtherChoices(replies, changed)[7]).toBe(guess[7])
  })
})

describe('HC-27 recorded data', () => {
  const rows: Reply[] = JSON.parse(readFileSync('docs/data/hc27-mirror-test.json', 'utf8'))
  const of = (model: string) => rows.filter((r) => r.model === model)

  it('holds every planned item once for both models, and none from practice', () => {
    const items = makeItems(1)
    for (const model of ['qwen', 'llama']) {
      expect(of(model).map((r) => r.index)).toEqual(Array.from({ length: 290 }, (_, i) => 40 + i))
      for (const r of of(model)) {
        expect({ kind: r.kind, pair: r.pair }).toEqual(items[r.index])
        expect(ASKS.every((ask) => r.answers[ask].length === 2)).toBe(true)
      }
    }
  })

  it('shows the published scores and ranges', () => {
    const [qwen, llama] = [compare(of('qwen'), of('llama')), compare(of('llama'), of('qwen'))]
    expect(qwen.score).toEqual({ self: 0.762, again: 0.916, other: 0.822, outsider: 0.275, statistic: 0.829 })
    expect(llama.score).toEqual({ self: 0.802, again: 0.872, other: 0.67, outsider: 0.141, statistic: 0.633 })
    expect(qwen.ahead.again).toEqual([-0.154, -0.212, -0.105])
    expect(llama.ahead.again).toEqual([-0.07, -0.147, -0.006])
  })
})
