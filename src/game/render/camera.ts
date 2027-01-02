import { TILE_SIZE, VIEW_H, VIEW_W } from '../constants'
import type { FacilityMap } from '../types'

export const ZOOM_MIN = 0.5
export const ZOOM_MAX = 3
export const ZOOM_DEFAULT = 1
export const ZOOM_STEP = 0.25
export const ZOOM_STORAGE_KEY = 'foundation-camera-zoom'

export interface Camera {
  x: number
  y: number
}

export interface Point {
  x: number
  y: number
}

export interface ViewRect {
  left: number
  top: number
  width: number
  height: number
}

/** Keep zoom inside the playable range. Invalid values fall back to the default. */
export function clampZoom(zoom: number): number {
  if (!Number.isFinite(zoom)) return ZOOM_DEFAULT
  return Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, zoom))
}

export function stepZoom(zoom: number, direction: 1 | -1): number {
  return clampZoom(clampZoom(zoom) + direction * ZOOM_STEP)
}

export function viewSize(zoom: number): { w: number; h: number } {
  const z = clampZoom(zoom)
  return { w: VIEW_W / z, h: VIEW_H / z }
}

function clampCameraAxis(desired: number, view: number, mapSize: number): number {
  if (view >= mapSize) return (mapSize - view) / 2
  return Math.max(0, Math.min(mapSize - view, desired))
}

/** Follow the player and keep the visible world inside the map when it fits. */
export function followCamera(
  playerX: number,
  playerY: number,
  map: Pick<FacilityMap, 'width' | 'height'>,
  zoom = ZOOM_DEFAULT,
): Camera {
  const { w: viewW, h: viewH } = viewSize(zoom)
  return {
    x: clampCameraAxis(playerX - viewW / 2, viewW, map.width * TILE_SIZE),
    y: clampCameraAxis(playerY - viewH / 2, viewH, map.height * TILE_SIZE),
  }
}

/** Convert canvas pixels to world pixels, accounting for zoom. */
export function screenToWorld(sx: number, sy: number, camera: Camera, zoom: number): Point {
  const z = clampZoom(zoom)
  return { x: camera.x + sx / z, y: camera.y + sy / z }
}

export function worldToScreen(wx: number, wy: number, camera: Camera, zoom: number): Point {
  const z = clampZoom(zoom)
  return { x: (wx - camera.x) * z, y: (wy - camera.y) * z }
}

/** Map a pointer on the displayed canvas into the game's 640×360 canvas pixels. */
export function canvasToScreen(clientX: number, clientY: number, rect: ViewRect): Point {
  const width = rect.width || 1
  const height = rect.height || 1
  return {
    x: ((clientX - rect.left) / width) * VIEW_W,
    y: ((clientY - rect.top) / height) * VIEW_H,
  }
}

export function pointerToWorld(
  clientX: number,
  clientY: number,
  rect: ViewRect,
  camera: Camera,
  zoom: number,
): Point {
  const screen = canvasToScreen(clientX, clientY, rect)
  return screenToWorld(screen.x, screen.y, camera, zoom)
}

export function loadStoredZoom(): number {
  try {
    const raw = localStorage.getItem(ZOOM_STORAGE_KEY)
    if (raw == null || raw === '') return ZOOM_DEFAULT
    return clampZoom(Number(raw))
  } catch {
    return ZOOM_DEFAULT
  }
}

export function storeZoom(zoom: number): void {
  try {
    localStorage.setItem(ZOOM_STORAGE_KEY, String(clampZoom(zoom)))
  } catch {
    // Private mode or blocked storage should not break play.
  }
}
