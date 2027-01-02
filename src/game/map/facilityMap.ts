import { MAP_H, MAP_W } from '../constants'
import {
  TILE,
  type AnomalySpawn,
  type Beacon,
  type Door,
  type FacilityMap,
  type NpcSpawn,
  type PropDef,
  type RoomDef,
  type TileId,
  type TilePos,
} from '../types'

function inBounds(x: number, y: number): boolean {
  return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H
}

function setTile(tiles: TileId[][], x: number, y: number, tile: TileId): void {
  if (inBounds(x, y)) tiles[y][x] = tile
}

function fillRect(
  tiles: TileId[][],
  x: number,
  y: number,
  w: number,
  h: number,
  tile: TileId,
): void {
  for (let yy = y; yy < y + h; yy++) {
    for (let xx = x; xx < x + w; xx++) setTile(tiles, xx, yy, tile)
  }
}

function carveRoom(tiles: TileId[][], room: RoomDef): void {
  fillRect(tiles, room.x, room.y, room.w, room.h, TILE.WALL)
  fillRect(tiles, room.x + 1, room.y + 1, room.w - 2, room.h - 2, TILE.FLOOR)
}

function markFurniture(tiles: TileId[][], props: PropDef[], prop: PropDef): void {
  props.push(prop)
  if (!prop.solid) return
  for (let yy = prop.y; yy < prop.y + prop.h; yy++) {
    for (let xx = prop.x; xx < prop.x + prop.w; xx++) {
      if (inBounds(xx, yy) && (tiles[yy][xx] === TILE.FLOOR || tiles[yy][xx] === TILE.HAZARD)) {
        tiles[yy][xx] = TILE.FURNITURE
      }
    }
  }
}

function addDoor(tiles: TileId[][], doors: Door[], door: Door): void {
  for (const t of door.tiles) setTile(tiles, t.x, t.y, TILE.DOOR)
  doors.push(door)
}

function door(
  id: string,
  tiles: TilePos[],
  clearanceLevel: Door['clearanceLevel'],
  kind: Door['kind'],
  label: string,
): Door {
  return { id, tiles, open: false, locked: false, clearanceLevel, kind, label }
}

