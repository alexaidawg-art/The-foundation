import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { check, CONDITIONS, exam, makeMind, runFilter, school, step, weights, type FilterResult, type Gate, type Kind, type Score } from './filter'
import { createLiveFilter, setGate, tickFilter, weightOnReal } from './filterLive'
import { RECORDED_FILTER } from './filterTrial'

const data = JSON.parse(readFileSync('docs/data/hc20-filter.json', 'utf8')) as FilterResult[]
const mute = JSON.parse(readFileSync('docs/data/hc20-mute.json', 'utf8')) as { seed: number; all: Score; known: Score; unknown: Score }[]
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const of = (extra: number, kind: Kind, gate: Gate) => data.filter((r) => r.extra === extra && r.kind === kind && r.gate === gate)
const worth = (...c: [number, Kind, Gate]) => of(...c).map((r) => r.worth)
const versus = (a: number[], b: number[]) => mealGap(a.map((v, i) => [v, b[i]]))

describe('HC-20 processes', () => {
  it('truthful ones only report real places, and made-up ones do not look', () => {
    const honest = makeMind(1, 5, 'truthful', 'open')
    for (let t = 0; t < 2000; t++) {
      step(honest, false)
      for (const r of honest.reporters.slice(3)) r.claims.forEach((c, i) => { if (c) expect(c).toEqual(honest.world.sites[i]) })
    }
    const liar = makeMind(1, 5, 'phantom', 'open')
    let hits = 0
    for (let t = 0; t < 4000; t++) {
      step(liar, false)
      const [c] = liar.reporters[4].claims
      hits += Number(c!.x === liar.world.sites[0].x && c!.y === liar.world.sites[0].y)
    }
    expect(hits / 4000).toBeLessThan(0.05)
  })

  it('earns trust only by what is found, and finds the made-up ones', () => {
    const mind = makeMind(2, 10, 'phantom', 'trust')
    expect(new Set(weights(mind)).size).toBe(1)
    let real = 0
    let fake = 0
    for (let t = 0; t < 5000; t++) {
      step(mind, true)
      const w = weights(mind)
      real += mean(w.slice(0, 2))
      fake += mean(w.slice(3))
    }
    expect(real).toBeGreaterThan(3 * fake)
  })

  it('judges a claim by an empty place or a find, and not after a reset', () => {
    const mind = makeMind(5, 2, 'phantom', 'trust')
    const { world, right, wrong, reporters } = mind
    const [here, there] = [{ x: 1, y: 1 }, { x: 5, y: 5 }]
    const claims = () => { reporters.forEach((r, n) => { r.claims = [n === 3 ? here : n === 4 ? there : null, null] }) }
    const score = () => [right[3], wrong[3], right[4], wrong[4]]
    claims()
    world.me = here
    world.trip = 3
    check(mind, -1)
    expect(score()).toEqual([0, 1, 0, 0])
    world.found = [there, null]
    check(mind, 0)
    expect(score()).toEqual([0, 1.9, 1, 0])
    world.trip = 0
    check(mind, -1)
    expect(score()).toEqual([0, 1.9, 1, 0])
    expect([right[0], wrong[0]]).toEqual([0, 0])
  })

  it('still passes on a direction when only distrusted processes report', () => {
    const mind = makeMind(5, 2, 'phantom', 'trust')
    mind.wrong.fill(1000)
    mind.world.found = [null, null]
    for (let t = 0; t < 200; t++) {
      step(mind, false)
      if (mind.reporters.slice(0, 3).every((r) => !r.claims[0])) return expect(mind.x[0]).toBeCloseTo(1)
    }
    throw new Error('no such moment')
  })

  it('gives the wrong processes the same weights when swapped', () => {
    const mind = makeMind(3, 5, 'phantom', 'trust')
    for (let t = 0; t < 800; t++) step(mind, true)
    const trust = weights(mind)
    mind.gate = 'swapped'
    expect(weights(mind)).not.toEqual(trust)
    expect([...weights(mind)].sort()).toEqual([...trust].sort())
  })

  it('sees the same inputs in number, whatever the company', () => {
    expect(makeMind(1, 20, 'static', 'open').x).toHaveLength(makeMind(1, 0, 'truthful', 'open').x.length)
  })
})

describe('HC-20 records', () => {
  it('replay exactly', () => {
    for (const [kind, gate] of [['phantom', 'open'], ['phantom', 'trust'], ['static', 'swapped'], ['truthful', 'open']] as const) {
      const [now, then] = [runFilter(12001, 20, kind, gate), of(20, kind, gate)[0]]
      expect(now.worth).toBeCloseTo(then.worth, 3)
      expect(now.followed).toBeCloseTo(then.followed, 3)
      if (then.opened) expect(now.opened!.worth).toBeCloseTo(then.opened.worth, 3)
    }
    const layer = school(12001, 20, 'phantom', 'trust')
    expect(exam(12001, 20, 'phantom', 'trust', layer, 'known').worth).toBeCloseTo(mute[0].known.worth, 3)
  }, 40000)

  it('give the numbers and intervals reported', () => {
    expect(data).toHaveLength(CONDITIONS.length * 40)
    const named: [string, Kind, Gate][] = [['Truthful, filter open', 'truthful', 'open'], ['Phantoms, filter open', 'phantom', 'open'], ['Phantoms, trust', 'phantom', 'trust'], ['Phantoms, trust swapped', 'phantom', 'swapped'], ['Static, trust', 'static', 'trust']]
    for (const [label, kind, gate] of named) [5, 10, 20].forEach((n, i) => expect(mean(worth(n, kind, gate))).toBeCloseTo(RECORDED_FILTER.scores.find((r) => r.label === label)!.worth[i + 1]!, 2))
    const none = worth(0, 'truthful', 'open')
    const [open, trust] = [worth(20, 'phantom', 'open'), worth(20, 'phantom', 'trust')]
    const opened = of(20, 'phantom', 'trust').map((r) => r.opened!)
    expect(versus(worth(20, 'truthful', 'open'), none).low).toBeGreaterThan(0)
    expect(versus(open, none).high).toBeLessThan(0)
    expect(versus(trust, worth(0, 'truthful', 'trust').map((v, i) => (v + open[i]) / 2)).low).toBeGreaterThan(0)
    expect(versus(trust, worth(20, 'phantom', 'swapped')).low).toBeGreaterThan(0)
    expect(versus(opened.map((r) => r.worth), trust).high).toBeLessThan(0)
    expect(mean(opened.map((r) => r.followed))).toBeCloseTo(RECORDED_FILTER.followed[1].share, 2)
    expect(versus(mute.map((r) => r.known.worth), mute.map((r) => r.all.worth)).high).toBeLessThan(0)
  })
})

describe('HC-20 chamber', () => {
  it('changes the filter at once, without a new life', () => {
    const live = createLiveFilter(4, 20, 'phantom', 'trust', 1000)
    // The processes trade channels every 1,000 moments. Just after that, trust sits with the wrong ones and has to be earned again.
    const late: number[] = []
    const early: number[] = []
    while (live.mind.moment < 8000) {
      tickFilter(live, 0.001001)
      const into = live.mind.moment % 1000
      if (live.mind.moment > 1000) (into < 20 ? early : into > 500 ? late : []).push(weightOnReal(live))
    }
    expect(mean(late)).toBeGreaterThan(0.5)
    expect(mean(early)).toBeLessThan(mean(late) / 2)
    const { mind } = live
    const after = setGate(live, 'open')
    expect(weightOnReal(after)).toBeCloseTo(3 / 23)
    expect(after.mind).toBe(mind)
  })
})
