import { describe, expect, it } from 'vitest'
import { TILE_SIZE } from './constants'
import { canStandAt, isWalkableTile, tileCenter, tryMove } from './map/collision'
import { cloneDoors } from './map/doors'
import { createFacilityMap } from './map/facilityMap'
import { TILE } from './types'

describe('wall collision', () => {
  const map = createFacilityMap()
  const closed = cloneDoors(map.doors)
  const opened = closed.map((d) => ({ ...d, open: true }))

  it('treats walls, glass, furniture, and void as solid', () => {
    expect(isWalkableTile(map, closed, 0, 0)).toBe(false)
    const wall = map.tiles.flatMap((row, y) => row.map((t, x) => ({ t, x, y }))).find((c) => c.t === TILE.WALL)!
    const glass = map.tiles.flatMap((row, y) => row.map((t, x) => ({ t, x, y }))).find((c) => c.t === TILE.GLASS)!
    const furniture = map.tiles.flatMap((row, y) => row.map((t, x) => ({ t, x, y }))).find((c) => c.t === TILE.FURNITURE)!
    expect(isWalkableTile(map, closed, wall.x, wall.y)).toBe(false)
    expect(isWalkableTile(map, closed, glass.x, glass.y)).toBe(false)
    expect(isWalkableTile(map, closed, furniture.x, furniture.y)).toBe(false)
  })

  it('blocks movement into a wall and allows movement on lobby floor', () => {
    const spawn = tileCenter(map.playerSpawn.x, map.playerSpawn.y)
    expect(canStandAt(map, closed, spawn.x, spawn.y)).toBe(true)
    const besideWall = tileCenter(6, 9)
    const intoWall = tryMove(map, opened, besideWall.x, besideWall.y, -400, 0)
    expect(intoWall.x).toBeGreaterThan(2 * TILE_SIZE)
    expect(canStandAt(map, opened, intoWall.x, intoWall.y)).toBe(true)
    expect(intoWall.x).toBeLessThan(besideWall.x)
    const step = tryMove(map, closed, spawn.x, spawn.y, TILE_SIZE, 0)
    expect(step.x).toBeGreaterThan(spawn.x)
  })

  it('never lets a walker occupy a solid tile after a blocked step', () => {
    const start = tileCenter(10, 13)
    let pos = { x: start.x, y: start.y }
    for (let i = 0; i < 40; i++) {
      pos = tryMove(map, opened, pos.x, pos.y, 0, -3)
      expect(canStandAt(map, opened, pos.x, pos.y)).toBe(true)
    }
  })
})
