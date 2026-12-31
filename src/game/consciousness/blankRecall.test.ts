import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CELLS, finish } from './blank'
import { mealGap } from './blankHidden'
import { ARM, GROWTH, HELD, RECALL_ARMS, recallLife, shuffleLoops, sight, testRecall, walk, wiredRecall, type RecallResult } from './blankRecall'
import { RECORDED_LESIONS, RECORDED_RECALL } from './blankTrial'
import { seededRandom } from './random'

const data = JSON.parse(readFileSync('docs/data/hc15-recall.json', 'utf8')) as RecallResult[]
const of = (arm: string) => data.filter((r) => r.arm === arm).sort((a, b) => a.seed - b.seed)
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const round = (v: unknown): unknown => (typeof v === 'number' ? Number(v.toFixed(5)) : Array.isArray(v) ? v.map(round)
  : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, round(x)])) : v)

describe('HC-15 grown recall', () => {
  it('keeps the body inside four corridors', () => {
    expect(walk({ corridor: 0, steps: 0 }, 3)).toEqual({ corridor: 3, steps: 1 })
    expect(walk({ corridor: 3, steps: 2 }, 0)).toEqual({ corridor: 3, steps: 2 })
    expect(walk({ corridor: 3, steps: 2 }, 1)).toEqual({ corridor: 3, steps: 1 })
    expect(walk({ corridor: 3, steps: ARM }, 3).steps).toBe(ARM)
  })

  it('shows the food from the middle, ahead, behind and from a side corridor', () => {
    expect(sight(1, { corridor: 0, steps: 0 })).toEqual([0, 1, 0, 0])
    expect(sight(1, { corridor: 1, steps: 3 })).toEqual([0, 0.5, 0, 0])
    expect(sight(1, { corridor: 3, steps: 3 })).toEqual([0, 1.5, 0, 0])
    expect(sight(1, { corridor: 0, steps: 3 })).toEqual([0, 1, 0.5, 0])
  })

  it('can be solved by hand-wired loops, and not without them', () => {
    expect(mean(testRecall(1, wiredRecall(1)))).toBeCloseTo(1)
    expect(mean(testRecall(1, wiredRecall(1, false)))).toBe(0)
    expect(mean(testRecall(1, wiredRecall(1), { lesion: 'cut' }))).toBe(0)
    expect(mean(testRecall(1, wiredRecall(1), { lesion: 'cleared' }))).toBe(0)
  })

  it('gives nothing to a network that walks the same way whatever the cue', () => {
    const net = wiredRecall(1)
    // Every cell now drives the output that used to belong to the first sense.
    const row = net.weights.findIndex((w, j) => j >= CELLS && w[0] > 0)
    for (let j = CELLS; j < net.weights.length; j++) net.weights[j].fill(j === row ? 1.2 : 0)
    const scores = testRecall(1, net)
    expect(scores[0]).toBeCloseTo(0)
    expect(mean(scores)).toBeCloseTo(0)
  })

  it('shuffles links between cells without changing their strengths or the outputs', () => {
    const net = wiredRecall(2)
    const strengths = () => net.weights.slice(0, CELLS).flat().filter(Boolean).sort()
    const [before, outputs] = [strengths(), JSON.stringify(net.weights.slice(CELLS))]
    shuffleLoops(net, seededRandom(3))
    expect(strengths()).toEqual(before)
    expect(JSON.stringify(net.weights.slice(CELLS))).toBe(outputs)
    net.weights.slice(0, CELLS).forEach((w, j) => expect(w[j]).toBe(0))
  })

  it('replays recorded lives exactly, and never grows links the version cannot have', () => {
    const { result, pace, net } = finish(recallLife(6001, 'full'))
    expect(round(result)).toEqual(of('full')[0])
    for (let i = 0; i < CELLS; i++) expect(net.weights.filter((row) => row[i] > 0).length).toBeLessThanOrEqual(GROWTH.outOf)
    const outputs = finish(recallLife(6001, 'noLoops', pace))
    expect(round(outputs.result)).toEqual(of('noLoops')[0])
    expect(outputs.net.weights.slice(0, CELLS).flat().every((w) => w === 0)).toBe(true)
  }, 30000)

  it('reports what the raw data give', () => {
    expect(data).toHaveLength(600)
    for (const arm of RECALL_ARMS) expect(new Set(of(arm).map((r) => r.seed)).size).toBe(100)
    for (const row of RECORDED_RECALL) {
      expect(mean(of(row.arm).map((r) => r.score))).toBeCloseTo(row.score, 2)
      expect(of(row.arm).filter((r) => Math.max(...r.corridors) >= HELD)).toHaveLength(row.held)
    }
    for (const [lesion, score] of Object.entries(RECORDED_LESIONS)) {
      expect(mean(of('full').map((r) => r.lesions[lesion as keyof typeof r.lesions]!))).toBeCloseTo(score, 2)
    }
    const gap = (other: string) => mealGap(of('full').map((r, i) => [r.score, of(other)[i].score]))
    expect(gap('noLoops').mean).toBeCloseTo(0.068, 2)
    expect(gap('noLoops').low).toBeCloseTo(0.045, 2)
    expect(gap('noDrive').low).toBeLessThan(0)
  })
})
