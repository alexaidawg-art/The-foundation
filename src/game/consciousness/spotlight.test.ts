import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  CHANGE, createLiveSpotlight, difference, features, LIFE, makeScene, moveSpotlight, OBEDIENT, runSpotlight, spotlightExperiment, steer,
  summarizeSpotlight, tickSpotlight, VERSIONS, WORLD, type SpotlightResult, type Trace,
} from './spotlight'
import { RECORDED_SPOTLIGHT } from './spotlightTrial'

const load = (name: string) => JSON.parse(readFileSync(`docs/data/${name}.json`, 'utf8')) as SpotlightResult[]
const trial = load('hc14-spotlight')
const followUp = load('hc14-follow-up')
const rounded = (r: SpotlightResult) => Object.fromEntries(Object.entries(r).map(([k, v]) => [k, typeof v === 'number' ? Number(v.toFixed(5)) : v]))

describe('HC-14 spotlight', () => {
  it('gives every version of a seed the same target and flashes', () => {
    const seen = (version: 'schema' | 'reflex') => {
      const trace: Trace[] = []
      runSpotlight(5, version, { length: 300, trace: (t) => trace.push(t) })
      return trace.map((t) => [t.target, t.flash])
    }
    expect(seen('schema')).toEqual(seen('reflex'))
  })

  it('moves only part of the way, is dragged by flashes, and changes halfway', () => {
    const calm = { target: 0, flash: 0, at: 0 }
    expect(moveSpotlight(0, 1, calm, 0, 0)).toBeCloseTo(WORLD.follow[0])
    expect(moveSpotlight(0, 1, calm, CHANGE, 0)).toBeCloseTo(WORLD.follow[1])
    expect(moveSpotlight(0, 0, { target: 0, flash: 1, at: -1 }, 0, 0)).toBeCloseTo(-WORLD.pull[0])
  })

  it('starts by assuming that commands are obeyed', () => {
    for (const m of makeScene(3, 50)) expect(steer([...OBEDIENT], 0.4, m)).toBeCloseTo(m.target)
  })

  it('lets a rival express the same commands as the model when nothing is delayed', () => {
    const w = [0.7, 0.3, 0.4, -0.4, 0.05]
    for (const m of makeScene(4, 200)) {
      const x = [m.target, 0.2, m.flash * m.at, m.flash * 0.2, 1]
      const rival = [1 / w[1], -w[0] / w[1], -w[2] / w[1], -w[3] / w[1], -w[4] / w[1]]
      const command = rival.reduce((sum, v, i) => sum + v * x[i], 0)
      if (Math.abs(command) < WORLD.reach) expect(steer(w, 0.2, m)).toBeCloseTo(command)
    }
    expect(features(1, 2, { target: 0, flash: 1, at: 3 })).toEqual([1, 2, 3, 1, 1])
  })

  it('never lets a version see a report before it arrives', () => {
    // Until the first report is in, the model can only assume that each command was obeyed, wherever the spotlight really went.
    const trace: Trace[] = []
    runSpotlight(9, 'schema', { length: 20, trace: (t) => trace.push(t) })
    for (let t = 1; t <= 4; t++) expect(trace[t].believed).toBeCloseTo(trace[t - 1].target)
    expect(trace.slice(1, 5).some((t) => Math.abs(t.believed - t.spotlight) > 0.01)).toBe(true)
  })

  it('replays recorded lives exactly', () => {
    for (const version of VERSIONS) expect(rounded(runSpotlight(1001, version))).toEqual(trial.find((r) => r.seed === 1001 && r.version === version && r.delay === 4))
    for (const version of ['direct', 'reflex'] as const) expect(rounded(runSpotlight(2001, version, { delay: 8 }))).toEqual(followUp.find((r) => r.seed === 2001 && r.version === version && r.delay === 8))
  })

  it('reports what the raw data give', () => {
    expect(trial).toHaveLength(200 * (VERSIONS.length + 2 * 4))
    expect(followUp).toHaveLength(200 * 3 * 3)
    for (const [data, rows] of [[trial, RECORDED_SPOTLIGHT.trial], [followUp, RECORDED_SPOTLIGHT.followUp]] as const) {
      const got = summarizeSpotlight(data)
      expect(got).toHaveLength(rows.length)
      got.forEach((r, i) => {
        expect([r.version, r.delay, r.seeds]).toEqual([rows[i].version, rows[i].delay, rows[i].seeds])
        for (const key of ['whole', 'before', 'end'] as const) expect(Math.abs(r[key] - rows[i][key])).toBeLessThan(0.00051)
      })
    }
    const main = difference(trial, 'schema', 'reflex')
    expect(main.mean).toBeCloseTo(0.129, 3)
    expect(main.low).toBeGreaterThan(0.02)
    expect(difference(followUp, 'schema', 'direct', 0).low).toBeGreaterThan(0.02)
  })

  it('runs in the chamber, plays one life after another, and compares versions on demand', () => {
    const live = createLiveSpotlight(4294967295, 'schema', 400)
    for (let i = 0; i < 60 * 11; i++) tickSpotlight(live, 1 / 60)
    expect(live.seed).toBe(0)
    expect(live.trace).toHaveLength(LIFE)
    const work = spotlightExperiment(1, 1)
    let step = work.next()
    while (!step.done) step = work.next()
    expect(step.value.map((r) => r.version)).toEqual([...VERSIONS, 'direct'])
  })
})
