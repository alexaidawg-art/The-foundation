// HC-05: a minimal global-workspace competition. Modules compete; a winner above threshold
// is broadcast back to every other module. Cutting the broadcast is the control condition.
export type GwtModuleName = 'Memory' | 'Threat' | 'Curiosity' | 'Pattern' | 'Echo'

export interface GwtModule {
  name: GwtModuleName
  activation: number
  /** Input this module got from the workspace on the last step. */
  received: number
}

export interface GwtState {
  modules: GwtModule[]
  spotlight: GwtModuleName | null
  broadcast: number
  /** False in the control condition: a winner is still chosen but nobody receives it. */
  connected: boolean
  time: number
}

const NAMES: GwtModuleName[] = ['Memory', 'Threat', 'Curiosity', 'Pattern', 'Echo']
const RATE = 1.6
export const IGNITION = 0.4
const BROADCAST_GAIN = 0.2
const SWITCH_MARGIN = 0.05

export function createGwtState(): GwtState {
  return {
    modules: NAMES.map((name) => ({ name, activation: 0, received: 0 })),
    spotlight: null,
    broadcast: 0,
    connected: true,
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
    const received = state.connected && mod.name !== state.spotlight ? BROADCAST_GAIN * state.broadcast : 0
    const activation = mod.activation + dt * RATE * (drives[i] + received - mod.activation)
    return { ...mod, received, activation: Math.max(0, Math.min(1, activation)) }
  })
  const strongest = modules.reduce((best, mod) => (mod.activation > best.activation ? mod : best), modules[0])
  const holder = modules.find((mod) => mod.name === state.spotlight)
  // The holder keeps the workspace unless clearly beaten, so near ties do not flicker.
  const winner = holder && strongest.activation < holder.activation + SWITCH_MARGIN ? holder : strongest
  const ignited = winner.activation >= IGNITION
  return {
    ...state,
    modules,
    spotlight: ignited ? winner.name : null,
    broadcast: ignited ? winner.activation : 0,
    time: state.time + dt,
  }
}

export function gwtReport(state: GwtState): string {
  if (!state.spotlight) return `No module is above the ${IGNITION.toFixed(2)} threshold, so nothing is broadcast.`
  const winner = `${state.spotlight} is above threshold at ${state.broadcast.toFixed(2)}`
  return state.connected
    ? `${winner} and is being broadcast to the other ${state.modules.length - 1} modules.`
    : `${winner}. Control: the broadcast is cut, so the other modules receive nothing.`
}

export function gwtWaveform(state: GwtState): number[] {
  return state.modules.map((mod) => mod.activation)
}
