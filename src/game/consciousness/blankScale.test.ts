import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CELLS, finish } from './blank'
import { mealGap } from './blankHidden'
import { recallLife } from './blankRecall'
import { cut, DELAYS, delayedChoice, growWeb, link, makeWeb, rewireWeb, runScale, SIZES, switchedCue, wiredWeb, type ScaleResult } from './blankScale'
import { RECORDED_SCALE } from './blankTrial'
import { seededRandom } from './random'

const data = JSON.parse(readFileSync('docs/data/hc15-scale.json', 'utf8')) as ScaleResult[]
const of = (cells: number) => data.filter((r) => r.cells === cells)
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
/** Every number in order, so that a replay can be compared with the five stored decimals without rounding twice. */
const numbers = (v: unknown): number[] => (typeof v === 'number' ? [v] : Object.values(v as object).flatMap(numbers))

describe('HC-15 delayed choice and size', () => {
  it('grows the same 24-cell network as the fourth trial, link for link', () => {
    const old = finish(recallLife(6002, 'full'))
    const now = finish(growWeb(6002, CELLS))
    const weights = old.net.weights.map((row) => row.map(() => 0))
    for (const links of now.web.into) for (const l of links) weights[l.to][l.from] = l.w
    expect(weights).toEqual(old.net.weights)
    expect([now.life, now.cue]).toEqual([old.result.life, old.result.cue])
  }, 30000)

  it('can be passed by hand-wired loops at every delay, and not without them', () => {
    const web = wiredWeb(1, CELLS)
    for (const delay of DELAYS) expect(delayedChoice(web, 1, delay).score).toBeGreaterThan(0.95)
    expect(Math.abs(delayedChoice(cut(web), 1, 5).score)).toBeLessThan(0.02)
    expect(Math.abs(delayedChoice(web, 1, 5, 'cleared').score)).toBeLessThan(0.02)
    expect(delayedChoice(web, 1, 5, 'lit').score).toBeGreaterThan(0.95)
    expect(switchedCue(web, 1).first).toBeGreaterThan(0.95)
  })

  it('leaves the links to the outputs alone when it cuts the others', () => {
    const web = wiredWeb(2, 100)
    const bare = cut(web)
    expect(bare.into.slice(0, 100).flat()).toHaveLength(0)
    expect(bare.into.slice(100).flat()).toEqual(web.into.slice(100).flat())
    expect(web.into.slice(0, 100).flat()).toHaveLength(500)
  })

  it('keeps both lists of links the same when links are dropped and grown', () => {
    const web = makeWeb(1, 100)
    const random = seededRandom(5)
    link(web, 3, 4, 0.41)
    for (let i = 0; i < 400; i++) rewireWeb(web, 0, 0.8, random)
    const all = web.into.flat()
    expect(all.length).toBeGreaterThan(20)
    expect(new Set(web.outOf.flat())).toEqual(new Set(all))
    expect(all.some((l) => l.from === 3 && l.to === 4 && l.w === 0.41)).toBe(false)
  })

  it('replays a recorded network exactly', () => {
    const [now, stored] = [runScale(7001, 24), of(24)[0]]
    expect(Object.keys(now)).toEqual(Object.keys(stored))
    const [a, b] = [numbers(now), numbers(stored)]
    expect(a).toHaveLength(b.length)
    a.forEach((v, i) => expect(Math.abs(v - b[i])).toBeLessThan(0.0000051))
  }, 30000)

  it('reports what the raw data give', () => {
    expect(SIZES.map((n) => new Set(of(n).map((r) => r.seed)).size)).toEqual([200, 100, 40])
    for (const row of RECORDED_SCALE) {
      const rows = of(row.cells)
      expect(rows).toHaveLength(row.lives)
      DELAYS.forEach((d, i) => expect(mean(rows.map((r) => r.delays[d].score))).toBeCloseTo(row.delays[i], 2))
      for (const key of ['cut', 'lit'] as const) expect(mean(rows.map((r) => r[key].score))).toBeCloseTo(row[key], 2)
      for (const key of ['latest', 'first'] as const) expect(mean(rows.map((r) => r.switched[key]))).toBeCloseTo(row[key], 2)
    }
    const held = mealGap(of(24).map((r) => [r.delays[5].score, r.cut.score]))
    expect([held.low, held.high].map((v) => v.toFixed(3))).toEqual(['0.052', '0.090'])
    const small = new Map(of(24).map((r) => [r.seed, r.delays[5].score]))
    for (const n of [100, 1000]) expect(mealGap(of(n).map((r) => [r.delays[5].score, small.get(r.seed)!])).high).toBeLessThan(0)
  })
})