export function createFacilityMap(): FacilityMap {
  const tiles: TileId[][] = Array.from({ length: MAP_H }, () =>
    Array.from({ length: MAP_W }, () => TILE.VOID),
  )
  const doors: Door[] = []
  const props: PropDef[] = []
  const beacons: Beacon[] = []

  const rooms: RoomDef[] = [
    { id: 'generator', name: 'Generator / Power Room', label: 'POWER', x: 2, y: 2, w: 12, h: 10 },
    { id: 'chamber1', name: 'Chamber 1 — Pale Humanoid Statue', label: 'HC-01', x: 15, y: 2, w: 10, h: 10 },
    { id: 'chamber2', name: 'Chamber 2 — Dimensional Rift', label: 'HC-02', x: 26, y: 2, w: 10, h: 10 },
    { id: 'chamber3', name: 'Chamber 3 — Abyssal Tank', label: 'HC-03', x: 37, y: 2, w: 10, h: 10 },
    { id: 'chamber4', name: 'Chamber 4 — Botanical Vault', label: 'HC-04', x: 48, y: 2, w: 10, h: 10 },
    { id: 'chamber5', name: 'Chamber 5 — Wheel-Lock Vault', label: 'HC-05', x: 59, y: 2, w: 10, h: 10 },
    { id: 'servers', name: 'Server / Mainframe Room', label: 'MAINFRAME', x: 70, y: 2, w: 8, h: 10 },
    { id: 'chamber6', name: 'Chamber 6 — Counterfactual Mirror', label: 'HC-06', x: 79, y: 2, w: 11, h: 10 },
    { id: 'chamber22', name: 'Chamber 22 — The Palate', label: 'HC-22', x: 91, y: 2, w: 11, h: 10 },
    { id: 'chamber23', name: 'Chamber 23 — The Ensemble', label: 'HC-23', x: 103, y: 2, w: 11, h: 10 },
    { id: 'chamber9', name: 'Chamber 9 — The Observer', label: 'HC-09', x: 79, y: 15, w: 11, h: 12 },
    { id: 'chamber7', name: 'Chamber 7 — The Mnemosyne', label: 'HC-07', x: 79, y: 28, w: 11, h: 12 },
    { id: 'chamber18', name: 'Chamber 18 — The Perceptron', label: 'HC-18', x: 91, y: 15, w: 11, h: 12 },
    { id: 'chamber19', name: 'Chamber 19 — The Chorus', label: 'HC-19', x: 91, y: 28, w: 11, h: 12 },
    { id: 'chamber20', name: 'Chamber 20 — The Filter', label: 'HC-20', x: 103, y: 15, w: 11, h: 12 },
    { id: 'chamber21', name: 'Chamber 21 — The Ear', label: 'HC-21', x: 103, y: 28, w: 11, h: 12 },
    { id: 'chamber14', name: 'Chamber 14 — The Spotlight', label: 'HC-14', x: 17, y: 43, w: 13, h: 9 },
    { id: 'chamber15', name: 'Chamber 15 — The Blank', label: 'HC-15', x: 53, y: 43, w: 13, h: 9 },
    { id: 'patrol', name: 'Heavy Containment Patrol Corridor', label: 'HC PATROL', x: 2, y: 12, w: 112, h: 3 },
    { id: 'cryo', name: 'Bio-Research / Cryo-Tube Lab', label: 'CRYO LAB', x: 2, y: 16, w: 19, h: 11 },
    { id: 'robotics', name: 'Robotics / Analysis Lab', label: 'ROBOTICS', x: 22, y: 16, w: 13, h: 11 },
    { id: 'checkpoint', name: 'Central Security Checkpoint', label: 'CHECKPOINT', x: 36, y: 15, w: 8, h: 13 },
    { id: 'medical', name: 'Medical Bay / Infirmary', label: 'MED BAY', x: 45, y: 16, w: 14, h: 11 },
    { id: 'cafeteria', name: 'Cafeteria / Mess Hall', label: 'MESS HALL', x: 60, y: 16, w: 18, h: 11 },
    { id: 'midhall', name: 'Mid-Level Service Corridor', label: 'SERVICE', x: 2, y: 27, w: 112, h: 2 },
    { id: 'command', name: 'Command & Control Center', label: 'COMMAND', x: 2, y: 29, w: 15, h: 13 },
    { id: 'armory', name: 'Armory & Supply Storage', label: 'ARMORY', x: 18, y: 29, w: 12, h: 13 },
    { id: 'lobby', name: 'Main Reception Lobby', label: 'LOBBY', x: 31, y: 29, w: 21, h: 20 },
    { id: 'dorms', name: 'Class-D Dormitory Cells', label: 'DORMS', x: 53, y: 29, w: 13, h: 13 },
    { id: 'reactor', name: 'Reactor / Fuel Tank Room', label: 'REACTOR', x: 67, y: 29, w: 11, h: 13 },
    { id: 'entrance', name: 'South Blast Gate & Entrance Road', label: 'ENTRANCE', x: 36, y: 49, w: 11, h: 6 },
  ]

  for (const room of rooms) carveRoom(tiles, room)

  // Shared corridor floors: patrol and service halls stay open through their length.
  fillRect(tiles, 3, 13, 110, 1, TILE.FLOOR)
  fillRect(tiles, 3, 27, 110, 1, TILE.FLOOR)
  fillRect(tiles, 37, 16, 6, 11, TILE.FLOOR)
  fillRect(tiles, 32, 30, 19, 18, TILE.FLOOR)
  fillRect(tiles, 37, 50, 9, 4, TILE.ROAD)
  fillRect(tiles, 37, 49, 9, 1, TILE.FLOOR)

  // Chamber glass fronts sit on the south interior edge, facing the patrol hall.
  for (const id of ['chamber1', 'chamber2', 'chamber3', 'chamber4', 'chamber5', 'chamber6', 'chamber22', 'chamber23']) {
    const room = rooms.find((r) => r.id === id)!
    for (let xx = room.x + 1; xx < room.x + room.w - 1; xx++) {
      setTile(tiles, xx, room.y + room.h - 2, TILE.GLASS)
      setTile(tiles, xx, room.y + room.h - 1, TILE.HAZARD)
    }
    beacons.push({ x: room.x + Math.floor(room.w / 2), y: room.y })
  }
  // Chambers 9, 7, 18, 19, 20 and 21 are south of their halls, so their glass fronts face north.
  for (const [x, y] of [[79, 15], [79, 28], [91, 15], [91, 28], [103, 15], [103, 28]]) {
    for (let xx = x + 1; xx < x + 10; xx++) {
      setTile(tiles, xx, y + 1, TILE.GLASS)
      setTile(tiles, xx, y, TILE.HAZARD)
    }
    beacons.push({ x: x + 5, y: y + 11 })
  }
  // Chamber 15 opens west, onto the lobby.
  for (let yy = 44; yy < 48; yy++) {
    setTile(tiles, 53, yy, TILE.GLASS)
    setTile(tiles, 52, yy, TILE.HAZARD)
  }
  beacons.push({ x: 65, y: 47 })
  // Chamber 14 opens east, onto the other side of the lobby.
  for (let yy = 44; yy < 48; yy++) {
    setTile(tiles, 29, yy, TILE.GLASS)
    setTile(tiles, 30, yy, TILE.HAZARD)
  }
  beacons.push({ x: 17, y: 47 })
  beacons.push(
    { x: 3, y: 2 },
    { x: 76, y: 2 },
    { x: 3, y: 16 },
    { x: 76, y: 16 },
    { x: 3, y: 29 },
    { x: 76, y: 29 },
    { x: 36, y: 48 },
    { x: 51, y: 48 },
  )

  const specs: Door[] = [
    door('door-gen', [{ x: 7, y: 11 }, { x: 8, y: 11 }], 2, 'sliding', 'Power Room'),
    door('door-hc1', [{ x: 19, y: 10 }, { x: 20, y: 10 }], 4, 'containment', 'HC-01'),
    door('door-hc2', [{ x: 30, y: 10 }, { x: 31, y: 10 }], 4, 'containment', 'HC-02'),
    door('door-hc3', [{ x: 41, y: 10 }, { x: 42, y: 10 }], 4, 'containment', 'HC-03'),
    door('door-hc4', [{ x: 52, y: 10 }, { x: 53, y: 10 }], 4, 'containment', 'HC-04'),
    door('door-hc5', [{ x: 63, y: 10 }, { x: 64, y: 10 }], 5, 'containment', 'HC-05'),
    door('door-hc6', [{ x: 83, y: 10 }, { x: 84, y: 10 }], 4, 'containment', 'HC-06'),
    door('door-hc22', [{ x: 96, y: 10 }, { x: 97, y: 10 }], 4, 'containment', 'HC-22'),
    door('door-hc23', [{ x: 105, y: 10 }, { x: 106, y: 10 }], 4, 'containment', 'HC-23'),
    door('door-hc9', [{ x: 87, y: 16 }, { x: 88, y: 16 }], 4, 'containment', 'HC-09'),
    door('door-hc7', [{ x: 84, y: 29 }, { x: 85, y: 29 }], 4, 'containment', 'HC-07'),
    door('door-hc18', [{ x: 96, y: 16 }, { x: 97, y: 16 }], 4, 'containment', 'HC-18'),
    door('door-hc19', [{ x: 96, y: 29 }, { x: 97, y: 29 }], 4, 'containment', 'HC-19'),
    door('door-hc20', [{ x: 108, y: 16 }, { x: 109, y: 16 }], 4, 'containment', 'HC-20'),
    door('door-hc21', [{ x: 108, y: 29 }, { x: 109, y: 29 }], 4, 'containment', 'HC-21'),
    door('door-hc14', [{ x: 29, y: 45 }, { x: 29, y: 46 }], 4, 'containment', 'HC-14'),
    door('door-hc15', [{ x: 53, y: 45 }, { x: 53, y: 46 }], 4, 'containment', 'HC-15'),
    door('door-servers', [{ x: 73, y: 11 }, { x: 74, y: 11 }], 3, 'sliding', 'Mainframe'),
    door('door-cryo', [{ x: 10, y: 15 }, { x: 11, y: 15 }], 2, 'sliding', 'Cryo Lab'),
    door('door-robotics', [{ x: 27, y: 15 }, { x: 28, y: 15 }], 2, 'sliding', 'Robotics'),
    door('door-checkpoint-n', [{ x: 39, y: 14 }, { x: 40, y: 14 }], 3, 'checkpoint', 'North Checkpoint'),
    door('door-checkpoint-s', [{ x: 39, y: 27 }, { x: 40, y: 27 }], 2, 'checkpoint', 'South Checkpoint'),
    door('door-medical', [{ x: 51, y: 15 }, { x: 52, y: 15 }], 1, 'sliding', 'Infirmary'),
    door('door-cafe', [{ x: 68, y: 15 }, { x: 69, y: 15 }], 1, 'sliding', 'Mess Hall'),
    door('door-command', [{ x: 8, y: 28 }, { x: 9, y: 28 }], 3, 'sliding', 'Command'),
    door('door-armory', [{ x: 23, y: 28 }, { x: 24, y: 28 }], 3, 'sliding', 'Armory'),
    door('door-lobby-n', [{ x: 40, y: 28 }, { x: 41, y: 28 }], 1, 'sliding', 'Lobby North'),
    door('door-dorms', [{ x: 58, y: 28 }, { x: 59, y: 28 }], 2, 'sliding', 'Dormitory'),
    door('door-reactor', [{ x: 71, y: 28 }, { x: 72, y: 28 }], 3, 'sliding', 'Reactor'),
    door('door-cryo-s', [{ x: 10, y: 26 }, { x: 11, y: 26 }], 2, 'sliding', 'Cryo South'),
    door('door-robotics-s', [{ x: 27, y: 26 }, { x: 28, y: 26 }], 2, 'sliding', 'Robotics South'),
    door('door-medical-s', [{ x: 51, y: 26 }, { x: 52, y: 26 }], 1, 'sliding', 'Infirmary South'),
    door('door-cafe-s', [{ x: 68, y: 26 }, { x: 69, y: 26 }], 1, 'sliding', 'Mess South'),
    door('door-command-e', [{ x: 16, y: 35 }, { x: 16, y: 36 }], 2, 'sliding', 'Command East'),
    door('door-armory-w', [{ x: 18, y: 35 }, { x: 18, y: 36 }], 2, 'sliding', 'Armory West'),
    door('door-armory-e', [{ x: 29, y: 35 }, { x: 29, y: 36 }], 2, 'sliding', 'Armory East'),
    door('door-lobby-w', [{ x: 31, y: 35 }, { x: 31, y: 36 }], 1, 'sliding', 'Lobby West'),
    door('door-lobby-e', [{ x: 51, y: 35 }, { x: 51, y: 36 }], 1, 'sliding', 'Lobby East'),
    door('door-dorms-w', [{ x: 53, y: 35 }, { x: 53, y: 36 }], 2, 'sliding', 'Dorms West'),
    door('door-dorms-e', [{ x: 65, y: 35 }, { x: 65, y: 36 }], 2, 'sliding', 'Dorms East'),
    door('door-reactor-w', [{ x: 67, y: 35 }, { x: 67, y: 36 }], 3, 'sliding', 'Reactor West'),
    door('door-blast', [{ x: 40, y: 48 }, { x: 41, y: 48 }, { x: 42, y: 48 }], 1, 'blast', 'South Blast Gate'),
  ]

  // Punch a walkable throat through every doorway so open doors actually connect rooms.
  const throats: TilePos[] = [
    { x: 7, y: 12 }, { x: 8, y: 12 },
    { x: 19, y: 11 }, { x: 20, y: 11 },
    { x: 19, y: 12 }, { x: 20, y: 12 },
    { x: 30, y: 11 }, { x: 31, y: 11 },
    { x: 30, y: 12 }, { x: 31, y: 12 },
    { x: 41, y: 11 }, { x: 42, y: 11 },
    { x: 41, y: 12 }, { x: 42, y: 12 },
    { x: 52, y: 11 }, { x: 53, y: 11 },
    { x: 52, y: 12 }, { x: 53, y: 12 },
    { x: 63, y: 11 }, { x: 64, y: 11 },
    { x: 63, y: 12 }, { x: 64, y: 12 },
    { x: 83, y: 11 }, { x: 84, y: 11 },
    { x: 83, y: 12 }, { x: 84, y: 12 },
    { x: 96, y: 11 }, { x: 97, y: 11 },
    { x: 96, y: 12 }, { x: 97, y: 12 },
    { x: 105, y: 11 }, { x: 106, y: 11 },
    { x: 105, y: 12 }, { x: 106, y: 12 },
    { x: 87, y: 14 }, { x: 88, y: 14 },
    { x: 87, y: 15 }, { x: 88, y: 15 },
    { x: 96, y: 14 }, { x: 97, y: 14 },
    { x: 96, y: 15 }, { x: 97, y: 15 },
    { x: 96, y: 28 }, { x: 97, y: 28 },
    { x: 108, y: 14 }, { x: 109, y: 14 },
    { x: 108, y: 15 }, { x: 109, y: 15 },
    { x: 108, y: 28 }, { x: 109, y: 28 },
    { x: 84, y: 28 }, { x: 85, y: 28 },
    { x: 30, y: 45 }, { x: 30, y: 46 },
    { x: 31, y: 45 }, { x: 31, y: 46 },
    { x: 51, y: 45 }, { x: 51, y: 46 },
    { x: 52, y: 45 }, { x: 52, y: 46 },
    { x: 73, y: 12 }, { x: 74, y: 12 },
    { x: 10, y: 14 }, { x: 11, y: 14 },
    { x: 27, y: 14 }, { x: 28, y: 14 },
    { x: 39, y: 15 }, { x: 40, y: 15 },
    { x: 51, y: 14 }, { x: 52, y: 14 },
    { x: 68, y: 14 }, { x: 69, y: 14 },
    { x: 10, y: 27 }, { x: 11, y: 27 },
    { x: 27, y: 27 }, { x: 28, y: 27 },
    { x: 51, y: 27 }, { x: 52, y: 27 },
    { x: 68, y: 27 }, { x: 69, y: 27 },
    { x: 8, y: 29 }, { x: 9, y: 29 },
    { x: 23, y: 29 }, { x: 24, y: 29 },
    { x: 40, y: 29 }, { x: 41, y: 29 },
    { x: 58, y: 29 }, { x: 59, y: 29 },
    { x: 71, y: 29 }, { x: 72, y: 29 },
    { x: 17, y: 35 }, { x: 17, y: 36 },
    { x: 30, y: 35 }, { x: 30, y: 36 },
    { x: 52, y: 35 }, { x: 52, y: 36 },
    { x: 66, y: 35 }, { x: 66, y: 36 },
    { x: 39, y: 28 }, { x: 40, y: 28 },
    { x: 40, y: 49 }, { x: 41, y: 49 }, { x: 42, y: 49 },
  ]
  for (const t of throats) setTile(tiles, t.x, t.y, TILE.FLOOR)

  // Checkpoint needs to pierce the patrol south wall and the lobby north approach.
  setTile(tiles, 39, 14, TILE.FLOOR)
  setTile(tiles, 40, 14, TILE.FLOOR)
  setTile(tiles, 39, 27, TILE.FLOOR)
  setTile(tiles, 40, 27, TILE.FLOOR)

  for (const spec of specs) addDoor(tiles, doors, spec)

  markFurniture(tiles, props, { id: 'gen-a', kind: 'generator', x: 4, y: 4, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'gen-b', kind: 'generator', x: 8, y: 4, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'gen-console', kind: 'console', x: 4, y: 8, w: 4, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'statue', kind: 'statue', x: 18, y: 4, w: 3, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'rift', kind: 'rift', x: 29, y: 4, w: 3, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'tank', kind: 'tank', x: 39, y: 3, w: 5, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'tree', kind: 'tree', x: 51, y: 3, w: 4, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'vault', kind: 'vault', x: 61, y: 4, w: 5, h: 4, solid: true })

  markFurniture(tiles, props, { id: 'mirror', kind: 'mirror', x: 82, y: 4, w: 5, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'observer', kind: 'observer', x: 82, y: 19, w: 5, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'mnemosyne', kind: 'mnemosyne', x: 82, y: 32, w: 5, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'perceptron', kind: 'perceptron', x: 93, y: 19, w: 7, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'chorus', kind: 'chorus', x: 93, y: 32, w: 7, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'palate', kind: 'palate', x: 93, y: 4, w: 7, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'ear', kind: 'ear', x: 105, y: 32, w: 7, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'ensemble', kind: 'ensemble', x: 105, y: 3, w: 7, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'filter', kind: 'filter', x: 105, y: 19, w: 7, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'spotlight', kind: 'spotlight', x: 20, y: 45, w: 7, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'blank', kind: 'blank', x: 58, y: 45, w: 5, h: 5, solid: true })

  markFurniture(tiles, props, { id: 'rack-a', kind: 'server', x: 72, y: 4, w: 2, h: 5, solid: true })
  markFurniture(tiles, props, { id: 'rack-b', kind: 'server', x: 75, y: 4, w: 2, h: 5, solid: true })

  markFurniture(tiles, props, { id: 'cryo-1', kind: 'cryo', x: 4, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'cryo-2', kind: 'cryo', x: 7, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'cryo-3', kind: 'cryo', x: 10, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'cryo-4', kind: 'cryo', x: 13, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'cryo-bench', kind: 'console', x: 5, y: 23, w: 8, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'robot', kind: 'robot', x: 26, y: 19, w: 3, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'robo-desk', kind: 'console', x: 24, y: 23, w: 4, h: 1, solid: true })
  markFurniture(tiles, props, { id: 'robo-desk-2', kind: 'console', x: 30, y: 18, w: 3, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'bed-1', kind: 'bed', x: 47, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bed-2', kind: 'bed', x: 50, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bed-3', kind: 'bed', x: 53, y: 18, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'medcab', kind: 'medcab', x: 56, y: 18, w: 1, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'med-desk', kind: 'console', x: 47, y: 23, w: 4, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'counter', kind: 'counter', x: 62, y: 17, w: 10, h: 1, solid: true })
  markFurniture(tiles, props, { id: 'table-1', kind: 'table', x: 62, y: 19, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'table-2', kind: 'table', x: 67, y: 19, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'table-3', kind: 'table', x: 72, y: 19, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'table-4', kind: 'table', x: 62, y: 23, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'table-5', kind: 'table', x: 67, y: 23, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'table-6', kind: 'table', x: 72, y: 23, w: 3, h: 2, solid: true })

  markFurniture(tiles, props, { id: 'worldmap', kind: 'worldmap', x: 4, y: 31, w: 8, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'cmd-desk', kind: 'console', x: 4, y: 36, w: 8, h: 1, solid: true })
  markFurniture(tiles, props, { id: 'cmd-mon', kind: 'console', x: 13, y: 32, w: 2, h: 4, solid: true })

  markFurniture(tiles, props, { id: 'crates-a', kind: 'crate', x: 20, y: 31, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'crates-b', kind: 'crate', x: 25, y: 31, w: 3, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'racks', kind: 'weaponrack', x: 20, y: 36, w: 2, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'crates-c', kind: 'crate', x: 25, y: 37, w: 3, h: 2, solid: true })

  markFurniture(tiles, props, { id: 'reception', kind: 'desk', x: 38, y: 34, w: 7, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'bench-l', kind: 'bench', x: 33, y: 38, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bench-r', kind: 'bench', x: 48, y: 38, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'detector-l', kind: 'detector', x: 37, y: 44, w: 2, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'detector-r', kind: 'detector', x: 44, y: 44, w: 2, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'booth-l', kind: 'booth', x: 33, y: 45, w: 2, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'booth-r', kind: 'booth', x: 48, y: 45, w: 2, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'plant-l', kind: 'plant', x: 34, y: 32, w: 1, h: 1, solid: true })
  markFurniture(tiles, props, { id: 'plant-r', kind: 'plant', x: 48, y: 32, w: 1, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'bunk-1', kind: 'bunk', x: 55, y: 31, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bunk-2', kind: 'bunk', x: 58, y: 31, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bunk-3', kind: 'bunk', x: 61, y: 31, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bunk-4', kind: 'bunk', x: 55, y: 36, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bunk-5', kind: 'bunk', x: 58, y: 36, w: 2, h: 3, solid: true })
  markFurniture(tiles, props, { id: 'bunk-6', kind: 'bunk', x: 61, y: 36, w: 2, h: 3, solid: true })

  markFurniture(tiles, props, { id: 'tank-1', kind: 'fueltank', x: 69, y: 32, w: 2, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'tank-2', kind: 'fueltank', x: 72, y: 32, w: 2, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'tank-3', kind: 'fueltank', x: 75, y: 32, w: 2, h: 4, solid: true })
  markFurniture(tiles, props, { id: 'reactor-console', kind: 'console', x: 69, y: 38, w: 6, h: 1, solid: true })

  markFurniture(tiles, props, { id: 'scan-l', kind: 'detector', x: 37, y: 20, w: 1, h: 2, solid: true })
  markFurniture(tiles, props, { id: 'scan-r', kind: 'detector', x: 42, y: 20, w: 1, h: 2, solid: true })

  const npcSpawns: NpcSpawn[] = [
    { id: 'g1', name: 'Officer Hale', role: 'guard', x: 18, y: 13, homeRoom: 'patrol', waypoints: [{ x: 18, y: 13 }, { x: 30, y: 13 }, { x: 42, y: 13 }, { x: 54, y: 13 }, { x: 64, y: 13 }] },
    { id: 'g2', name: 'Officer Voss', role: 'guard', x: 50, y: 13, homeRoom: 'patrol', waypoints: [{ x: 64, y: 13 }, { x: 50, y: 13 }, { x: 36, y: 13 }, { x: 22, y: 13 }] },
    { id: 'g3', name: 'Sgt. Calder', role: 'guard', x: 40, y: 18, homeRoom: 'checkpoint', waypoints: [{ x: 40, y: 18 }, { x: 40, y: 24 }, { x: 39, y: 32 }] },
    { id: 'g4', name: 'Officer Rhee', role: 'guard', x: 36, y: 40, homeRoom: 'lobby', waypoints: [{ x: 36, y: 40 }, { x: 46, y: 40 }, { x: 46, y: 33 }, { x: 36, y: 33 }] },
    { id: 'g5', name: 'Officer Quinn', role: 'guard', x: 40, y: 50, homeRoom: 'entrance', waypoints: [{ x: 40, y: 50 }, { x: 42, y: 50 }] },
    { id: 's1', name: 'Dr. Imani', role: 'scientist', x: 8, y: 22, homeRoom: 'cryo', waypoints: [{ x: 8, y: 22 }, { x: 16, y: 22 }, { x: 16, y: 24 }, { x: 6, y: 24 }] },
    { id: 's2', name: 'Dr. Pell', role: 'scientist', x: 25, y: 22, homeRoom: 'robotics', waypoints: [{ x: 25, y: 22 }, { x: 31, y: 22 }, { x: 31, y: 24 }] },
    { id: 's3', name: 'Tech-Analyst Cho', role: 'scientist', x: 32, y: 21, homeRoom: 'robotics', waypoints: [{ x: 32, y: 21 }, { x: 25, y: 24 }] },
    { id: 'd1', name: 'Dr. Maren', role: 'doctor', x: 49, y: 22, homeRoom: 'medical', waypoints: [{ x: 49, y: 22 }, { x: 55, y: 22 }, { x: 55, y: 24 }] },
    { id: 'o1', name: 'Op. Briggs', role: 'operator', x: 6, y: 38, homeRoom: 'command', waypoints: [{ x: 6, y: 38 }, { x: 12, y: 38 }, { x: 12, y: 39 }] },
    { id: 'o2', name: 'Op. Sable', role: 'operator', x: 11, y: 39, homeRoom: 'command', waypoints: [{ x: 11, y: 39 }, { x: 5, y: 39 }] },
    { id: 't1', name: 'Tech Harlan', role: 'technician', x: 6, y: 9, homeRoom: 'generator', waypoints: [{ x: 6, y: 9 }, { x: 10, y: 9 }, { x: 10, y: 7 }] },
    { id: 't2', name: 'Tech Nyx', role: 'technician', x: 73, y: 9, homeRoom: 'servers', waypoints: [{ x: 73, y: 9 }, { x: 74, y: 9 }] },
    { id: 't3', name: 'Tech Rourke', role: 'technician', x: 70, y: 39, homeRoom: 'reactor', waypoints: [{ x: 70, y: 39 }, { x: 74, y: 39 }] },
    { id: 'c1', name: 'D-1142', role: 'classd', x: 64, y: 21, homeRoom: 'cafeteria', waypoints: [{ x: 64, y: 21 }, { x: 70, y: 21 }, { x: 70, y: 22 }, { x: 64, y: 22 }] },
    { id: 'c2', name: 'D-2091', role: 'classd', x: 71, y: 21, homeRoom: 'cafeteria', waypoints: [{ x: 71, y: 21 }, { x: 65, y: 22 }] },
    { id: 'c3', name: 'D-3308', role: 'classd', x: 56, y: 35, homeRoom: 'dorms', waypoints: [{ x: 56, y: 35 }, { x: 62, y: 35 }, { x: 62, y: 39 }] },
    { id: 'c4', name: 'D-4410', role: 'classd', x: 60, y: 39, homeRoom: 'dorms', waypoints: [{ x: 60, y: 39 }, { x: 56, y: 39 }] },
    { id: 'r1', name: 'Receptionist Vale', role: 'operator', x: 41, y: 33, homeRoom: 'lobby', waypoints: [{ x: 41, y: 33 }, { x: 43, y: 33 }] },
  ]

  const anomalies: AnomalySpawn[] = [
    { id: 'statue', chamber: 1, name: 'Pale Humanoid Statue', x: 19, y: 6, interactTiles: [{ x: 19, y: 12 }, { x: 20, y: 12 }, { x: 19, y: 13 }, { x: 20, y: 13 }] },
    { id: 'rift', chamber: 2, name: 'Dimensional Rift', x: 30, y: 6, interactTiles: [{ x: 30, y: 12 }, { x: 31, y: 12 }, { x: 30, y: 13 }, { x: 31, y: 13 }] },
    { id: 'abyss', chamber: 3, name: 'Abyssal Tank Entity', x: 41, y: 6, interactTiles: [{ x: 41, y: 12 }, { x: 42, y: 12 }, { x: 41, y: 13 }, { x: 42, y: 13 }] },
    { id: 'tree', chamber: 4, name: 'Living Ancient Tree', x: 52, y: 6, interactTiles: [{ x: 52, y: 12 }, { x: 53, y: 12 }, { x: 52, y: 13 }, { x: 53, y: 13 }] },
    { id: 'vault', chamber: 5, name: 'Wheel-Lock Vault', x: 63, y: 6, interactTiles: [{ x: 63, y: 12 }, { x: 64, y: 12 }, { x: 63, y: 13 }, { x: 64, y: 13 }] },
    { id: 'mirror', chamber: 6, name: 'Counterfactual Mirror', x: 84, y: 6, interactTiles: [{ x: 83, y: 12 }, { x: 84, y: 12 }, { x: 83, y: 13 }, { x: 84, y: 13 }] },
    { id: 'observer', chamber: 9, name: 'The Observer', x: 84, y: 21, interactTiles: [{ x: 87, y: 13 }, { x: 88, y: 13 }, { x: 87, y: 14 }, { x: 88, y: 14 }] },
    { id: 'mnemosyne', chamber: 7, name: 'The Mnemosyne', x: 84, y: 34, interactTiles: [{ x: 84, y: 27 }, { x: 85, y: 27 }, { x: 84, y: 28 }, { x: 85, y: 28 }] },
    { id: 'perceptron', chamber: 18, name: 'The Perceptron', x: 96, y: 21, interactTiles: [{ x: 96, y: 13 }, { x: 97, y: 13 }, { x: 96, y: 14 }, { x: 97, y: 14 }] },
    { id: 'chorus', chamber: 19, name: 'The Chorus', x: 96, y: 34, interactTiles: [{ x: 96, y: 27 }, { x: 97, y: 27 }, { x: 96, y: 28 }, { x: 97, y: 28 }] },
    { id: 'ensemble', chamber: 23, name: 'The Ensemble', x: 108, y: 5, interactTiles: [{ x: 105, y: 12 }, { x: 106, y: 12 }, { x: 105, y: 13 }, { x: 106, y: 13 }] },
    { id: 'filter', chamber: 20, name: 'The Filter', x: 108, y: 21, interactTiles: [{ x: 108, y: 13 }, { x: 109, y: 13 }, { x: 108, y: 14 }, { x: 109, y: 14 }] },
    { id: 'palate', chamber: 22, name: 'The Palate', x: 96, y: 6, interactTiles: [{ x: 96, y: 11 }, { x: 97, y: 11 }, { x: 96, y: 12 }, { x: 97, y: 12 }] },
    { id: 'ear', chamber: 21, name: 'The Ear', x: 108, y: 34, interactTiles: [{ x: 108, y: 27 }, { x: 109, y: 27 }, { x: 108, y: 28 }, { x: 109, y: 28 }] },
    { id: 'spotlight', chamber: 14, name: 'The Spotlight', x: 23, y: 47, interactTiles: [{ x: 30, y: 45 }, { x: 30, y: 46 }, { x: 31, y: 45 }, { x: 31, y: 46 }, { x: 32, y: 45 }, { x: 32, y: 46 }] },
    { id: 'blank', chamber: 15, name: 'The Blank', x: 60, y: 47, interactTiles: [{ x: 50, y: 45 }, { x: 50, y: 46 }, { x: 51, y: 45 }, { x: 51, y: 46 }, { x: 52, y: 45 }, { x: 52, y: 46 }] },
  ]

  return {
    width: MAP_W,
    height: MAP_H,
    tiles,
    rooms,
    doors,
    props,
    beacons,
    playerSpawn: { x: 41, y: 42 },
    npcSpawns,
    anomalies,
  }
}

export function roomAt(map: FacilityMap, tx: number, ty: number): RoomDef | undefined {
  const hits = map.rooms.filter((room) => tx >= room.x && ty >= room.y && tx < room.x + room.w && ty < room.y + room.h)
  return hits.sort((a, b) => a.w * a.h - b.w * b.h)[0]
}

export function mapToAscii(map: FacilityMap, openDoors = false): string {
  const glyph: Record<number, string> = {
    [TILE.VOID]: ' ',
    [TILE.WALL]: '#',
    [TILE.FLOOR]: '.',
    [TILE.DOOR]: openDoors ? '/' : '+',
    [TILE.GLASS]: '=',
    [TILE.HAZARD]: ':',
    [TILE.ROAD]: ',',
    [TILE.FURNITURE]: 'F',
    [TILE.WATER]: '~',
    [TILE.GRATE]: ';',
  }
  return map.tiles.map((row) => row.map((t) => glyph[t] ?? '?').join('')).join('\n')
}

/** The console within reach of a tile. If there are several, the nearest: chambers on both sides of a hall can overlap. */
export function anomalyNear(map: FacilityMap, tile: TilePos): AnomalySpawn | undefined {
  const far = (a: AnomalySpawn) => Math.min(...a.interactTiles.map((t) => Math.abs(t.x - tile.x) + Math.abs(t.y - tile.y)))
  return map.anomalies.filter((a) => far(a) <= 1).sort((a, b) => far(a) - far(b))[0]
}
