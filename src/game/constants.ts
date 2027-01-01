export const TILE_SIZE = 16
export const MAP_W = 116
export const MAP_H = 56
export const VIEW_W = 640
export const VIEW_H = 360
export const PLAYER_SPEED = 52
export const NPC_SPEED = 34
export const INTERACT_RANGE = 22

/** Floor tiles below the command room's world map, where the O5 council is called. */
export const COUNCIL_TILES = [6, 7, 8, 9].map((x) => ({ x, y: 34 }))

export const DEFAULT_LLM: {
  enabled: boolean
  endpoint: string
  model: string
  apiKey: string
} = {
  enabled: true,
  endpoint: 'http://localhost:11434/v1/chat/completions',
  model: 'llama3.2',
  apiKey: '',
}

export const ROLE_LABEL: Record<string, string> = {
  guard: 'Security Guard',
  scientist: 'Researcher',
  doctor: 'Medical Doctor',
  operator: 'Control Operator',
  technician: 'Technician',
  classd: 'Class-D Personnel',
}
