export const TILE = {
  VOID: 0,
  WALL: 1,
  FLOOR: 2,
  DOOR: 3,
  GLASS: 4,
  HAZARD: 5,
  ROAD: 6,
  FURNITURE: 7,
  WATER: 8,
  GRATE: 9,
} as const

export type TileId = (typeof TILE)[keyof typeof TILE]

export type ClearanceLevel = 0 | 1 | 2 | 3 | 4 | 5

export type DoorKind = 'sliding' | 'blast' | 'containment' | 'checkpoint'

export type Direction = 'up' | 'down' | 'left' | 'right'

export type NpcRole =
  | 'guard'
  | 'scientist'
  | 'doctor'
  | 'operator'
  | 'technician'
  | 'classd'

export type AnomalyId = 'statue' | 'rift' | 'abyss' | 'tree' | 'vault' | 'mirror' | 'observer' | 'mnemosyne' | 'blank' | 'spotlight' | 'perceptron' | 'chorus' | 'filter' | 'ear' | 'palate' | 'ensemble'

export interface Vec2 {
  x: number
  y: number
}

export interface TilePos {
  x: number
  y: number
}

export interface RoomDef {
  id: string
  name: string
  x: number
  y: number
  w: number
  h: number
  label: string
}

export interface Door {
  id: string
  tiles: TilePos[]
  open: boolean
  locked: boolean
  clearanceLevel: ClearanceLevel
  kind: DoorKind
  label: string
}

export interface PropDef {
  id: string
  kind: string
  x: number
  y: number
  w: number
  h: number
  solid: boolean
}

export interface Beacon {
  x: number
  y: number
}

export interface NpcSpawn {
  id: string
  name: string
  role: NpcRole
  x: number
  y: number
  homeRoom: string
  waypoints: TilePos[]
}

export interface AnomalySpawn {
  id: AnomalyId
  chamber: number
  name: string
  x: number
  y: number
  interactTiles: TilePos[]
}

export interface FacilityMap {
  width: number
  height: number
  tiles: TileId[][]
  rooms: RoomDef[]
  doors: Door[]
  props: PropDef[]
  beacons: Beacon[]
  playerSpawn: TilePos
  npcSpawns: NpcSpawn[]
  anomalies: AnomalySpawn[]
}

export interface Actor {
  id: string
  x: number
  y: number
  dir: Direction
  moving: boolean
}

export interface ChatTurn {
  role: 'player' | 'npc' | 'system'
  text: string
}

export interface LlmSettings {
  enabled: boolean
  endpoint: string
  model: string
  apiKey: string
}

export interface ConsciousnessSnapshot {
  id: AnomalyId
  title: string
  theory: string
  metrics: Record<string, number>
  labels: Record<string, string>
  waveform: number[]
  nodes?: number[]
  /** What a seeing chamber sees: brightness and group number per cell. */
  grid?: { size: number; light: number[]; groups: number[] }
  modules?: { name: string; activation: number; winner: boolean }[]
  /** Plain statement of measured values. Never first person, never a claim of experience. */
  report: string
  status: string
}
