export interface IitState {
  nodes: number[]
  weights: number[][]
  history: number[][]
  phi: number
  fragmented: boolean
  time: number
}

const N = 6

function zeros(): number[][] {
  return Array.from({ length: N }, () => Array.from({ length: N }, () => 0))
}

export function createIitState(): IitState {
  const weights = zeros()
  for (let i = 0; i < N; i++) {
    for (let j = 0; j < N; j++) {
      if (i === j) continue
      weights[i][j] = 0.18 + ((i * 3 + j) % 5) * 0.04
    }
  }
  return {
    nodes: [0.2, -0.1, 0.35, 0.05, -0.22, 0.14],
    weights,
    history: [],
    phi: 0.4,
    fragmented: false,
    time: 0,
  }
}

function sigmoid(x: number): number {
  return Math.tanh(x)
}

export function estimatePhi(nodes: number[], weights: number[][]): number {
  let whole = 0
  let pairs = 0
  for (let i = 0; i < N; i++) {
    for (let j = i + 1; j < N; j++) {
      const coupling = (Math.abs(weights[i][j]) + Math.abs(weights[j][i])) / 2
      whole += coupling * (1 - Math.abs(nodes[i] - nodes[j]) * 0.35)
      pairs++
    }
  }
  const left = nodes.slice(0, 3)
  const right = nodes.slice(3)
  const part =
    left.reduce((a, b) => a + Math.abs(b), 0) / 3 + right.reduce((a, b) => a + Math.abs(b), 0) / 3
  const integration = whole / (pairs || 1)
  const phi = Math.max(0, integration - part * 0.08)
  return Math.min(1.5, phi)
}

export function tickIit(
  state: IitState,
  dt: number,
  stimulus: { sonar: number; light: number; dialogue: number },
): IitState {
  const drive = stimulus.sonar * 0.7 + stimulus.light * 0.4 + stimulus.dialogue * 0.55
  const nodes = state.nodes.map((value, i) => {
    let input = drive * Math.sin(state.time * 1.3 + i)
    for (let j = 0; j < N; j++) input += state.weights[j][i] * state.nodes[j]
    return sigmoid(value * 0.55 + input * dt * 3.2)
  })
  const weights = state.weights.map((row, i) =>
    row.map((w, j) => {
      if (i === j) return 0
      const hebb = nodes[i] * nodes[j] * 0.04 * dt
      const decay = stimulus.sonar > 0.8 ? -0.03 * dt : 0.01 * dt
      return Math.max(0.02, Math.min(0.85, w + hebb + decay))
    }),
  )
  const phi = estimatePhi(nodes, weights)
  const history = [...state.history, nodes].slice(-24)
  return {
    nodes,
    weights,
    history,
    phi,
    fragmented: phi < 0.28,
    time: state.time + dt,
  }
}

export function iitUtterance(state: IitState): string {
  if (state.fragmented) {
    const shards = ['cold glass', 'a fin of dark', 'pressure without a body', 'the ping came back wrong']
    return shards[Math.floor(state.time * 3) % shards.length]
  }
  if (state.phi > 0.7) {
    return `Integrated field Φ=${state.phi.toFixed(2)}. The tank is one thought: you are a pressure change I can model.`
  }
  return `Causal weave holding at Φ=${state.phi.toFixed(2)}. Dream-shards are binding into a single depth.`
}

export function iitWaveform(state: IitState): number[] {
  return state.nodes.map((n) => n)
}
