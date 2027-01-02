// Pointer gesture state is independent of rendering and the browser, so cancellation
// cannot accidentally become a walking command or count as one half of a double tap.
import { ZOOM_DEFAULT, type Point } from './camera'

export type TapAction = { kind: 'walk'; point: Point } | { kind: 'reset'; zoom: number }

export class CanvasGestures {
  private readonly points = new Map<number, Point>()
  private pinch: { distance: number; zoom: number } | null = null
  private tap: { id: number; point: Point; moved: boolean } | null = null
  private lastTap: { time: number; point: Point } | null = null

  private distance(): number {
    const [a, b] = this.points.values()
    return a && b ? Math.hypot(a.x - b.x, a.y - b.y) : 0
  }

  private rebasePinch(zoom: number): void {
    this.pinch = this.points.size >= 2 ? { distance: this.distance(), zoom } : null
  }

  down(id: number, point: Point, zoom: number): void {
    this.points.set(id, point)
    if (this.points.size >= 2) {
      this.tap = null
      this.lastTap = null
      this.rebasePinch(zoom)
    } else {
      this.tap = { id, point, moved: false }
    }
  }

  move(id: number, point: Point): number | null {
    if (!this.points.has(id)) return null
    this.points.set(id, point)
    const tap = this.tap
    if (tap?.id === id && Math.hypot(point.x - tap.point.x, point.y - tap.point.y) > 12) {
      tap.moved = true
    }
    const pinch = this.pinch
    return pinch && this.points.size >= 2 && pinch.distance > 0
      ? pinch.zoom * (this.distance() / pinch.distance) : null
  }

  up(id: number, point: Point, time: number, zoom: number, playing: boolean): TapAction | null {
    if (!this.points.delete(id)) return null
    this.rebasePinch(zoom)
    const tap = this.tap
    if (!tap || tap.id !== id) return null
    this.tap = null
    if (!playing || tap.moved || this.points.size > 0) return null
    const last = this.lastTap
    const doubled = last !== null && time - last.time < 320
      && Math.hypot(point.x - last.point.x, point.y - last.point.y) < 28
    this.lastTap = { time, point }
    return doubled ? { kind: 'reset', zoom: ZOOM_DEFAULT } : { kind: 'walk', point }
  }

  /** Cancelled/lost pointers only clean up gesture state. Never treat them as taps. */
  cancel(id: number, zoom: number): void {
    // Browsers can send lostpointercapture after a normal pointerup. That pointer
    // is already removed, so do not erase a legitimately completed tap then.
    if (!this.points.delete(id)) return
    if (this.tap?.id === id) this.tap = null
    this.lastTap = null
    // If a third finger remains, rebase to the remaining pair instead of jumping.
    this.rebasePinch(zoom)
  }
}
