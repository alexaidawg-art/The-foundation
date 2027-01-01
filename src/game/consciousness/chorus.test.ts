import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { act, knowing, Layer, liveOn, makeCreature, makeWorld, MODES, perceive, PRACTICE, PROCESSES, report, ROOM, runChorus, runHabit, SENSES, startLife, test as score, type ChorusResult, type HabitResult, type Mode } from './chorus'
import { createLiveChorus, switchProcess, tickChorus, worthLately } from './chorusLive'
import { RECORDED_CHORUS } from './chorusTrial'
import { seededRandom } from './random'

const data = JSON.parse(readFileSync('docs/data/hc19-processes.json', 'utf8')) as { chorus: ChorusResult[]; habit: HabitResult[] }
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const ALL = PROCESSES.map(() => true)
const of = (on: string, mode: Mode = 'together') => data.chorus.filter((r) => r.on === on && r.mode === mode).map((r) => r.score)
const COMBOS = Array.from({ length: 32 }, (_, n) => n.toString(2).padStart(5, '0'))
const size = (on: string) => [...on].filter((c) => c === '1').length

describe('HC-19 creature', () => {
  it('gets worth only for the need it met, and is put down elsewhere', () => {
    const world = makeWorld(seededRandom(1))
    world.me = { x: 2, y: 2 }
    world.sites = [{ x: 3, y: 2 }, { x: 6, y: 6 }]
    world.gust = { x: 0, y: 5, dx: 1, dy: 0 }
    world.needs = [0.5, 0.7]
    expect(act(world, 2)).toBeCloseTo(0.52)
    expect(world.needs[0]).toBe(0)
    expect(world.needs[1]).toBeCloseTo(0.712)
    expect(world.found).toEqual([{ x: 3, y: 2 }, null])
    expect(world.sites).not.toContainEqual(world.me)
  })

  it('foresees the gust, except when it takes a new lane', () => {
    const world = makeWorld(seededRandom(2))
    const out = new Float64Array(SENSES)
    let hits = 0
    for (let i = 0; i < 4000; i++) {
      const { x, y } = world.me
      report(world, 4, out)
      const next = { ...world.gust }
      act(world, 0)
      const straight = world.gust.x === (next.x + next.dx + ROOM) % ROOM && world.gust.y === (next.y + next.dy + ROOM) % ROOM
      if (!straight) continue
      expect(out[38] === 1).toBe(world.gust.x === x && world.gust.y === y)
      hits += out[38]
    }
    expect(hits).toBeGreaterThan(20)
  })

  it('reports nothing for a missing process, and refreshes as its timing says', () => {
    const world = makeWorld(seededRandom(3))
    const none = perceive(makeCreature(1, PROCESSES.map(() => false), 'together'), world, 0)
    expect([...none.slice(0, 43)].some(Boolean)).toBe(false)
    const needs = (mode: Mode) => {
      const creature = makeCreature(1, ALL, mode)
      return Array.from({ length: 10 }, (_, t) => {
        world.needs = [t + 1, 0]
        return perceive(creature, world, t)[35]
      })
    }
    expect(needs('together')).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
    expect(needs('beat')).toEqual([1, 1, 1, 1, 1, 6, 6, 6, 6, 6])
    expect(needs('turns')).toEqual([0, 0, 0, 4, 4, 4, 4, 4, 9, 9])
  })

  it('cuts off reports only: closed off sight still feeds working memory', () => {
    const life = startLife(1, makeCreature(1, [false, true, false, false, false], 'together'))
    let seen = 0
    for (let t = 0; t < 100; t++) {
      liveOn(life)
      expect([...life.x.slice(0, 15)].some(Boolean)).toBe(false)
      seen += Number([...life.x.slice(15, 25)].some(Boolean))
    }
    expect(seen).toBeGreaterThan(20)
  })

  it('has about the same number of weights with private layers', () => {
    const [shared, apart] = (['together', 'apart'] as const).map((m) => makeCreature(1, ALL, m).layer.weights)
    expect(Math.abs(apart / shared - 1)).toBeLessThan(0.02)
  })

  it('learns along the true slope', () => {
    const layer = new Layer(3, [[0, 1], [1, 2]], seededRandom(4))
    const x = Float64Array.from([1, 0.5, -1])
    for (let i = 0; i < 400; i++) layer.learn(x, 1, 0.7 - layer.run(x)[1], 0.1)
    expect(layer.run(x)[1]).toBeCloseTo(0.7, 5)
    expect(layer.run(x)[0]).toBe(0)
  })

  it('leaves room above it: a player who knows everything does better', () => {
    expect(score(1, knowing)).toBeGreaterThan(Math.max(RECORDED_CHORUS.modes.together, RECORDED_CHORUS.modes.apart))
  })
})

