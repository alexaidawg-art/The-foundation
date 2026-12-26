// HC-01: ordinary arithmetic and a seeded random pick. The vocabulary is borrowed from Orch-OR,
// but nothing here is a quantum process.
export interface OrchOrState {
  amplitudes: number[]
  phases: number[]
  coherence: number
  collapsed: boolean
  observedIndex: number | null
  rng: number
  time: number
}

const OMEGA = [0.7, 1.1, 1.6, 2.2, 2.9, 3.5, 4.1, 4.8]

export function createOrchOrState(seed = 2026): OrchOrState {
  const n = OMEGA.length
  const amplitudes = Array.from({ length: n }, () => 1 / Math.sqrt(n))
  const phases = Array.from({ length: n }, (_, i) => (i * Math.PI) / n)
  return { amplitudes, phases, coherence: 0.92, collapsed: false, observedIndex: null, rng: seed >>> 0, time: 0 }
}

function normalize(amplitudes: number[]): number[] {
  const sum = amplitudes.reduce((acc, a) => acc + a * a, 0) || 1
  const scale = 1 / Math.sqrt(sum)
  return amplitudes.map((a) => a * scale)
}

export function tickOrchOr(state: OrchOrState, dt: number, observed: boolean, random?: () => number): OrchOrState {
  const next: OrchOrState = {
    amplitudes: [...state.amplitudes],
    phases: [...state.phases],
    coherence: state.coherence,
    collapsed: state.collapsed,
    observedIndex: state.observedIndex,
    rng: state.rng,
    time: state.time + dt,
  }

  if (observed) {
    next.coherence = Math.max(0.04, next.coherence * Math.exp(-3.4 * dt))
    if (!next.collapsed && next.coherence < 0.28) {
      const weights = next.amplitudes.map((a) => a * a)
      next.rng = (Math.imul(next.rng, 1664525) + 1013904223) >>> 0
      let pick = random ? random() : next.rng / 0x100000000
      let idx = 0
      for (let i = 0; i < weights.length; i++) {
        pick -= weights[i]
        if (pick <= 0) {
          idx = i
          break
        }
        idx = i
      }
      next.amplitudes = next.amplitudes.map((_, i) => (i === idx ? 1 : 0))
      next.collapsed = true
      next.observedIndex = idx
    }
  } else {
    next.collapsed = false
    next.observedIndex = null
    next.coherence = Math.min(1, next.coherence + 0.4 * dt)
    for (let i = 0; i < next.phases.length; i++) {
      next.phases[i] = (next.phases[i] + OMEGA[i] * dt) % (Math.PI * 2)
      const neighbor = next.amplitudes[(i + 1) % next.amplitudes.length]
      next.amplitudes[i] += dt * (0.9 * (neighbor - next.amplitudes[i]) + 0.6 * Math.sin(next.phases[i]))
    }
    next.amplitudes = normalize(next.amplitudes.map((a) => Math.max(0.02, a)))
  }
  return next
}

export function orchOrReport(state: OrchOrState): string {
  if (state.collapsed && state.observedIndex !== null) {
    return `Observed: a seeded random draw selected state ${state.observedIndex + 1} of ${state.amplitudes.length}.`
  }
  const likeliest = Math.max(...state.amplitudes.map((a) => a * a))
  return `No state selected. The likeliest of ${state.amplitudes.length} has probability ${likeliest.toFixed(2)}; the coherence variable is ${state.coherence.toFixed(2)}.`
}

export function orchOrWaveform(state: OrchOrState): number[] {
  return state.amplitudes.map((a, i) => a * Math.cos(state.phases[i]) * state.coherence)
}
