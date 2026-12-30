import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { look, makeBody, makeNet } from './blank'
import {
  ARMS, LEARNED, paired, progress, runSignalLife, SETTINGS, summarizeSignal, testInNewRooms, testNet, testRandom, testWired, type SignalResult,
} from './blankSignal'
import { RECORDED_SIGNAL } from './blankTrial'

const recorded = JSON.parse(readFileSync('docs/data/hc15-signal.json', 'utf8')) as SignalResult[]
const rounded = (r: SignalResult) => ({ ...r, strength: Number(r.strength.toFixed(4)) })
const find = (seed: number, arm: string, setting = 'base') => recorded.find((r) => r.seed === seed && r.arm === arm && r.setting === setting)

describe('HC-15 second trial', () => {
  it('gives a plain signal that only says whether the food came closer', () => {
    const view = (x: number) => look({ at: [x, 4], food: [7, 4], meals: 0 })
    expect(progress(view(3), view(4))).toBe(1)
    expect(progress(view(4), view(3))).toBe(-1)
    expect(progress(view(3), view(3))).toBe(0)
  })

  it('tests every version in the same new rooms, and never changes the wiring', () => {
    const rooms = (seed: number) => {
      const seen: string[] = []
      testInNewRooms(seed, (v) => { seen.push(v.join()); return null })
      return seen
    }
    expect(rooms(5)).toEqual(rooms(5))
    expect(new Set(rooms(5)).size).toBeGreaterThan(1)
    expect(rooms(5)).not.toEqual(rooms(6))
    const net = makeNet(5)
    net.weights[24 + makeBody(5).indexOf(0)][0] = 1
    const before = JSON.stringify(net.weights)
    testNet(5, net)
    expect(JSON.stringify(net.weights)).toBe(before)
  })

  it('sets a bar that chance does not reach and a wired network passes easily', () => {
    const seeds = Array.from({ length: 60 }, (_, i) => i)
    expect(Math.max(...seeds.map(testRandom))).toBeLessThan(LEARNED / 2)
    expect(Math.min(...seeds.slice(0, 8).map(testWired))).toBeGreaterThan(LEARNED * 2)
  })

  it('replays recorded lives exactly', () => {
    const { result, pace } = runSignalLife(3001, 'memory')
    expect(rounded(result)).toEqual(find(3001, 'memory'))
    for (const arm of ['closer', 'closerNoDrive', 'scrambled'] as const) expect(rounded(runSignalLife(3001, arm, 'base', pace).result)).toEqual(find(3001, arm))
    expect(rounded(runSignalLife(4001, 'closer', 'fastFading').result)).toEqual(find(4001, 'closer', 'fastFading'))
  }, 20000)

  it('holds every planned life once, and reports what the raw data give', () => {
    expect(recorded).toHaveLength(200 * ARMS.length + 40 * 3 * (Object.keys(SETTINGS).length - 1))
    expect(new Set(recorded.map((r) => `${r.seed} ${r.arm} ${r.setting}`)).size).toBe(recorded.length)
    expect(summarizeSignal(recorded)).toEqual(RECORDED_SIGNAL)
  })

  it('compares versions seed by seed', () => {
    const main = paired(recorded, 'memory', 'closer')
    expect([main.onlyA, main.onlyB]).toEqual([31, 57])
    expect(main.p).toBeCloseTo(0.0073, 4)
    expect(main.high).toBeLessThan(0)
    const life = (seed: number, arm: SignalResult['arm'], meals: number): SignalResult => ({ seed, arm, setting: 'base', meals, life: [], strength: 0 })
    const even = paired([life(1, 'memory', 30), life(1, 'closer', 0), life(2, 'memory', 0), life(2, 'closer', 30)], 'memory', 'closer')
    expect(even).toMatchObject({ onlyA: 1, onlyB: 1, p: 1, difference: 0 })
  })
})
