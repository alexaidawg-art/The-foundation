// HC-06: a bounded, deterministic sensorimotor forward model.
// The controller sees the target and its own estimate, never the true mapping.
export type Sign = -1 | 1

export interface MirrorTrial {
  trial: number
  target: Sign
  action: Sign
  prediction: Sign
  outcome: Sign
  mapping: Sign
  monitor: boolean
  estimateBefore: number
  estimateAfter: number
  success: boolean
}

export interface MirrorState {
  seed: number
  rng: number
  mapping: Sign
  monitor: boolean
  estimate: number
  count: number
  successes: number
  history: MirrorTrial[]
}

export const MIRROR_BASELINE = 6
export const MIRROR_REVERSAL = 12
const HISTORY_LIMIT = 48

export function createMirrorState(seed = 2026, monitor = true): MirrorState {
  const normalized = seed >>> 0
  return { seed: normalized, rng: normalized, mapping: 1, monitor, estimate: 1, count: 0, successes: 0, history: [] }
}

export function stepMirror(state: MirrorState): MirrorState {
  // Identical seeds produce identical target schedules across interventions.
  const rng = (Math.imul(state.rng, 1664525) + 1013904223) >>> 0
  const target: Sign = rng >= 0x80000000 ? 1 : -1
  const predictedMapping: Sign = state.estimate >= 0 ? 1 : -1
  const action = (target * predictedMapping) as Sign
  const prediction = (action * predictedMapping) as Sign
  const outcome = (action * state.mapping) as Sign
  // Learn the action-to-outcome relation using only observed feedback.
  const estimate = state.monitor ? 0.5 * state.estimate + 0.5 * action * outcome : state.estimate
  const success = target === outcome
  const trial: MirrorTrial = {
    trial: state.count + 1, target, action, prediction, outcome, mapping: state.mapping,
    monitor: state.monitor, estimateBefore: state.estimate, estimateAfter: estimate, success,
  }
  return {
    ...state, rng, estimate, count: trial.trial,
    successes: state.successes + Number(success),
    history: [...state.history, trial].slice(-HISTORY_LIMIT),
  }
}

export interface MirrorExperiment {
  seed: number
  adaptive: MirrorTrial[]
  frozen: MirrorTrial[]
  adaptiveHits: number
  frozenHits: number
}

export function runMirrorExperiment(seed = 2026): MirrorExperiment {
  let adaptive = createMirrorState(seed)
  let frozen = createMirrorState(seed, false)
  for (let i = 0; i < MIRROR_BASELINE + MIRROR_REVERSAL; i++) {
    if (i === MIRROR_BASELINE) {
      adaptive = { ...adaptive, mapping: -1 }
      frozen = { ...frozen, mapping: -1 }
    }
    adaptive = stepMirror(adaptive)
    frozen = stepMirror(frozen)
  }
  return {
    seed: adaptive.seed, adaptive: adaptive.history, frozen: frozen.history,
    adaptiveHits: adaptive.history.slice(MIRROR_BASELINE).filter((t) => t.success).length,
    frozenHits: frozen.history.slice(MIRROR_BASELINE).filter((t) => t.success).length,
  }
}

export function mirrorUtterance(state: MirrorState): string {
  const t = state.history.at(-1)
  if (!t) return 'Ready. Step a trial to test the controller’s prediction against its actual movement.'
  const side = (sign: Sign) => sign === -1 ? 'left' : 'right'
  return `Trial ${t.trial}: target ${side(t.target)}, command ${side(t.action)}, predicted ${side(t.prediction)}, observed ${side(t.outcome)}. ${t.success ? 'Hit.' : 'Miss.'}`
}
