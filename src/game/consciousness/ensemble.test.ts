import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { isHeldBack } from './chorus'
import { BUILDS, ENSEMBLE_CONDITIONS, makeEnsemble, makeEnsembleBrain, runEnsemble, type Build, type EnsembleResult, type Surroundings } from './ensemble'
import { RECORDED_ENSEMBLE } from './ensembleTrial'
import { live } from './gatekeeper'

const data = JSON.parse(readFileSync('docs/data/hc23-ensemble.json', 'utf8')) as EnsembleResult[]
const SAME: Partial<Record<Build, Build>> = { '010': '000', '011': '001' }
const of = (around: Surroundings, build: Build) => data.filter((r) => r.around === around && r.build === ((around === 'noisy' && SAME[build]) || build)).map((r) => r.worth)
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
/** Interval for a sum of conditions with signs, paired by seed. */
const mix = (around: Surroundings, terms: [Build, number][]) => mealGap(of(around, '000').map((_, i) => [terms.reduce((sum, [b, sign]) => sum + sign * of(around, b)[i], 0), 0]))

describe('HC-23 ensemble', () => {
  it('gives both kinds of creature about as many weights', () => {
    expect(makeEnsembleBrain(1, '111').layer.weights).toBe(1905)
    expect(makeEnsembleBrain(1, '110').layer.weights).toBe(1880)
  })

  it('lets the hunch speak only while neither report is trusted, and then only through the directions', () => {
    for (const around of ['quiet', 'noisy'] as const) {
      const self = makeEnsemble(1, '111', around)
      let spoken = 0
      for (let t = 0; t < 20000; t++) {
        const before = self.hunches
        live(self.gate, true)
        const { x, world } = self.gate
        expect(self.hunches - before).toBe(Number(x[27] < 0.5 && x[28] < 0.5))
        if (self.hunches === before) continue
        spoken++
        const way = [1, Number(self.goal!.x < world.me.x), Number(self.goal!.x > world.me.x), Number(self.goal!.y < world.me.y), Number(self.goal!.y > world.me.y)]
        expect([...x.slice(0, 5)]).toEqual(way)
        expect([...x.slice(5, 10)]).toEqual(way)
      }
      expect(spoken).toBeGreaterThan(100)
    }
  })

  it('never lets it speak among phantoms without a filter, so those creatures need no run of their own', () => {
    for (const [hunch, none] of [['010', '000'], ['011', '001']] as const) {
      const [a, b] = [runEnsemble(5, hunch, 'noisy', 3000), runEnsemble(5, none, 'noisy', 3000)]
      expect(a.hunches).toBe(0)
      expect(a.worth).toBe(b.worth)
    }
  })

  it('tests only in held-back rooms', () => {
    const self = makeEnsemble(3, '111', 'noisy', undefined, true)
    for (let t = 0; t < 3000; t++) {
      live(self.gate, false)
      expect(isHeldBack(self.gate.world.sites)).toBe(true)
    }
  })
})

describe('HC-23 ensemble, the recorded trial', () => {
  it('is complete and matches the table in the chamber', () => {
    expect(data).toHaveLength(48 * ENSEMBLE_CONDITIONS.length)
    expect(new Set(data.map((r) => `${r.seed} ${r.around} ${r.build}`)).size).toBe(data.length)
    expect(RECORDED_ENSEMBLE.map((r) => r.build)).toEqual([...BUILDS])
    for (const r of RECORDED_ENSEMBLE) for (const around of ['quiet', 'noisy'] as const) {
      expect(of(around, r.build)).toHaveLength(48)
      expect(mean(of(around, r.build))).toBeCloseTo(r.worth[around], 3)
    }
  })

  it('shows more than the sum of its parts among phantoms, and no detected excess in quiet', () => {
    const extra: [Build, number][] = [['111', 1], ['100', -1], ['010', -1], ['001', -1], ['000', 2]]
    expect(mix('noisy', extra).low).toBeGreaterThan(0.4)
    expect(mix('quiet', extra).low).toBeLessThan(0)
    expect(mix('quiet', extra).high).toBeGreaterThan(0)
    expect(mix('noisy', [['101', 1], ['001', -1], ['100', -1], ['000', 1]]).low).toBeGreaterThan(0.2)
  })

  it('shows that no part is spare among phantoms, and that the fourth main question stays open', () => {
    for (const b of ['011', '101', '110'] as const) expect(mix('noisy', [['111', 1], [b, -1]]).low).toBeGreaterThan(0.1)
    const both = mix('noisy', [['111', 1], ['101', -1], ['110', -1], ['100', 1]])
    expect(both.low).toBeLessThan(0)
    expect(both.high).toBeGreaterThan(0)
  })

  it('replays a recorded life', () => {
    const r = data.find((d) => d.seed === 22001 && d.around === 'noisy' && d.build === '111')!
    const again = runEnsemble(22001, '111', 'noisy')
    expect(again.worth).toBeCloseTo(r.worth, 4)
    expect(again.cut!.filter.worth).toBeCloseTo(r.cut!.filter.worth, 4)
  }, 60000)
})
