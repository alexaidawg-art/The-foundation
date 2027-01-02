import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { ARMS, example, makeSubjects, measure, MEMORY, runSleeper, SETTINGS, storeSize, SUBJECTS, type SleeperResult } from './sleeper'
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

describe('HC-28 recorded data', () => {
  const rows: SleeperResult[] = JSON.parse(readFileSync('docs/data/hc28-sleeper.json', 'utf8'))

  it('holds every planned life once', () => {
    expect(rows.map((r) => `${r.seed} ${r.arm}`)).toEqual(Array.from({ length: 100 }, (_, i) => ARMS.map((a) => `${28001 + i} ${a}`)).flat())
  })

  it('shows the published scores', () => {
    const kept = (arm: string) => { const all = rows.filter((r) => r.arm === arm); return Number((all.reduce((a, r) => a + measure(r).kept, 0) / all.length).toFixed(3)) }
    expect(ARMS.map(kept)).toEqual([0.642, 0.86, 0.764, 0.807, 0.788, 0.474, 0.972])
  })

  it('replays one seed exactly', () => {
    expect(ARMS.map((arm) => runSleeper(28001, arm, SETTINGS[arm]))).toEqual(rows.filter((r) => r.seed === 28001))
  }, 30000)
})
