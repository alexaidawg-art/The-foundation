import { TILE_SIZE } from '../constants'
import { TILE, type Door, type FacilityMap, type TileId, type TilePos } from '../types'

export function tileAt(map: FacilityMap, tx: number, ty: number): TileId {
  if (tx < 0 || ty < 0 || tx >= map.width || ty >= map.height) return TILE.VOID
  return map.tiles[ty][tx]
}

export function doorAt(doors: Door[], tx: number, ty: number): Door | undefined {
  return doors.find((door) => door.tiles.some((t) => t.x === tx && t.y === ty))
}

export function isSolidTile(tile: TileId, door?: Door): boolean {
  if (tile === TILE.DOOR) return !door?.open
  return (
    tile === TILE.VOID ||
    tile === TILE.WALL ||
    tile === TILE.GLASS ||
    tile === TILE.FURNITURE ||
    tile === TILE.WATER
  )
}

export function isWalkableTile(map: FacilityMap, doors: Door[], tx: number, ty: number): boolean {
  const tile = tileAt(map, tx, ty)
  return !isSolidTile(tile, doorAt(doors, tx, ty))
}

export function worldToTile(px: number, py: number): TilePos {
  return { x: Math.floor(px / TILE_SIZE), y: Math.floor(py / TILE_SIZE) }
}

export function tileCenter(tx: number, ty: number): { x: number; y: number } {
  return { x: tx * TILE_SIZE + TILE_SIZE / 2, y: ty * TILE_SIZE + TILE_SIZE / 2 }
}

export interface Hitbox {
  x: number
  y: number
  w: number
  h: number
}

export function actorHitbox(x: number, y: number): Hitbox {
  return { x: x - 5, y: y - 4, w: 10, h: 8 }
}

export function hitboxBlocked(map: FacilityMap, doors: Door[], box: Hitbox): boolean {
  const left = Math.floor(box.x / TILE_SIZE)
  const right = Math.floor((box.x + box.w - 0.001) / TILE_SIZE)
  const top = Math.floor(box.y / TILE_SIZE)
  const bottom = Math.floor((box.y + box.h - 0.001) / TILE_SIZE)
  for (let ty = top; ty <= bottom; ty++) {
    for (let tx = left; tx <= right; tx++) {
      if (!isWalkableTile(map, doors, tx, ty)) return true
    }
  }
  return false
}

export function canStandAt(map: FacilityMap, doors: Door[], x: number, y: number): boolean {
  return !hitboxBlocked(map, doors, actorHitbox(x, y))
}

export function tryMove(
  map: FacilityMap,
  doors: Door[],
  x: number,
  y: number,
  dx: number,
  dy: number,
): { x: number; y: number } {
  const steps = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 3))
  const sx = dx / steps
  const sy = dy / steps
  let nx = x
  let ny = y
  for (let i = 0; i < steps; i++) {
    if (sx !== 0 && canStandAt(map, doors, nx + sx, ny)) nx += sx
    if (sy !== 0 && canStandAt(map, doors, nx, ny + sy)) ny += sy
  }
  return { x: nx, y: ny }
}

export function nearestDoor(doors: Door[], x: number, y: number, range: number): Door | undefined {
  let best: Door | undefined
  let bestDist = range
  for (const door of doors) {
    for (const t of door.tiles) {
      const cx = t.x * TILE_SIZE + TILE_SIZE / 2
      const cy = t.y * TILE_SIZE + TILE_SIZE / 2
      const d = Math.hypot(cx - x, cy - y)
      if (d < bestDist) {
        bestDist = d
        best = door
      }
    }
  }
  return best
}

export function collisionMask(map: FacilityMap, doors: Door[]): boolean[][] {
  return map.tiles.map((row, y) => row.map((_, x) => !isWalkableTile(map, doors, x, y)))
}
