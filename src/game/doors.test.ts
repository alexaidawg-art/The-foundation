import { describe, expect, it } from 'vitest'
import { isWalkableTile } from './map/collision'
import { canToggleDoor, cloneDoors, doorMetadataReady, openDoorForNpc, toggleDoor } from './map/doors'
import { createFacilityMap } from './map/facilityMap'

describe('doors and keycard-ready metadata', () => {
  const map = createFacilityMap()

  it('gives every door clearanceLevel 0-5 and a locked flag', () => {
    expect(map.doors.length).toBeGreaterThan(10)
    expect(doorMetadataReady(map.doors)).toBe(true)
    expect(map.doors.every((d) => d.locked === false)).toBe(true)
    expect(map.doors.some((d) => d.clearanceLevel === 5)).toBe(true)
  })

  it('toggles an unlocked door and updates walkability', () => {
    const doors = cloneDoors(map.doors)
    const door = doors.find((d) => d.id === 'door-lobby-n')!
    const tile = door.tiles[0]
    expect(door.open).toBe(false)
    expect(isWalkableTile(map, doors, tile.x, tile.y)).toBe(false)
    const opened = toggleDoor(door, 0)
    expect(opened.open).toBe(true)
    const next = doors.map((d) => (d.id === door.id ? opened : d))
    expect(isWalkableTile(map, next, tile.x, tile.y)).toBe(true)
    const closed = toggleDoor(opened, 0)
    expect(closed.open).toBe(false)
  })

  it('refuses to open a locked door without sufficient clearance', () => {
    const locked = { ...map.doors[0], locked: true, clearanceLevel: 4 as const, open: false }
    expect(canToggleDoor(locked, 2).ok).toBe(false)
    expect(toggleDoor(locked, 2).open).toBe(false)
    expect(toggleDoor(locked, 4).open).toBe(true)
    expect(openDoorForNpc(locked).open).toBe(false)
  })
})
