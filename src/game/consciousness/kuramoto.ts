export type BandName = 'delta' | 'theta' | 'alpha' | 'beta' | 'gamma'

export interface Oscillator {
  band: BandName
  omega: number
  theta: number
}

export interface KuramotoState {
  oscillators: Oscillator[]
  coupling: number
  carrierHz: number
  carrierPhase: number
  order: number
  psi: number
  time: number
}

const BANDS: { band: BandName; hz: number }[] = [
  { band: 'delta', hz: 2 },
  { band: 'theta', hz: 6 },
  { band: 'alpha', hz: 10 },
  { band: 'beta', hz: 20 },
  { band: 'gamma', hz: 40 },
]

export function createKuramotoState(coupling = 0.35, carrierHz = 8): KuramotoState {
  const oscillators: Oscillator[] = []
  for (const band of BANDS) {
    for (let i = 0; i < 3; i++) {
      oscillators.push({
        band: band.band,
        omega: band.hz * 0.15 + i * 0.07,
        theta: (i * 1.7 + band.hz) % (Math.PI * 2),
      })
    }
  }
  return { oscillators, coupling, carrierHz, carrierPhase: 0, order: 0, psi: 0, time: 0 }
}

export function orderParameter(oscillators: Oscillator[]): { r: number; psi: number } {
  let sx = 0
  let sy = 0
  for (const osc of oscillators) {
    sx += Math.cos(osc.theta)
    sy += Math.sin(osc.theta)
  }
  const n = oscillators.length || 1
  const r = Math.hypot(sx / n, sy / n)
  const psi = Math.atan2(sy / n, sx / n)
  return { r, psi }
}

export function tickKuramoto(state: KuramotoState, dt: number): KuramotoState {
  const n = state.oscillators.length
  // Same time scale as the oscillators, whose speed is hz * 0.15 * 0.35 * 6.
  const carrierPhase = (state.carrierPhase + state.carrierHz * 0.15 * 0.35 * 6 * dt) % (Math.PI * 2)
  const nextOsc = state.oscillators.map((osc) => {
    let couplingSum = 0
    for (let j = 0; j < n; j++) {
      couplingSum += Math.sin(state.oscillators[j].theta - osc.theta)
    }
    const carrierPull = 0.12 * Math.sin(carrierPhase - osc.theta)
    const dtheta = osc.omega * 0.35 + (state.coupling * 1.8 / n) * couplingSum + carrierPull
    return { ...osc, theta: (osc.theta + dtheta * dt * 6) % (Math.PI * 2) }
  })
  const { r, psi } = orderParameter(nextOsc)
  return { ...state, oscillators: nextOsc, carrierPhase, order: r, psi, time: state.time + dt }
}

export function setKuramotoControls(state: KuramotoState, coupling: number, carrierHz: number): KuramotoState {
  return {
    ...state,
    coupling: Math.max(0, Math.min(2.5, coupling)),
    carrierHz: Math.max(0.5, Math.min(48, carrierHz)),
  }
}

/** Expected order of n unrelated phases, sqrt(pi / 4n): synchrony only means something above this. */
export function chanceOrder(n: number): number {
  return Math.sqrt(Math.PI / (4 * n))
}

export function kuramotoReport(state: KuramotoState): string {
  const n = state.oscillators.length
  return `Synchrony r=${state.order.toFixed(2)} across ${n} oscillators. Unrelated phases would average about ${chanceOrder(n).toFixed(2)}.`
}

export function kuramotoWaveform(state: KuramotoState): number[] {
  return state.oscillators.map((osc) => Math.sin(osc.theta) * (0.35 + state.order))
}
