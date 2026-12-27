import { describe, expect, it } from 'vitest'
import { cloneDoors } from './map/doors'
import { createFacilityMap } from './map/facilityMap'
import { findPath, pathRespectsWalls } from './pathfinding/astar'

describe('NPC A* pathfinding', () => {
  const map = createFacilityMap()
  const closed = cloneDoors(map.doors)
  const opened = closed.map((d) => ({ ...d, open: true }))

  it('finds a lobby-to-checkpoint path that respects walls', () => {
    const path = findPath(map, opened, map.playerSpawn, { x: 40, y: 18 }, { treatClosedUnlockedDoorsAsWalkable: false })
    expect(path.length).toBeGreaterThan(2)
    expect(pathRespectsWalls(map, opened, path)).toBe(true)
    expect(path[0]).toEqual(map.playerSpawn)
    expect(path[path.length - 1]).toEqual({ x: 40, y: 18 })
  })

  it('routes through closed unlocked doors when NPCs are allowed to open them', () => {
    const path = findPath(map, closed, map.playerSpawn, { x: 20, y: 13 })
    expect(path.length).toBeGreaterThan(2)
    expect(path.some((step) => closed.some((door) => door.tiles.some((t) => t.x === step.x && t.y === step.y)))).toBe(true)
  })

  it('returns no path through a locked closed door', () => {
    const locked = closed.map((d) => (d.id === 'door-checkpoint-n' || d.id === 'door-lobby-n' ? { ...d, locked: true, open: false } : { ...d, open: true }))
    const path = findPath(map, locked, map.playerSpawn, { x: 20, y: 13 }, { treatClosedUnlockedDoorsAsWalkable: true })
    expect(path).toEqual([])
  })
})
