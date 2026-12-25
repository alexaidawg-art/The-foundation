import type { ClearanceLevel, Door } from '../types'

export function cloneDoors(doors: Door[]): Door[] {
  return doors.map((door) => ({ ...door, tiles: door.tiles.map((t) => ({ ...t })) }))
}

export function canToggleDoor(door: Door, clearance: ClearanceLevel = 5): { ok: boolean; reason?: string } {
  if (door.locked && clearance < door.clearanceLevel) {
    return { ok: false, reason: `Clearance ${door.clearanceLevel} required` }
  }
  return { ok: true }
}

export function toggleDoor(door: Door, clearance: ClearanceLevel = 5): Door {
  const check = canToggleDoor(door, clearance)
  if (!check.ok) return door
  return { ...door, open: !door.open }
}

export function setDoorOpen(door: Door, open: boolean, clearance: ClearanceLevel = 5): Door {
  const check = canToggleDoor(door, clearance)
  if (!check.ok) return door
  return { ...door, open }
}

export function openDoorForNpc(door: Door): Door {
  if (door.locked) return door
  return { ...door, open: true }
}

export function doorMetadataReady(doors: Door[]): boolean {
  return doors.every(
    (door) =>
      typeof door.locked === 'boolean' &&
      door.clearanceLevel >= 0 &&
      door.clearanceLevel <= 5 &&
      door.tiles.length > 0,
  )
}