describe('HC-19 records', () => {
  it('replay exactly', () => {
    for (const mode of MODES) expect(runChorus(11001, '11111', mode).score).toBeCloseTo(data.chorus.find((r) => r.seed === 11001 && r.on === '11111' && r.mode === mode)!.score, 3)
  }, 40000)

  it('replay the habit exactly', () => {
    const [now, stored] = [runHabit(11001, undefined, PRACTICE.slice(0, 3)), data.habit[0]]
    now.whole.forEach((v, i) => expect(v).toBeCloseTo(stored.whole[i], 3))
    now.cut.forEach((r, i) => {
      expect(r.home).toBeCloseTo(stored.cut[i].home, 3)
      expect(r.away).toBeCloseTo(stored.cut[i].away, 3)
    })
  }, 40000)

  it('give the numbers and intervals reported', () => {
    expect(data.chorus).toHaveLength(35 * 40)
    const level = (k: number) => {
      const rows = COMBOS.filter((o) => size(o) === k).map((o) => of(o))
      return rows[0].map((_, i) => mean(rows.map((r) => r[i])))
    }
    const levels = [0, 1, 2, 3, 4, 5].map(level)
    levels.forEach((l, k) => expect(mean(l)).toBeCloseTo(RECORDED_CHORUS.number[k], 2))
    for (const m of MODES) expect(mean(of('11111', m))).toBeCloseTo(RECORDED_CHORUS.modes[m], 2)
    PRACTICE.forEach((_, i) => expect(mean(data.habit.map((h) => h.cut[i].home))).toBeCloseTo(RECORDED_CHORUS.habit[i].home, 2))
    expect(mealGap(levels[5].map((v, i) => [v - levels[4][i], (levels[4][i] - levels[0][i]) / 4])).high).toBeLessThan(0)
    expect(mealGap(of('11111', 'beat').map((v, i) => [v, of('11111', 'turns')[i]])).high).toBeLessThan(0)
    expect(mealGap(of('11111').map((v, i) => [v, of('11111', 'apart')[i]])).high).toBeLessThan(0)
    const away = mealGap(data.habit.map((h) => [h.cut[4].away, h.cut[0].away]))
    expect([away.low > 0, away.high < 0.3]).toEqual([true, true])
    expect(mealGap(data.habit.map((h) => [h.cut[4].home - h.cut[0].home, (h.whole[0] - h.cut[0].home) / 2])).low).toBeGreaterThan(0)
  })
})

describe('HC-19 chamber', () => {
  it('lives the same life as the experiment', () => {
    const live = createLiveChorus(5, 'together', ALL, 1000)
    const life = startLife(5, makeCreature(5, ALL, 'together'))
    let sum = 0
    for (let i = 0; i < 180; i++) tickChorus(live, 1 / 60)
    while (life.moment < live.life.moment) {
      const worth = liveOn(life)
      if (life.moment > live.life.moment - 1000) sum += worth
    }
    expect(live.life.moment).toBeGreaterThan(2900)
    expect(live.life.x).toEqual(life.x)
    expect(worthLately(live)).toBeCloseTo(sum / 10, 6)
  })

  it('silences a process at once when it is switched off', () => {
    const live = createLiveChorus(6, 'together', ALL, 1000)
    tickChorus(live, 1)
    switchProcess(live, 3)
    tickChorus(live, 0.1)
    expect([...live.life.x.slice(35, 38)]).toEqual([0, 0, 0])
  })
})
