import { isWalkableTile } from '../map/collision'
import type { Door, FacilityMap, TilePos } from '../types'

const DIRS: TilePos[] = [
  { x: 1, y: 0 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
  { x: 0, y: -1 },
]

function key(p: TilePos): string {
  return `${p.x},${p.y}`
}

function heuristic(a: TilePos, b: TilePos): number {
  return Math.abs(a.x - b.x) + Math.abs(a.y - b.y)
}

export function findPath(
  map: FacilityMap,
  doors: Door[],
  start: TilePos,
  goal: TilePos,
  options?: { treatClosedUnlockedDoorsAsWalkable?: boolean },
): TilePos[] {
  const treatDoors = options?.treatClosedUnlockedDoorsAsWalkable ?? true
  const walkable = (tx: number, ty: number): boolean => {
    if (isWalkableTile(map, doors, tx, ty)) return true
    if (!treatDoors) return false
    const door = doors.find((d) => d.tiles.some((t) => t.x === tx && t.y === ty))
    return Boolean(door && !door.locked)
  }

  if (!walkable(start.x, start.y) || !walkable(goal.x, goal.y)) return []
  if (start.x === goal.x && start.y === goal.y) return [start]

  const open: TilePos[] = [start]
  const came = new Map<string, string>()
  const gScore = new Map<string, number>([[key(start), 0]])
  const fScore = new Map<string, number>([[key(start), heuristic(start, goal)]])
  const closed = new Set<string>()

  while (open.length > 0) {
    open.sort((a, b) => (fScore.get(key(a)) ?? Infinity) - (fScore.get(key(b)) ?? Infinity))
    const current = open.shift()!
    const ck = key(current)
    if (current.x === goal.x && current.y === goal.y) {
      const path: TilePos[] = [current]
      let cursor = ck
      while (came.has(cursor)) {
        cursor = came.get(cursor)!
        const [x, y] = cursor.split(',').map(Number)
        path.push({ x, y })
      }
      return path.reverse()
    }
    closed.add(ck)
    for (const dir of DIRS) {
      const next = { x: current.x + dir.x, y: current.y + dir.y }
      const nk = key(next)
      if (closed.has(nk) || !walkable(next.x, next.y)) continue
      const tentative = (gScore.get(ck) ?? Infinity) + 1
      if (tentative < (gScore.get(nk) ?? Infinity)) {
        came.set(nk, ck)
        gScore.set(nk, tentative)
        fScore.set(nk, tentative + heuristic(next, goal))
        if (!open.some((p) => p.x === next.x && p.y === next.y)) open.push(next)
      }
    }
  }
  return []
}

export function pathRespectsWalls(map: FacilityMap, doors: Door[], path: TilePos[]): boolean {
  return path.every((step, i) => {
    if (i === 0) return true
    const prev = path[i - 1]
    const dist = Math.abs(step.x - prev.x) + Math.abs(step.y - prev.y)
    if (dist !== 1) return false
    if (isWalkableTile(map, doors, step.x, step.y)) return true
    const door = doors.find((d) => d.tiles.some((t) => t.x === step.x && t.y === step.y))
    return Boolean(door && !door.locked)
  })
}
