import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { isHeldBack, same } from './chorus'
import { FOLLOW_UP, HUNCHES, lost, makeSeeker, runHunch, seek, type Hunch, type HunchResult, type Trip } from './hunch'
import { RECORDED_FOLLOW_UP, RECORDED_HUNCH } from './hunchTrial'

const data = JSON.parse(readFileSync('docs/data/hc20-hunch.json', 'utf8')) as HunchResult[]
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
const later = JSON.parse(readFileSync('docs/data/hc20-hunch-follow-up.json', 'utf8')) as HunchResult[]
const of = (hunch: Hunch, key: keyof Trip, records = data) => records.filter((r) => r.hunch === hunch).map((r) => r[key])
const gap = (a: number[], b: number[]) => mealGap(a.map((v, i) => [v, b[i]]))

describe('HC-20 hunch', () => {
  it('fills the gap only where nothing is reported, and never claims to be sure', () => {
    for (const hunch of HUNCHES) {
      const self = makeSeeker(1, hunch)
      let gaps = 0
      for (let t = 0; t < 3000; t++) {
        seek(self, false)
        const { x, voices } = self.gate
        for (const i of [0, 1]) {
          const known = voices.some((v) => v.claims[i])
          expect(x[27 + i]).toBe(Number(known))
          if (known) continue
          gaps++
          expect(x[5 * i]).toBe(hunch === 'none' || hunch === 'wander' ? 0 : 1)
          if (hunch === 'none' || hunch === 'wander' || hunch === 'presence') expect([...x.slice(5 * i + 1, 5 * i + 5)].some(Boolean)).toBe(false)
        }
      }
      expect(gaps).toBeGreaterThan(100)
    }
  })

  it('keeps a steady hunch until it is reached or the body is put elsewhere', () => {
    const self = makeSeeker(2, 'steady')
    let kept = 0
    for (let t = 0; t < 3000; t++) {
      const goal = self.goal!
      seek(self, false)
      const { me, trip } = self.gate.world
      if (trip !== 0 && !same(goal, me)) {
        expect(self.goal).toBe(goal)
        kept++
      }
    }
    expect(kept).toBeGreaterThan(1000)
  })

  it('surveys with an up-to-date record, also in a new room', () => {
    const self = makeSeeker(4, 'survey')
    const near = (a: number, b: number) => Math.max(Math.abs((a % 7) - (b % 7)), Math.abs(Math.floor(a / 7) - Math.floor(b / 7))) <= 2
    const all = Array.from({ length: 49 }, (_, i) => i)
    let [fresh, rooms] = [0, 0]
    for (let t = 0; t < 6000; t++) {
      const [goal, room] = [self.goal, self.gate.world.sites]
      seek(self, false)
      // `seen` is right by now: it was reset and updated after the move.
      if (self.goal === goal) continue
      fresh++
      rooms += Number(self.gate.world.sites !== room)
      const { me } = self.gate.world
      const gain = all.map((i) => (i === me.y * 7 + me.x ? -1 : all.filter((j) => !self.seen[j] && near(i, j)).length))
      expect(gain[self.goal!.y * 7 + self.goal!.x]).toBe(Math.max(...gain))
    }
    expect(fresh).toBeGreaterThan(100)
    expect(rooms).toBe(40)
  })

  it('gives the late hunch the same moments in which the wanderer moves at random', () => {
    const self = makeSeeker(5, 'late')
    for (let t = 0; t < 3000; t++) {
      seek(self, false)
      const { x, voices } = self.gate
      for (const i of [0, 1]) expect(x[5 * i]).toBe(Number(lost(self.gate) || voices.some((v) => v.claims[i])))
    }
  })

  it('forgets finds in a new room, tests only in held-back rooms, and hunches know nothing of the truth', () => {
    const self = makeSeeker(3, 'steady', undefined, true)
    let [rooms, blank, hits] = [0, 0, 0]
    for (let t = 0; t < 20000; t++) {
      const before = self.gate.world.sites
      seek(self, false)
      const { world } = self.gate
      expect(isHeldBack(world.sites)).toBe(true)
      if (world.sites !== before) {
        rooms++
        expect(world.found).toEqual([null, null])
      }
      if (lost(self.gate)) {
        blank++
        hits += Number(world.sites.some((s) => same(s, self.goal!)))
      }
    }
    expect(rooms).toBe(133)
    expect(blank).toBeGreaterThan(200)
    expect(hits / blank).toBeLessThan(0.15)
  })
})

describe('HC-20 hunch, the recorded trial', () => {
  it('is complete and matches the summary shown in the chamber', () => {
    expect(data).toHaveLength(80 * HUNCHES.length)
    expect(later).toHaveLength(80 * FOLLOW_UP.length)
    for (const [summary, records] of [[RECORDED_HUNCH, data], [RECORDED_FOLLOW_UP, later]] as const) for (const r of summary) {
      expect(mean(of(r.hunch, 'wait', records))).toBeCloseTo(r.wait, 2)
      expect(mean(of(r.hunch, 'views', records))).toBeCloseTo(r.views, 1)
      expect(mean(of(r.hunch, 'worth', records))).toBeCloseTo(r.worth, 3)
    }
  })

  it('shows that a steady direction helps, and searching helps more', () => {
    const steady = of('steady', 'wait')
    expect(gap(of('none', 'wait'), steady).low).toBeGreaterThan(5)
    for (const h of ['presence', 'restless', 'wander'] as const) expect(gap(of(h, 'wait'), steady).low).toBeGreaterThan(1)
    expect(gap(steady, of('search', 'wait')).low).toBeGreaterThan(1)
    expect(gap(of('none', 'wait'), of('presence', 'wait')).low).toBeLessThan(0)
    const without = data.filter((r) => r.hunch === 'steady').map((r) => r.swapped!.none!.wait)
    expect(gap(without, of('none', 'wait')).low).toBeGreaterThan(15)
  })

  it('confirms it with a correct record, and with random moves at the same moments', () => {
    const wait = (h: Hunch) => of(h, 'wait', later)
    expect(gap(wait('search'), wait('survey')).low).toBeGreaterThan(0)
    expect(gap(wait('wander'), wait('late')).low).toBeGreaterThan(3)
    expect(gap(wait('steady'), wait('survey')).low).toBeGreaterThan(1)
    expect(gap(wait('steady'), wait('late')).low).toBeGreaterThan(0)
  })

  it('replays recorded lives', () => {
    for (const [seed, hunch] of [[15001, 'search'], [15001, 'wander'], [16001, 'survey'], [16001, 'late']] as const) {
      const r = [...data, ...later].find((d) => d.seed === seed && d.hunch === hunch)!
      const again = runHunch(seed, hunch)
      expect(again.wait).toBeCloseTo(r.wait, 3)
      expect(again.worth).toBeCloseTo(r.worth, 3)
    }
  }, 60000)
})
