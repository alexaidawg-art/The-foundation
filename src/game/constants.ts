export const TILE_SIZE = 16
export const MAP_W = 80
export const MAP_H = 56
export const VIEW_W = 640
export const VIEW_H = 360
export const PLAYER_SPEED = 52
export const NPC_SPEED = 34
export const INTERACT_RANGE = 22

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
