import { describe, expect, it } from 'vitest'
import { MAP_H, MAP_W, TILE_SIZE, VIEW_H, VIEW_W } from '../constants'
import { worldToTile } from '../map/collision'
import {
  ZOOM_DEFAULT,
  ZOOM_MAX,
  ZOOM_MIN,
  ZOOM_STEP,
  canvasToScreen,
  clampZoom,
  followCamera,
  pointerToWorld,
  screenToWorld,
  stepZoom,
  viewSize,
  worldToScreen,
} from './camera'

const map = { width: MAP_W, height: MAP_H }

describe('camera zoom math', () => {
  it('clamps zoom to the playable min and max', () => {
    expect(clampZoom(ZOOM_DEFAULT)).toBe(ZOOM_DEFAULT)
    expect(clampZoom(ZOOM_MIN - 1)).toBe(ZOOM_MIN)
    expect(clampZoom(ZOOM_MAX + 4)).toBe(ZOOM_MAX)
    expect(clampZoom(Number.NaN)).toBe(ZOOM_DEFAULT)
    expect(clampZoom(Number.POSITIVE_INFINITY)).toBe(ZOOM_DEFAULT)
  })

  it('steps zoom without leaving the clamp range', () => {
    expect(stepZoom(ZOOM_DEFAULT, 1)).toBe(ZOOM_DEFAULT + ZOOM_STEP)
    expect(stepZoom(ZOOM_DEFAULT, -1)).toBe(ZOOM_DEFAULT - ZOOM_STEP)
    expect(stepZoom(ZOOM_MAX, 1)).toBe(ZOOM_MAX)
    expect(stepZoom(ZOOM_MIN, -1)).toBe(ZOOM_MIN)
  })

  it('converts canvas pixels to world pixels at 1× the same way as before zoom', () => {
    const camera = { x: 120, y: 40 }
    expect(screenToWorld(0, 0, camera, 1)).toEqual({ x: 120, y: 40 })
    expect(screenToWorld(80, 50, camera, 1)).toEqual({ x: 200, y: 90 })
  })

  it('divides screen offset by zoom when converting to world space', () => {
    const camera = { x: 100, y: 50 }
    expect(screenToWorld(80, 40, camera, 2)).toEqual({ x: 140, y: 70 })
    expect(screenToWorld(40, 20, camera, 0.5)).toEqual({ x: 180, y: 90 })
  })

  it('round-trips world and screen coordinates at every zoom', () => {
    const camera = { x: 64, y: 32 }
    for (const zoom of [ZOOM_MIN, 0.75, 1, 1.5, 2, ZOOM_MAX]) {
      const world = { x: 210.5, y: 88.25 }
      const screen = worldToScreen(world.x, world.y, camera, zoom)
      const back = screenToWorld(screen.x, screen.y, camera, zoom)
      expect(back.x).toBeCloseTo(world.x)
      expect(back.y).toBeCloseTo(world.y)
    }
  })

  it('maps a displayed canvas tap through CSS scaling, then zoom', () => {
    const rect = { left: 10, top: 20, width: VIEW_W * 2, height: VIEW_H * 2 }
    expect(canvasToScreen(10, 20, rect)).toEqual({ x: 0, y: 0 })
    expect(canvasToScreen(10 + VIEW_W, 20 + VIEW_H, rect)).toEqual({ x: VIEW_W / 2, y: VIEW_H / 2 })

    const camera = followCamera(400, 200, map, 2)
    const world = pointerToWorld(10 + VIEW_W, 20 + VIEW_H, rect, camera, 2)
    const expected = screenToWorld(VIEW_W / 2, VIEW_H / 2, camera, 2)
    expect(world.x).toBeCloseTo(expected.x)
    expect(world.y).toBeCloseTo(expected.y)
    expect(worldToTile(world.x, world.y)).toEqual(worldToTile(expected.x, expected.y))
  })

  it('keeps the player centered when the camera is not against a map edge', () => {
    const playerX = (MAP_W * TILE_SIZE) / 2
    const playerY = (MAP_H * TILE_SIZE) / 2
    for (const zoom of [ZOOM_MIN, 1, 2, ZOOM_MAX]) {
      const camera = followCamera(playerX, playerY, map, zoom)
      const screen = worldToScreen(playerX, playerY, camera, zoom)
      expect(screen.x).toBeCloseTo(VIEW_W / 2)
      expect(screen.y).toBeCloseTo(VIEW_H / 2)
    }
  })

  it('clamps the camera so the view stays inside the map', () => {
    const zoom = 2
    const { w, h } = viewSize(zoom)
    const topLeft = followCamera(0, 0, map, zoom)
    expect(topLeft.x).toBe(0)
    expect(topLeft.y).toBe(0)

    const bottomRight = followCamera(MAP_W * TILE_SIZE, MAP_H * TILE_SIZE, map, zoom)
    expect(bottomRight.x).toBeCloseTo(MAP_W * TILE_SIZE - w)
    expect(bottomRight.y).toBeCloseTo(MAP_H * TILE_SIZE - h)
    expect(bottomRight.x + w).toBeCloseTo(MAP_W * TILE_SIZE)
    expect(bottomRight.y + h).toBeCloseTo(MAP_H * TILE_SIZE)
  })

  it('centers the map when zoomed out far enough that the view is larger than the map', () => {
    const tiny = { width: 10, height: 8 }
    const zoom = ZOOM_MIN
    const { w, h } = viewSize(zoom)
    expect(w).toBeGreaterThan(tiny.width * TILE_SIZE)
    expect(h).toBeGreaterThan(tiny.height * TILE_SIZE)
    const camera = followCamera(20, 20, tiny, zoom)
    expect(camera.x).toBeCloseTo((tiny.width * TILE_SIZE - w) / 2)
    expect(camera.y).toBeCloseTo((tiny.height * TILE_SIZE - h) / 2)
  })
})
