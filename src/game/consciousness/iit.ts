// HC-03: six recurrently connected units and one well-defined integration measure.
// The measure is not Φ from Integrated Information Theory. It asks: if the network is cut into
// two groups at its weakest point, how much of the input its units receive is lost?
export interface IitState {
  nodes: number[]
  weights: number[][]
  integration: number
  /** Control condition: every link between units 1-3 and units 4-6 is removed. */
  severed: boolean
  time: number
}

const N = 6
const HALF = 3
const RATE = 3
const RECURRENT_GAIN = 0.6
const LEARNING = 0.01
const RELAXATION = 0.05

function restingWeight(i: number, j: number): number {
  return i === j ? 0 : 0.18 + ((i * 3 + j) % 5) * 0.04
}

export function restingWeights(): number[][] {
  return Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_, j) => restingWeight(i, j)))
}

const crossesHalves = (i: number, j: number) => (i < HALF) !== (j < HALF)

/** The links actually in use: the learned weights, minus the cut ones in the control condition. */
export function activeWeights(weights: number[][], severed: boolean): number[][] {
  return severed ? weights.map((row, i) => row.map((w, j) => (crossesHalves(i, j) ? 0 : w))) : weights
}

/**
 * Smallest RMS input lost over all 31 ways of cutting the units into two groups.
 * Zero when the units are silent, and zero when any group is disconnected from the rest.
 */
export function minimumCutLoss(nodes: number[], weights: number[][]): number {
  let smallest = Infinity
  // Unit 0 always stays in the first group, so each split is counted once.
  for (let mask = 1; mask < 1 << (N - 1); mask++) {
    const group = (i: number) => (i === 0 ? 0 : (mask >> (i - 1)) & 1)
    let sum = 0
    for (let i = 0; i < N; i++) {
      let lost = 0
      for (let j = 0; j < N; j++) if (group(i) !== group(j)) lost += weights[j][i] * nodes[j]
      sum += lost * lost
    }
    smallest = Math.min(smallest, Math.sqrt(sum / N))
  }
  return smallest
}

export function createIitState(): IitState {
  const nodes = Array.from({ length: N }, () => 0)
  return { nodes, weights: restingWeights(), integration: 0, severed: false, time: 0 }
}

export function tickIit(
  state: IitState,
  dt: number,
  stimulus: { sonar: number; light: number; dialogue: number },
): IitState {
  const drive = stimulus.sonar * 0.7 + stimulus.light * 0.4 + stimulus.dialogue * 0.55
  const links = activeWeights(state.weights, state.severed)
  const nodes = state.nodes.map((value, i) => {
    let input = drive * Math.sin(state.time * 1.3 + i)
    for (let j = 0; j < N; j++) input += RECURRENT_GAIN * links[j][i] * state.nodes[j]
    return value + dt * RATE * (Math.tanh(input) - value)
  })
  // Links strengthen between co-active units and otherwise relax to where they started.
  const weights = state.weights.map((row, i) =>
    row.map((w, j) => {
      if (i === j) return 0
      const change = LEARNING * nodes[i] * nodes[j] + RELAXATION * (restingWeight(i, j) - w)
      return Math.max(0, Math.min(0.85, w + change * dt))
    }),
  )
  const integration = minimumCutLoss(nodes, activeWeights(weights, state.severed))
  return { ...state, nodes, weights, integration, time: state.time + dt }
}

export function iitReport(state: IitState): string {
  const activity = Math.sqrt(state.nodes.reduce((sum, n) => sum + n * n, 0) / N)
  return `Unit activity ${activity.toFixed(2)}. Cutting the network at its weakest point would remove ${state.integration.toFixed(3)} of input per unit (RMS).${
    state.severed ? ' Control: the two halves are disconnected, so this must be 0.' : ''}`
}

export function iitWaveform(state: IitState): number[] {
  return [...state.nodes]
}
