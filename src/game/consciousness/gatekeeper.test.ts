import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { isHeldBack } from './chorus'
import { COMPANIES, GATE_CONDITIONS, Judge, KEEPERS, live, makeGate, runGate, type Company, type GateResult, type Keeper } from './gatekeeper'
import { RECORDED_GATE } from './gatekeeperTrial'
import { seededRandom } from './random'

const data = JSON.parse(readFileSync('docs/data/hc20-gatekeeper.json', 'utf8')) as GateResult[]
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const of = (company: Company, keeper: Keeper) => data.filter((r) => r.company === company && r.keeper === keeper).map((r) => r.worth)
const minus = (a: number[], b: number[]) => a.map((v, i) => v - b[i])
const gap = (a: number[], b = a.map(() => 0)) => mealGap(a.map((v, i) => [v, b[i]]))

describe('HC-20 gatekeeper', () => {
  it('has less to say when only distrusted processes report, unlike the relative filter', () => {
    const seen = (keeper: Keeper) => {
      const gate = makeGate(5, 'phantom', keeper)
      for (let t = 0; t < 400; t++) {
        gate.wrong.fill(1000)
        gate.right.fill(0)
        live(gate, false)
      }
      return [gate.x[0], gate.x[27]]
    }
    expect(seen('relative').map((v) => Math.round(v * 100))).toEqual([100, 100])
    expect(Math.max(...seen('abstain'))).toBeLessThan(0.01)
    expect(seen('told')[0]).toBeCloseTo(1)
    expect(seen('told')[1]).toBeLessThan(0.01)
  })

  it('lets matched company report only made-up places, exactly when a truthful process would report', () => {
    const gate = makeGate(6, 'matched', 'open')
    let [reports, right] = [0, 0]
    for (let t = 0; t < 3000; t++) {
      live(gate, false)
      for (const v of gate.voices.slice(3)) v.claims.forEach((c, i) => {
        // `hidden` is what a truthful process would report, by the same rule and the same glimpses.
        expect(Boolean(c)).toBe(Boolean(v.hidden[i]))
        if (!c) return
        expect(v.hidden[i]).toEqual(gate.world.sites[i])
        reports++
        right += Number(c.x === gate.world.sites[i].x && c.y === gate.world.sites[i].y)
      })
    }
    expect(reports).toBeGreaterThan(1000)
    expect(right / reports).toBeLessThan(0.1)
  })

  it('leaves out the presence of neutral company as well as its direction', () => {
    const [phantom, neutral] = (['phantom', 'neutral'] as const).map((c) => makeGate(1, c, 'relative'))
    expect(neutral.voices.map((v) => v.claims)).toEqual(phantom.voices.map((v) => v.claims))
    expect([phantom.x[0], phantom.x[5]].map((v) => Math.round(v * 100))).toEqual([100, 100])
    expect([...neutral.x.slice(0, 10)].some(Boolean)).toBe(false)
    expect([neutral.x[27], neutral.x[28]]).toEqual([1, 1])
  })

  it('keeps test rooms out of learning, and lets the choir agree', () => {
    for (const heldBack of [false, true]) {
      const gate = makeGate(7, 'choir', 'learned', undefined, heldBack)
      for (let t = 0; t < 3000; t++) {
        live(gate, true)
        expect(isHeldBack(gate.world.sites)).toBe(heldBack)
        expect(new Set(gate.voices.slice(3).map((v) => JSON.stringify(v.claims))).size).toBe(1)
      }
    }
  })

  it('learns from checks which records to believe', () => {
    const judge = new Judge(seededRandom(1))
    for (let i = 0; i < 4000; i++) judge.learn(i % 2 ? [1, 2, 0, 0, 0] : [1, 0, 2, 0, 0], i % 2 === 1)
    expect(judge.guess([1, 2, 0, 0, 0])).toBeGreaterThan(0.9)
    expect(judge.guess([1, 0, 2, 0, 0])).toBeLessThan(0.1)
  })
})

describe('HC-20 gatekeeper, the recorded trial', () => {
  it('is complete and matches the summary shown in the chamber', () => {
    expect(data).toHaveLength(40 * GATE_CONDITIONS.length)
    for (const k of KEEPERS) for (const c of COMPANIES) {
      const v = RECORDED_GATE[k][c]
      if (v === null) expect(of(c, k)).toHaveLength(0)
      else expect(mean(of(c, k))).toBeCloseTo(v, 2)
    }
  })

  it('shows when abstaining helps, and that neutral company does not keep the phantom advantage', () => {
    const advantage = (k: Keeper, c: Company = 'phantom') => minus(of(c, k), of('none', k))
    expect(gap(of('none', 'abstain'), of('none', 'relative')).low).toBeGreaterThan(0.1)
    expect(gap(of('phantom', 'abstain'), of('phantom', 'relative')).high).toBeLessThan(0)
    expect(gap(advantage('relative')).low).toBeGreaterThan(0)
    expect(gap(advantage('relative'), advantage('abstain')).low).toBeGreaterThan(0.3)
    expect(gap(advantage('relative', 'neutral')).high).toBeLessThan(0)
  })

  it('shows that the learned filter works, and is not fooled by agreement', () => {
    const lying = ['phantom', 'matched', 'choir'] as const
    const average = (k: Keeper) => of('none', k).map((_, i) => mean(lying.map((c) => of(c, k)[i])))
    expect(gap(of('phantom', 'learned'), of('phantom', 'coin')).low).toBeGreaterThan(1.2)
    expect(gap(average('learned'), average('abstain')).low).toBeGreaterThan(-0.1)
    expect(gap(of('choir', 'learned'), of('phantom', 'learned')).low).toBeGreaterThan(-0.2)
  })

  it('replays recorded lives', () => {
    for (const [company, keeper] of [['choir', 'learned'], ['none', 'abstain']] as const) {
      const r = data.find((d) => d.seed === 14001 && d.company === company && d.keeper === keeper)!
      expect(runGate(14001, company, keeper).worth).toBeCloseTo(r.worth, 4)
    }
  }, 60000)
})
