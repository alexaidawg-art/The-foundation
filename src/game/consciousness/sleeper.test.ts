import { describe, expect, it } from 'vitest'
import { ARMS, example, makeSubjects, measure, MEMORY, runSleeper, SETTINGS, storeSize, SUBJECTS } from './sleeper'
import { seededRandom } from './random'

describe('The Sleeper', () => {
  it('nobody keeps more numbers than the budget', () => {
    // 16 senses and one answer, or 16 senses and four shares for a dream. The guard keeps two numbers for every weight.
    for (const arm of ['replay', 'noise', 'together'] as const) expect(storeSize(arm) * 17).toBeLessThanOrEqual(MEMORY)
    expect(storeSize('dream') * 20).toBeLessThanOrEqual(MEMORY)
    expect(storeSize('both') * 17).toBeLessThanOrEqual(MEMORY / 2)
  })

  it('makes subjects that can be told apart', () => {
    const subjects = makeSubjects(1)
    expect(subjects).toHaveLength(SUBJECTS)
    const random = seededRandom(1)
    const near = (x: number[], c: number[]) => x.reduce((s, v, i) => s + (v - c[i]) ** 2, 0)
    const right = Array.from({ length: 400 }, () => { const { x, y } = example(subjects[0], random); const d = subjects[0].map((c) => near(x, c)); return d.indexOf(Math.min(...d)) === y.indexOf(1) }).filter(Boolean).length
    expect(right / 400).toBeGreaterThan(0.95)
  })

  it('everybody learns the first subject, and gives the same life for the same seed', () => {
    for (const arm of ARMS.filter((a) => a !== 'together')) expect(runSleeper(901, arm, SETTINGS[arm]).scores[0][0]).toBeGreaterThan(0.9)
    expect(runSleeper(901, 'both', SETTINGS.both)).toEqual(runSleeper(901, 'both', SETTINGS.both))
  })

  it('a guard without hold is the same as rest, and a very strong one stops learning', () => {
    const rate = 0.01
    expect(runSleeper(902, 'guard', { rate, hold: 0 }).scores).toEqual(runSleeper(902, 'rest', { rate, hold: 0 }).scores)
    expect(measure(runSleeper(902, 'guard', { rate, hold: 1e6 })).learned).toBeLessThan(0.8)
  })

  it('measures what was kept, learned and lost', () => {
    const scores = Array.from({ length: SUBJECTS }, (_, t) => Array.from({ length: SUBJECTS }, (_, s) => (s === t ? 1 : 0.5)))
    const m = measure({ seed: 0, arm: 'rest', scores })
    expect(m.learned).toBe(1)
    expect(m.lost).toBe(0.5)
    expect(m.kept).toBeCloseTo((5 * 0.5 + 1) / 6)
  })
})
