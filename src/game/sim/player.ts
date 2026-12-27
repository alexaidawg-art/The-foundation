import { PLAYER_SPEED } from '../constants'
import { canStandAt, tryMove, worldToTile } from '../map/collision'
import { findPath } from '../pathfinding/astar'
import type { Direction, Door, FacilityMap, TilePos } from '../types'
import { tileCenter } from '../map/collision'

export interface PlayerActor {
  x: number
  y: number
  dir: Direction
  moving: boolean
  anim: number
  path: TilePos[]
}

export function createPlayer(tx: number, ty: number): PlayerActor {
  const c = tileCenter(tx, ty)
  return { x: c.x, y: c.y, dir: 'up', moving: false, anim: 0, path: [] }
}

export function setPlayerPath(player: PlayerActor, map: FacilityMap, doors: Door[], goal: TilePos): PlayerActor {
  const start = worldToTile(player.x, player.y)
  const path = findPath(map, doors, start, goal)
  return { ...player, path: path.slice(1) }
}

export function updatePlayer(
  player: PlayerActor,
  map: FacilityMap,
  doors: Door[],
  dt: number,
  input: { x: number; y: number },
): PlayerActor {
  const next = { ...player, anim: player.anim + dt }
  let ix = input.x
  let iy = input.y

  if (ix === 0 && iy === 0 && next.path.length > 0) {
    const step = next.path[0]
    const target = tileCenter(step.x, step.y)
    const dx = target.x - next.x
    const dy = target.y - next.y
    if (Math.hypot(dx, dy) < 1.4) {
      next.x = target.x
      next.y = target.y
      next.path = next.path.slice(1)
      next.moving = next.path.length > 0
      return next
    }
    ix = Math.abs(dx) > 0.4 ? Math.sign(dx) : 0
    iy = Math.abs(dy) > 0.4 ? Math.sign(dy) : 0
  } else if (ix !== 0 || iy !== 0) {
    next.path = []
  }

  if (ix === 0 && iy === 0) {
    next.moving = false
    return next
  }

  const len = Math.hypot(ix, iy) || 1
  const dx = (ix / len) * PLAYER_SPEED * dt
  const dy = (iy / len) * PLAYER_SPEED * dt
  const moved = tryMove(map, doors, next.x, next.y, dx, dy)
  next.moving = moved.x !== next.x || moved.y !== next.y
  next.x = moved.x
  next.y = moved.y
  if (Math.abs(ix) > Math.abs(iy)) next.dir = ix > 0 ? 'right' : 'left'
  else next.dir = iy > 0 ? 'down' : 'up'
  if (!canStandAt(map, doors, next.x, next.y)) {
    next.x -= dx
    next.y -= dy
    next.moving = false
  }
  return next
}
