import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { disguise, makeBrain, makeTrial, train, verdict } from './instrument'
import { blocks, group, INSTRUMENTS, separate, store, STORAGES, type Round2 } from './instrument2'
import { seededRandom } from './random'

const random = seededRandom(7)
const trials = Array.from({ length: 12 }, () => makeTrial(random).x)
const shared = train(makeBrain(3, 'shared', 'own', 8), 3, 60)
const apart = train(makeBrain(3, 'private', 'outside', 8), 3, 60)
const outputs = (r: { heads: number[][]; bet: number }) => [...r.heads.flat(), r.bet]
const holding = (units: number, which: number[], from: number[]) => { const hold = new Array<number | undefined>(units); for (const u of which) hold[u] = from[u]; return hold }

describe('The Instrument, round two', () => {
  it('stores signals in other ways without changing what the network does', () => {
    for (const b of [shared, apart]) for (const storage of STORAGES.filter((s) => s !== 'noisy')) {
      const s = store(b, storage, 3)
      for (const x of trials) outputs(s.run(x)).forEach((v, i) => expect(v).toBeCloseTo(outputs(disguise(b, 3).run(x))[i], 9))
    }
  })

  it('no single unit matters when there are three copies', () => {
    for (const storage of ['copies', 'flipped', 'turned'] as const) {
      const s = store(shared, storage, 3)
      const [x, y] = trials
      const from = s.run(y).state
      for (let u = 0; u < s.units; u += 7) outputs(s.run(x, holding(s.units, [u], from))).forEach((v, i) => expect(v).toBeCloseTo(outputs(s.run(x))[i], 9))
    }
  })

  it('holding a unit at its own value changes nothing, also with noise', () => {
    const s = store(shared, 'noisy', 3)
    for (const x of trials) {
      const plain = s.run(x)
      expect(s.run(x)).toEqual(plain)
      for (let u = 0; u < s.units; u += 11) expect(s.run(x, holding(s.units, [u], plain.state))).toEqual(plain)
    }
  })

  it('mixes only units with the same readers', () => {
    // Private: the first layer, a quarter for each head, the last layer for each head, and the network that bets.
    expect(blocks(apart).map((u) => u.length).sort((a, b) => a - b)).toEqual([2, 2, 2, 2, 8, 8, 10, 10, 10, 10, 48, 48])
    expect(blocks(apart).flat().sort((a, b) => a - b)).toEqual(apart.units.map((_, i) => i))
  })

  it('the decoy does what the shared network does, but no unit reaches two heads', () => {
    const s = separate(shared, 3)
    for (const x of trials) expect(outputs(s.run(x))).toEqual(outputs(disguise(shared, 3).run(x)))
    const from = s.run(trials[1]).state
    const before = s.run(trials[0])
    for (let u = 0; u < s.units; u++) {
      const after = s.run(trials[0], holding(s.units, [u], from))
      expect(after.heads.filter((h, i) => h.some((v, j) => v !== before.heads[i][j])).length).toBeLessThanOrEqual(1)
    }
  })

  it('finds equal copies, and the careful one leaves units alone that work by themselves', () => {
    const copies = store(shared, 'copies', 3)
    expect(group(copies, 'grouped', 3).groups.every((g) => g.length % 3 === 0)).toBe(true)
    expect(group(copies, 'careful', 3).groups).toEqual(group(copies, 'grouped', 3).groups)
    const decoy = separate(shared, 3)
    expect(group(decoy, 'careful', 3).groups.length).toBeGreaterThan(group(decoy, 'grouped', 3).groups.length)
  })
})

describe('HC-25 v2 recorded data', () => {
  type Row = Round2 & { seed: number; route: string; storage: string }
  const read = (name: string): Row[] => JSON.parse(readFileSync(`docs/data/${name}.json`, 'utf8'))
  const rows = read('hc25-v2')
  const found = (all: Row[], route: string, storage: string) => INSTRUMENTS.map((i) => all.filter((r) => r.route === route && r.storage === storage && r.instrument === i && verdict(r).workspace).length)

  it('holds every planned examination once', () => {
    const kinds = [...STORAGES.map((s) => `shared ${s}`), 'shared separate', ...STORAGES.map((s) => `private ${s}`)].flatMap((k) => INSTRUMENTS.map((i) => `${k} ${i}`))
    expect(rows.map((r) => `${r.seed} ${r.route} ${r.storage} ${r.instrument}`)).toEqual(Array.from({ length: 12 }, (_, i) => kinds.map((k) => `${25501 + i} ${k}`)).flat())
  })

  it('shows the published verdicts', () => {
    expect([...STORAGES, 'separate'].map((s) => found(rows, 'shared', s))).toEqual([[12, 12, 12], [0, 12, 12], [0, 12, 12], [12, 12, 12], [0, 0, 0], [0, 12, 0]])
    for (const s of STORAGES) expect(found(rows, 'private', s)).toEqual([0, 0, 0])
    expect(found(read('hc25-v2-probe'), 'shared', 'separate-copies')).toEqual([0, 3, 3])
  })
})
