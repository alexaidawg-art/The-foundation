import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { act, isHeldBack, liveOn, startLife, WRONG } from './chorus'
import { DESIGNS, examRoom, FAIR_CONDITIONS, FAIR_LIFE, learningRoom, makeFair, runFair, running, TASKS, type Design, type FairResult, type Task } from './chorusFair'
import { RECORDED_FAIR } from './chorusFairTrial'

const data = JSON.parse(readFileSync('docs/data/hc19-fair.json', 'utf8')) as FairResult[]
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const COMBOS = Array.from({ length: 32 }, (_, n) => n.toString(2).padStart(5, '0'))
const size = (on: string) => [...on].filter((c) => c === '1').length
const table = new Map<string, number[]>()
for (const r of data) {
  const key = [r.task, r.on, r.design, r.source].join()
  table.set(key, [...(table.get(key) ?? []), r.score])
}
const of = (task: Task, on = '11111', design: Design = 'shared', source = true) => table.get([task, source ? running(on) : on, design, source].join())!
/** For each seed, the mean over all chosen combinations of one size. */
const level = (task: Task, n: number, chosen: (on: string) => boolean = () => true) => {
  const all = COMBOS.filter((on) => size(on) === n && chosen(on)).map((on) => of(task, on))
  return all[0].map((_, i) => mean(all.map((v) => v[i])))
}
const minus = (a: number[], b: number[]) => a.map((v, i) => v - b[i])
const gap = (a: number[], b = a.map(() => 0)) => mealGap(a.map((v, i) => [v, b[i]]))

describe('HC-19 fair test, the setup', () => {
  it('without sight, neither memory of glimpses nor the forecast has anything to report', () => {
    const life = startLife(1, makeFair(1, '01111', 'shared'), 500, examRoom(1, 'simple', true))
    for (let t = 0; t < 500; t++) {
      liveOn(life)
      expect([...life.x.slice(0, 25), ...life.x.slice(38, 43)].some(Boolean)).toBe(false)
    }
  })

  it('pays only for the greater need in the choosy task', () => {
    for (const task of TASKS) {
      const world = examRoom(2, task)
      world.me = { x: 2, y: 2 }
      world.sites = [{ x: 3, y: 2 }, { x: 6, y: 6 }]
      world.gust = { x: 0, y: 5, dx: 1, dy: 0 }
      world.needs = [0.5, 0.7]
      const worth = act(world, 2)
      expect(worth).toBeCloseTo(task === 'choosy' ? -WRONG : 0.52)
      expect(world.needs[0]).toBeCloseTo(task === 'choosy' ? 0.52 : 0)
    }
  })

  it('never shows a test room while learning', () => {
    for (const [world, heldBack] of [[learningRoom(3, 'simple'), false], [examRoom(3, 'simple'), true]] as const) {
      const rooms = new Set<string>()
      for (let t = 0; t < 20000; t++) {
        rooms.add(JSON.stringify(world.sites))
        expect(isHeldBack(world.sites)).toBe(heldBack)
        act(world, t % 5)
      }
      expect(rooms.size).toBeGreaterThan(20)
    }
  })

  it('gives the three designs about the same number of weights, and lets the joined one learn', () => {
    const count = (['shared', 'fusion', 'votes'] as const).map((d) => makeFair(1, '11111', d).layer.weights)
    expect(Math.max(...count) / Math.min(...count)).toBeLessThan(1.05)
    const { layer } = makeFair(1, '11111', 'fusion')
    const x = new Float64Array(47).fill(0.5)
    const before = layer.run(x)[2]
    layer.learn(x, 2, 1, 1e-4)
    expect(layer.run(x)[2]).toBeGreaterThan(before)
  })
})

describe('HC-19 fair test, the recorded trial', () => {
  it('is complete and matches the summary shown in the chamber', () => {
    expect(data).toHaveLength(32 * 2 * FAIR_CONDITIONS.length)
    for (const task of TASKS) {
      RECORDED_FAIR.number[task].forEach((v, n) => expect(mean(level(task, n))).toBeCloseTo(v, 2))
      for (const d of DESIGNS) expect(mean(of(task, '11111', d))).toBeCloseTo(RECORDED_FAIR.designs[d][task], 2)
    }
  })

  it('passes the planned test for a jump, which is consistent with dependencies between processes', () => {
    for (const task of TASKS) {
      const extra = (n: number, chosen?: (on: string) => boolean, first = 0) => {
        const [last, before, none] = [level(task, n, chosen), level(task, n - 1, chosen), level(task, first, chosen)]
        return gap(last.map((v, i) => v - before[i] - (before[i] - none[i]) / (n - 1 - first)))
      }
      expect(extra(5).low).toBeGreaterThan(0.1)
      const unlocked = extra(5, (on) => on[0] === '1' && on[3] === '1', 2)
      expect(unlocked.low).toBeLessThan(0)
      expect(unlocked.high).toBeLessThan(0.12)
    }
  })

  it('shows no extra gain at the fifth when counted by processes that can contribute', () => {
    const creatures = [...new Set(COMBOS.map(running))]
    expect(creatures).toHaveLength(20)
    expect(running('01111')).toBe('00110')
    for (const task of TASKS) {
      const levels = [0, 1, 2, 3, 4, 5].map((n) => {
        const all = creatures.filter((on) => size(on) === n).map((on) => of(task, on))
        return all[0].map((_, i) => mean(all.map((v) => v[i])))
      })
      levels.forEach((v, n) => expect(mean(v)).toBeCloseTo(RECORDED_FAIR.contributing[task][n], 2))
      const extra = levels[5].map((v, i) => v - levels[4][i] - (levels[4][i] - levels[0][i]) / 4)
      expect(gap(extra).low).toBeLessThan(0)
      expect(gap(extra).high).toBeLessThan(0.06)
    }
  })

  it('shows what sharing, timing, sight and drive bring', () => {
    const benefit = (t: Task) => minus(of(t), of(t, '11111', 'votes'))
    expect(gap(benefit('choosy'), benefit('simple')).low).toBeGreaterThan(0.4)
    expect(gap(of('choosy', '11111', 'fusion'), of('choosy', '11111', 'votes')).low).toBeGreaterThan(0.5)
    for (const task of TASKS) {
      expect(gap(of(task, '11111', 'beat'), of(task, '11111', 'turns')).high).toBeLessThan(0)
      expect(gap(of(task, '01111'), of(task, '01111', 'shared', false)).high).toBeLessThan(-2)
    }
    expect(gap(of('choosy'), of('choosy', '11101')).low).toBeGreaterThan(0.8)
    expect(gap(of('simple'), of('simple', '11101')).high).toBeLessThan(0.1)
  })

  it('replays recorded lives', () => {
    for (const [task, design] of [['choosy', 'fusion'], ['simple', 'shared']] as const) {
      const r = data.find((d) => d.seed === 13001 && d.task === task && d.design === design && d.on === '11111')!
      expect(runFair(13001, task, '11111', design, true, FAIR_LIFE).score).toBeCloseTo(r.score, 4)
    }
  }, 90000)
})
