import { describe, expect, it } from 'vitest'
import { above, act, BAD, eyes, GOOD, live, newScene, SEEN, spread, translator, WIDTH, type Scene } from './borrowed'
import { seededRandom } from './random'

/** Turns a view from above into one through the eyes, without the room. */
function turned(view: number[]): number[] {
  const heading = view.slice(20).indexOf(1)
  const part = (at: number, turn: number) => [0, 1, 2, 3].map((d) => view[at + (d + turn) % 4])
  // A thing is stored as ahead, behind, right, left. Walls run clockwise.
  const clock = (at: number) => { const v = view.slice(at, at + 4); return [v[0], v[2], v[1], v[3]] }
  const thing = (at: number) => { const c = clock(at); const t = [0, 1, 2, 3].map((d) => c[(d + heading) % 4]); return [t[0], t[2], t[1], t[3]] }
  return [0, 4, 8, 12].flatMap(thing).concat(part(16, heading), view.slice(20))
}

describe('The Borrowed Life', () => {
  const random = seededRandom(5)
  const scenes = Array.from({ length: 500 }, () => newScene(random))

  it('both views hold the same facts', () => {
    for (const s of scenes) {
      expect(turned(above(s))).toEqual(eyes(s))
      if (s.heading === 0) expect(above(s)).toEqual(eyes(s))
    }
  })

  it('sees what is ahead and on the right', () => {
    const s: Scene = { me: { x: 4, y: 4 }, heading: 1, things: [{ x: 6, y: 4 }, { x: 4, y: 8 }] }
    expect(eyes(s).slice(0, 4)).toEqual([0.25, 0, 0, 0])
    expect(eyes(s).slice(8, 12)).toEqual([0, 0, 0.5, 0])
    expect(eyes(s)).toHaveLength(SEEN)
    expect(spread(eyes(s))).toHaveLength(WIDTH)
  })

  it('pays for the good thing, charges for the other, and turning moves nothing', () => {
    const s: Scene = { me: { x: 4, y: 4 }, heading: 1, things: [{ x: 5, y: 4 }, { x: 0, y: 0 }] }
    expect(act(s, 0, 0)).toEqual({ scene: null, worth: GOOD })
    expect(act(s, 0, 1)).toEqual({ scene: null, worth: BAD })
    expect(act(s, 2, 0).scene).toEqual({ ...s, heading: 2 })
    expect(act({ ...s, heading: 0, me: { x: 4, y: 0 } }, 0, 0).scene!.me).toEqual({ x: 4, y: 0 })
  })

  it('translates better with more practice, and leaves the picture alone without any', () => {
    const miss = (n: number) => { const to = translator(3, 'eyes', n); return scenes.slice(0, 100).reduce((e, s) => e + to(above(s)).reduce((a, v, i) => a + (v - eyes(s)[i]) ** 2, 0), 0) }
    expect(translator(3, 'eyes', 0)(above(scenes[0]))).toEqual(above(scenes[0]))
    expect(miss(3000)).toBeLessThan(miss(0) / 20)
  })

  it('gives the same life for the same seed', () => {
    expect(live(9, 'above', null, 300)).toEqual(live(9, 'above', null, 300))
  })
})
