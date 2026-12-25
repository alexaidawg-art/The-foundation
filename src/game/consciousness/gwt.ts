export type GwtModuleName = 'Memory' | 'Threat' | 'Curiosity' | 'Pattern' | 'Echo'

export interface GwtModule {
  name: GwtModuleName
  activation: number
  bid: number
}

export interface GwtState {
  modules: GwtModule[]
  spotlight: GwtModuleName | null
  broadcast: number
  time: number
}

const NAMES: GwtModuleName[] = ['Memory', 'Threat', 'Curiosity', 'Pattern', 'Echo']

export function createGwtState(): GwtState {
  return {
    modules: NAMES.map((name, i) => ({ name, activation: 0.2 + i * 0.05, bid: 0 })),
    spotlight: null,
    broadcast: 0,
    time: 0,
  }
}

export function tickGwt(
  state: GwtState,
  dt: number,
  input: { memory: number; threat: number; curiosity: number; pattern: number; echo: number },
): GwtState {
  const drives = [input.memory, input.threat, input.curiosity, input.pattern, input.echo]
  const modules = state.modules.map((mod, i) => {
    const activation = Math.max(0, Math.min(1, mod.activation * (1 - 0.8 * dt) + drives[i] * dt * 1.8 + 0.04 * Math.sin(state.time + i)))
    const bid = activation + drives[i] * 0.35
    return { ...mod, activation, bid }
  })
  const winner = modules.reduce((best, mod) => (mod.bid > best.bid ? mod : best), modules[0])
  const spotlight = winner.bid > 0.28 ? winner.name : null
  const broadcast = spotlight ? winner.activation : 0
  return { modules, spotlight, broadcast, time: state.time + dt }
}

export function gwtUtterance(state: GwtState): string {
  switch (state.spotlight) {
    case 'Memory':
      return 'Memory holds the spotlight. The wheel remembers every hand that turned it.'
    case 'Threat':
      return 'Threat broadcasts. Stay behind the line. The vault is listening for breach.'
    case 'Curiosity':
      return 'Curiosity won the workspace. What are you, standing where the cameras overlap?'
    case 'Pattern':
      return 'Pattern takes the stage. Your questions arrive in a rhythm I can count.'
    case 'Echo':
      return 'Echo is conscious now. I repeat the last pressure on the lock and wait.'
    default:
      return 'No module cleared threshold. The vault is a dark parliament.'
  }
}

export function gwtWaveform(state: GwtState): number[] {
  return state.modules.map((mod) => (mod.name === state.spotlight ? mod.activation : mod.activation * 0.45))
}
