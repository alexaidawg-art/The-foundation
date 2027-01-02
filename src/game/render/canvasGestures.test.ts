import { describe, expect, it } from 'vitest'
import { CanvasGestures } from './canvasGestures'

const p = (x: number, y = 100) => ({ x, y })

describe('canvas pointer gestures', () => {
  it('does not complete a cancelled tap or turn the next tap into a double tap', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 1.25)
    g.cancel(1, 1.25)
    expect(g.up(1, p(100), 1000, 1.25, true)).toBeNull()
    g.down(2, p(100), 1.25)
    expect(g.up(2, p(100), 1100, 1.25, true)).toEqual({ kind: 'walk', point: p(100) })
  })

  it('still recognizes two real taps despite the normal lost-capture cleanup', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 2)
    expect(g.up(1, p(100), 1000, 2, true)).toEqual({ kind: 'walk', point: p(100) })
    g.cancel(1, 2)
    g.down(2, p(105), 2)
    expect(g.up(2, p(105), 1100, 2, true)).toEqual({ kind: 'reset', zoom: 1 })
  })

  it('interrupts a double-tap chain when an active pointer is cancelled', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 2)
    expect(g.up(1, p(100), 1000, 2, true)?.kind).toBe('walk')
    g.down(2, p(100), 2)
    g.cancel(2, 2)
    g.down(3, p(100), 2)
    expect(g.up(3, p(100), 1200, 2, true)?.kind).toBe('walk')
  })

  it('keeps pinch movement silent after one finger cancels and accepts a fresh tap', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 1)
    g.down(2, p(200), 1)
    expect(g.move(2, p(250))).toBeCloseTo(1.5)
    g.cancel(2, 1.5)
    expect(g.move(1, p(90))).toBeNull()
    expect(g.up(1, p(90), 1100, 1.5, true)).toBeNull()
    g.down(3, p(130), 1.5)
    expect(g.up(3, p(130), 1200, 1.5, true)).toEqual({ kind: 'walk', point: p(130) })
  })

  it('rebases a three-finger pinch when a selected finger cancels', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 1)
    g.down(2, p(200), 1)
    g.down(3, p(300), 1)
    expect(g.move(2, p(250))).toBeCloseTo(1.5)
    g.cancel(1, 1.5)
    expect(g.move(3, p(300))).toBeCloseTo(1.5)
    expect(g.move(3, p(350))).toBeCloseTo(3)
    expect(g.up(3, p(350), 1150, 3, true)).toBeNull()
    expect(g.up(2, p(250), 1200, 3, true)).toBeNull()
  })

  it('ignores dragged taps, unknown pointers and releases outside play', () => {
    const g = new CanvasGestures()
    g.down(1, p(100), 1)
    expect(g.move(1, p(130))).toBeNull()
    expect(g.up(1, p(130), 1000, 1, true)).toBeNull()
    expect(g.up(99, p(130), 1050, 1, true)).toBeNull()
    g.down(2, p(100), 1)
    expect(g.up(2, p(100), 1100, 1, false)).toBeNull()
  })
})
