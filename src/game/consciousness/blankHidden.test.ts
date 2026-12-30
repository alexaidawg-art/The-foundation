import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { finish } from './blank'
import { CYCLE, GLIMPSE, HIDDEN_ARMS, hiddenLife, hiddenSeed, KEPT, mealGap, moveOn, Senses, type HiddenResult, type Note, type Store } from './blankHidden'
import { LEARNED } from './blankSignal'
import { RECORDED_HIDDEN, RECORDED_SWAPS } from './blankTrial'

const data = JSON.parse(readFileSync('docs/data/hc15-hidden.json', 'utf8')) as HiddenResult[]
const of = (arm: string) => data.filter((r) => r.arm === arm).sort((a, b) => a.seed - b.seed)
const note = (view: number[], output: number, change: number[]): Note => ({ view, output, change })
const store = (): Store => ({ notes: [note([0.5, 0, 0, 0], 2, [-0.125, 0, 0, 0])], glimpses: [[0, 0, 0, 1]] })

describe('HC-15 hidden food', () => {
  it('reads the real view only during a glimpse', () => {
    for (const recall of ['own', 'scrambled', 'sham', 'held', 'none'] as const) {
      const senses = new Senses(recall, store(), () => 0, false)
      let looks = 0
      for (let age = 0; age < CYCLE * 2; age++) {
        senses.receive(() => { looks++; return [0.5, 0, 0, 0] }, age)
        senses.acted(2, null)
      }
      expect(looks, recall).toBe(GLIMPSE * 2)
    }
  })

  it('gives each version its own picture of hidden food', () => {
    const picture = (recall: 'own' | 'sham' | 'held' | 'none') => {
      const senses = new Senses(recall, store(), () => 0, false)
      senses.receive(() => [0.5, 0, 0, 0], GLIMPSE - 1)
      senses.acted(2, null)
      return senses.receive(() => { throw new Error('looked') }, GLIMPSE)
    }
    expect(picture('own')).toEqual([0.375, 0, 0, 0])
    expect(picture('held')).toEqual([0.5, 0, 0, 0])
    expect(picture('none')).toEqual([0, 0, 0, 0])
    expect(picture('sham')).toEqual([0, 0, 0, 1])
  })

  it('recalls the most similar note for the same output, and nothing for an output it has no note of', () => {
    const notes = [note([1, 0, 0, 0], 2, [-0.5, 0, 0, 0]), note([0.5, 0, 0, 0], 2, [-0.125, 0, 0, 0]), note([0.5, 0, 0, 0], 3, [0.25, 0, 0, 0])]
    expect(moveOn(notes, [0.5, 0, 0, 0], 2)).toEqual([0.375, 0, 0, 0])
    expect(moveOn(notes, [0.5, 0, 0, 0], 7)).toEqual([0.5, 0, 0, 0])
  })

  it('writes notes and glimpses in life but not in a frozen test', () => {
    for (const recording of [true, false]) {
      const s: Store = { notes: [], glimpses: [] }
      const senses = new Senses('own', s, () => 0, recording)
      senses.receive(() => [0.5, 0, 0, 0], 0)
      senses.acted(1, [0.375, 0, 0, 0])
      senses.receive(() => [0.375, 0, 0, 0], GLIMPSE - 1)
      senses.receive(() => [1, 1, 1, 1], GLIMPSE)
      expect([s.notes.length, s.glimpses.length]).toEqual(recording ? [1, 1] : [0, 0])
    }
  })

  it('keeps only the latest notes', () => {
    expect(finish(hiddenLife(5003, 'own')).store.notes).toHaveLength(KEPT)
  })

  it('replays a recorded seed exactly', () => {
    expect(hiddenSeed(5001)).toEqual(data.filter((r) => r.seed === 5001))
  }, 30000)

  it('reports what the raw data give', () => {
    expect(data).toHaveLength(1400)
    for (const arm of HIDDEN_ARMS) expect(new Set(of(arm).map((r) => r.seed)).size).toBe(200)
    for (const row of RECORDED_HIDDEN) {
      const rows = of(row.arm)
      expect(rows.filter((r) => r.meals >= LEARNED)).toHaveLength(row.learned)
      expect(rows.reduce((sum, r) => sum + r.meals, 0) / rows.length).toBeCloseTo(row.meals, 1)
    }
    for (const [recall, meals] of Object.entries(RECORDED_SWAPS)) {
      expect(of('own').reduce((sum, r) => sum + r.swaps[recall as keyof typeof r.swaps]!, 0) / 200).toBeCloseTo(meals, 1)
    }
    const main = mealGap(of('own').map((r, i) => [r.meals, of('scrambled')[i].meals]))
    expect(main.mean).toBeCloseTo(30.1, 1)
    expect(main.low).toBeCloseTo(25.5, 1)
    expect(main.high).toBeCloseTo(34.7, 1)
  })
})
