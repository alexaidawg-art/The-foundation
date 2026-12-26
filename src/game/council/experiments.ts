// The only experiments the council or the player can order. Every setting is typed and bounded,
// and every outcome is one number from 0 to 1, computed here and nowhere else.
import { createGwtState, tickGwt } from '../consciousness/gwt'
import { createKuramotoState, setKuramotoControls, tickKuramoto } from '../consciousness/kuramoto'

export type ExperimentId = 'mirror' | 'rift' | 'vault'

export interface Setting {
  key: string
  label: string
  min: number
  max: number
  step: number
}

export interface Command {
  experiment: ExperimentId
  settings: Record<string, number>
}

interface Experiment {
  title: string
  about: string
  outcome: string
  settings: Setting[]
  run: (settings: Record<string, number>, seed: number) => number
}

/** Small seeded generator (mulberry32), so a recorded run can be replayed exactly. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length

function noisyReversal(s: Record<string, number>, seed: number): number {
  const random = seededRandom(seed)
  let hits = 0
  const replicates = 40
  for (let r = 0; r < replicates; r++) {
    let estimate = 1
    for (let trial = 0; trial < 18; trial++) {
      const mapping = trial < 6 ? 1 : -1
      const target = random() < 0.5 ? -1 : 1
      const action = target * (estimate >= 0 ? 1 : -1)
      const outcome = action * mapping * (random() < s.noise ? -1 : 1)
      estimate += s.learning * (action * outcome - estimate)
      if (trial >= 6 && outcome === target) hits++
    }
  }
  return hits / (replicates * 12)
}

function synchrony(s: Record<string, number>, seed: number): number {
  const random = seededRandom(seed)
  const samples: number[] = []
  for (let r = 0; r < 5; r++) {
    let state = setKuramotoControls(createKuramotoState(), s.coupling, s.carrier)
    state = { ...state, oscillators: state.oscillators.map((o) => ({ ...o, theta: random() * Math.PI * 2 })) }
    for (let i = 0; i < 60 * 30; i++) {
      state = tickKuramoto(state, 1 / 60)
      if (i >= 60 * 15) samples.push(state.order)
    }
  }
  return mean(samples)
}

function broadcastReach(s: Record<string, number>): number {
  let state = { ...createGwtState(), connected: s.broadcast === 1 }
  const input = { memory: 0.25, threat: s.alarm, curiosity: 0.3, pattern: 0, echo: 0.15 }
  for (let i = 0; i < 600; i++) state = tickGwt(state, 1 / 60, input)
  return mean(state.modules.filter((m) => m.name !== 'Threat').map((m) => m.activation))
}

export const EXPERIMENTS: Record<ExperimentId, Experiment> = {
  mirror: {
    title: 'HC-06 noisy reversal',
    about: 'A controller must hit left or right targets. After 6 trials its controls are reversed. It keeps a running estimate of what its commands do.',
    outcome: 'share of the 12 trials after the reversal that hit the target',
    settings: [
      { key: 'noise', label: 'chance that a movement is randomly flipped', min: 0, max: 0.4, step: 0.05 },
      { key: 'learning', label: 'how strongly each result changes the estimate', min: 0, max: 1, step: 0.05 },
    ],
    run: noisyReversal,
  },
  rift: {
    title: 'HC-02 synchrony',
    about: '15 oscillators with different natural speeds start at random phases and pull on each other.',
    outcome: 'average synchrony, from 0 (unrelated) to 1 (identical)',
    settings: [
      { key: 'coupling', label: 'strength of the pull', min: 0, max: 2.5, step: 0.05 },
      { key: 'carrier', label: 'frequency of a weak outside signal in Hz', min: 0.5, max: 48, step: 0.5 },
    ],
    run: synchrony,
  },
  vault: {
    title: 'HC-05 broadcast reach',
    about: 'Five modules compete. If the strongest passes a threshold, its level is broadcast and raises the others.',
    outcome: 'average level of the 4 modules other than Threat after 10 seconds',
    settings: [
      { key: 'alarm', label: 'input to the Threat module', min: 0, max: 1, step: 0.05 },
      { key: 'broadcast', label: 'broadcast link, 1 connected or 0 cut', min: 0, max: 1, step: 1 },
    ],
    run: broadcastReach,
  },
}

export const EXPERIMENT_IDS = Object.keys(EXPERIMENTS) as ExperimentId[]

export function toNumber(value: unknown): number | null {
  const n = typeof value === 'number' ? value : typeof value === 'string' && value.trim() !== '' ? Number(value) : NaN
  return Number.isFinite(n) ? n : null
}

/** Returns a clean command, or the reason it was refused. Out-of-range values are refused, not adjusted. */
export function validateCommand(raw: unknown): Command | string {
  const input = raw as { experiment?: unknown; settings?: unknown } | null
  const id = EXPERIMENT_IDS.find((e) => e === input?.experiment)
  if (!id) return `experiment must be one of: ${EXPERIMENT_IDS.join(', ')}`
  const given = (input?.settings ?? {}) as Record<string, unknown>
  const settings: Record<string, number> = {}
  for (const s of EXPERIMENTS[id].settings) {
    const value = toNumber(given[s.key])
    if (value === null) return `settings.${s.key} must be a number`
    if (value < s.min || value > s.max) return `settings.${s.key} must be from ${s.min} to ${s.max}`
    settings[s.key] = Number((s.min + Math.round((value - s.min) / s.step) * s.step).toFixed(4))
  }
  return { experiment: id, settings }
}

export function describeCommand(command: Command): string {
  const settings = EXPERIMENTS[command.experiment].settings.map((s) => `${s.key} ${command.settings[s.key]}`)
  return `${command.experiment}: ${settings.join(', ')}`
}

export function runCommand(command: Command, seed: number): number {
  return Number(EXPERIMENTS[command.experiment].run(command.settings, seed).toFixed(4))
}
