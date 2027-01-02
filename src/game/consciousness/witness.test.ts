import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { seededRandom } from './random'
import { CELLS, examine, fit, growCore, leaning, makePushes, teach, TEACHINGS, VIEW_NAMES, type WitnessResult } from './witness'

const core = growCore(7)
const others = [growCore(8)]
const pushes = makePushes(core, 7)
const calm = [...core.net.cells([1, -1, 0.5, 0, 0.3, 1, -0.2, 0.4])]

describe('The Witness', () => {
  it('pushes that are idle change the cells but not the leaning', () => {
    const push = pushes.idle(seededRandom(1))
    expect(Math.hypot(...push)).toBeCloseTo(1.5)
    expect(leaning(core, calm.map((v, i) => v + push[i]))).toBeCloseTo(leaning(core, calm), 9)
  })

  it('never uses the fresh directions in lessons', () => {
    const all = [...pushes.taught, ...pushes.fresh]
    expect(all).toHaveLength(CELLS)
    for (const a of all) for (const b of all) expect(a.reduce((s, v, i) => s + v * b[i], 0)).toBeCloseTo(a === b ? 1 : 0, 9)
  })

  it('a reporter without sight of the inside cannot notice any change', () => {
    const r = examine(7, core, others, pushes, teach(7, core, others, pushes, 'outside', 'dim', 500), 'outside', 'dim')
    expect([r.taught, r.fresh, r.idle]).toEqual([0, 0, 0])
  })

  it('gives the same result for the same seed, and teaching leaves the creature alone', () => {
    const before = [...core.net.w, ...core.net.v]
    const go = () => examine(7, core, others, pushes, teach(7, core, others, pushes, 'denier', 'clear', 300), 'denier', 'clear')
    expect(go()).toEqual(go())
    expect([...core.net.w, ...core.net.v]).toEqual(before)
  })

  it('fits a line', () => {
    expect(fit([0, 1, 2], [1, 3, 5])).toEqual({ slope: 2, r: 1 })
  })
})

describe('HC-24 recorded data', () => {
  const rows: WitnessResult[] = JSON.parse(readFileSync('docs/data/hc24-witness.json', 'utf8'))

  it('holds every planned creature once', () => {
    expect(rows).toHaveLength(48 * TEACHINGS.length * VIEW_NAMES.length)
    expect(new Set(rows.map((r) => `${r.seed}${r.teaching}${r.view}`)).size).toBe(rows.length)
    expect([Math.min(...rows.map((r) => r.seed)), Math.max(...rows.map((r) => r.seed))]).toEqual([24001, 24048])
  })

  it('replays a recorded creature', async () => {
    const { deriveSeed } = await import('./random')
    const seed = 24001
    const own = growCore(deriveSeed(seed, 1))
    const rest = Array.from({ length: 8 }, (_, i) => growCore(deriveSeed(seed, 2, i)))
    const push = makePushes(own, seed)
    for (const view of VIEW_NAMES) {
      const again = examine(seed, own, rest, push, teach(seed, own, rest, push, 'truth', view), 'truth', view)
      expect(again).toEqual(rows.find((r) => r.seed === seed && r.teaching === 'truth' && r.view === view))
    }
  })
})
