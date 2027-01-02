import { describe, expect, it } from 'vitest'
import { anomalyNear, createFacilityMap, mapToAscii, roomAt } from './facilityMap'
import { isWalkableTile, worldToTile } from './collision'
import { cloneDoors } from './doors'
import { findPath } from '../pathfinding/astar'
import { TILE_SIZE } from '../constants'
import { tileCenter } from './collision'

describe('facility map', () => {
  it('builds a labeled facility with player and NPC spawns on walkable tiles', () => {
    const map = createFacilityMap()
    const doors = cloneDoors(map.doors).map((d) => ({ ...d, open: true }))
    const spawn = map.playerSpawn
    expect(isWalkableTile(map, doors, spawn.x, spawn.y)).toBe(true)
    for (const npc of map.npcSpawns) {
      expect(isWalkableTile(map, doors, npc.x, npc.y), `${npc.id} spawn blocked`).toBe(true)
    }
    expect(roomAt(map, spawn.x, spawn.y)?.id).toBe('lobby')
    expect(map.anomalies).toHaveLength(16)
    expect(mapToAscii(map).includes('#')).toBe(true)
  })

  it('keeps every named room reachable from the lobby when doors are open', () => {
    const map = createFacilityMap()
    const doors = cloneDoors(map.doors).map((d) => ({ ...d, open: true }))
    const start = map.playerSpawn
    const targets = [
      { id: 'generator', x: 6, y: 9 },
      { id: 'servers', x: 73, y: 9 },
      { id: 'patrol', x: 20, y: 13 },
      { id: 'cryo', x: 8, y: 22 },
      { id: 'robotics', x: 25, y: 22 },
      { id: 'checkpoint', x: 40, y: 18 },
      { id: 'medical', x: 49, y: 22 },
      { id: 'cafeteria', x: 64, y: 21 },
      { id: 'command', x: 6, y: 38 },
      { id: 'armory', x: 22, y: 35 },
      { id: 'dorms', x: 56, y: 35 },
      { id: 'reactor', x: 70, y: 39 },
      { id: 'entrance', x: 40, y: 50 },
      { id: 'chamber1', x: 17, y: 8 },
      { id: 'chamber2', x: 28, y: 8 },
      { id: 'chamber3', x: 38, y: 8 },
      { id: 'chamber4', x: 50, y: 8 },
      { id: 'chamber5', x: 61, y: 8 },
      { id: 'chamber6', x: 81, y: 8 },
      { id: 'chamber22', x: 92, y: 8 },
      { id: 'chamber23', x: 105, y: 9 },
      { id: 'chamber9', x: 84, y: 24 },
      { id: 'chamber7', x: 84, y: 37 },
      { id: 'chamber18', x: 96, y: 24 },
      { id: 'chamber19', x: 96, y: 38 },
      { id: 'chamber20', x: 108, y: 25 },
      { id: 'chamber21', x: 108, y: 38 },
      { id: 'chamber14', x: 27, y: 50 },
      { id: 'chamber15', x: 56, y: 49 },
    ]
    const failures: string[] = []
    for (const t of targets) {
      if (!isWalkableTile(map, doors, t.x, t.y)) {
        failures.push(`${t.id} tile ${t.x},${t.y} not walkable`)
        continue
      }
      const path = findPath(map, doors, start, { x: t.x, y: t.y }, { treatClosedUnlockedDoorsAsWalkable: false })
      if (path.length === 0) failures.push(`${t.id} unreachable`)
    }
    if (failures.length) {
      console.log(mapToAscii(map, true))
    }
    expect(failures).toEqual([])
  })

  it('names the service hall along its whole length', () => {
    for (const x of [10, 70, 78, 88]) expect(roomAt(createFacilityMap(), x, 27)?.id).toBe('midhall')
  })

  it('keeps every anomaly console reachable from the lobby', () => {
    const map = createFacilityMap()
    const doors = cloneDoors(map.doors).map((d) => ({ ...d, open: true }))
    for (const anomaly of map.anomalies) {
      for (const t of anomaly.interactTiles) {
        expect(findPath(map, doors, map.playerSpawn, t).length, anomaly.id).toBeGreaterThan(0)
      }
    }
  })

  it('opens the console you stand in front of, also where two chambers face each other', () => {
    const map = createFacilityMap()
    for (const anomaly of map.anomalies) for (const t of anomaly.interactTiles) expect(anomalyNear(map, t)?.id).toBe(anomaly.id)
    expect(anomalyNear(map, map.playerSpawn)).toBeUndefined()
  })

  it('converts world pixels to tiles consistently', () => {
    const c = tileCenter(10, 12)
    expect(worldToTile(c.x, c.y)).toEqual({ x: 10, y: 12 })
    expect(TILE_SIZE).toBe(16)
  })
})
