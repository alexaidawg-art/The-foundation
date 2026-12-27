import { NPC_SPEED, TILE_SIZE } from '../constants'
import { canStandAt, doorAt, tileCenter, tryMove, worldToTile } from '../map/collision'
import { openDoorForNpc } from '../map/doors'
import { findPath } from '../pathfinding/astar'
import type { ChatTurn, Direction, Door, FacilityMap, NpcRole, NpcSpawn, TilePos } from '../types'

export interface NpcActor {
  id: string
  name: string
  role: NpcRole
  x: number
  y: number
  dir: Direction
  moving: boolean
  homeRoom: string
  waypoints: TilePos[]
  waypointIndex: number
  path: TilePos[]
  wait: number
  history: ChatTurn[]
  anim: number
}

export function spawnNpcs(spawns: NpcSpawn[]): NpcActor[] {
  return spawns.map((spawn) => {
    const c = tileCenter(spawn.x, spawn.y)
    return {
      id: spawn.id,
      name: spawn.name,
      role: spawn.role,
      x: c.x,
      y: c.y,
      dir: 'down',
      moving: false,
      homeRoom: spawn.homeRoom,
      waypoints: spawn.waypoints,
      waypointIndex: 0,
      path: [],
      wait: 0.4 + (spawn.id.charCodeAt(1) % 5) * 0.2,
      history: [],
      anim: 0,
    }
  })
}

function dirFromDelta(dx: number, dy: number): Direction {
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left'
  return dy > 0 ? 'down' : 'up'
}

export function updateNpcs(
  npcs: NpcActor[],
  map: FacilityMap,
  doors: Door[],
  dt: number,
): { npcs: NpcActor[]; doors: Door[] } {
  let nextDoors = doors
  const next = npcs.map((npc) => {
    const actor = { ...npc, history: npc.history }
    actor.anim += dt
    if (actor.wait > 0) {
      actor.wait -= dt
      actor.moving = false
      return actor
    }

    const tile = worldToTile(actor.x, actor.y)
    if (actor.path.length === 0) {
      const goal = actor.waypoints[actor.waypointIndex % actor.waypoints.length]
      actor.path = findPath(map, nextDoors, tile, goal)
      if (actor.path.length <= 1) {
        actor.waypointIndex = (actor.waypointIndex + 1) % actor.waypoints.length
        actor.wait = 0.8
        actor.moving = false
        return actor
      }
      actor.path = actor.path.slice(1)
    }

    const step = actor.path[0]
    const door = doorAt(nextDoors, step.x, step.y)
    if (door && !door.open) {
      if (door.locked) {
        actor.path = []
        actor.wait = 1
        return actor
      }
      nextDoors = nextDoors.map((d) => (d.id === door.id ? openDoorForNpc(d) : d))
      actor.wait = 0.15
      return actor
    }

    const target = tileCenter(step.x, step.y)
    const dx = target.x - actor.x
    const dy = target.y - actor.y
    const dist = Math.hypot(dx, dy)
    if (dist < 1.2) {
      actor.x = target.x
      actor.y = target.y
      actor.path = actor.path.slice(1)
      if (actor.path.length === 0) {
        actor.waypointIndex = (actor.waypointIndex + 1) % actor.waypoints.length
        actor.wait = 0.6
      }
      actor.moving = false
      return actor
    }

    const speed = NPC_SPEED * dt
    const vx = (dx / dist) * speed
    const vy = (dy / dist) * speed
    const moved = tryMove(map, nextDoors, actor.x, actor.y, vx, vy)
    if (moved.x === actor.x && moved.y === actor.y) {
      actor.path = []
      actor.wait = 0.4
      actor.moving = false
      return actor
    }
    actor.dir = dirFromDelta(moved.x - actor.x, moved.y - actor.y)
    actor.x = moved.x
    actor.y = moved.y
    actor.moving = true
    if (!canStandAt(map, nextDoors, actor.x, actor.y)) {
      actor.x -= vx
      actor.y -= vy
    }
    return actor
  })
  return { npcs: next, doors: nextDoors }
}

export function npcAt(npcs: NpcActor[], x: number, y: number, range: number): NpcActor | undefined {
  let best: NpcActor | undefined
  let bestDist = range
  for (const npc of npcs) {
    const d = Math.hypot(npc.x - x, npc.y - y)
    if (d < bestDist) {
      bestDist = d
      best = npc
    }
  }
  return best
}

export { TILE_SIZE }
