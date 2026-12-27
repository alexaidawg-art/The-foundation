export interface ActiveInferenceState {
  prediction: number[]
  model: number[]
  surprise: number
  freeEnergy: number
  lastObservation: number[]
  time: number
}

const DIM = 5

export function createActiveInferenceState(): ActiveInferenceState {
  return {
    prediction: [0.2, 0.2, 0.1, 0.15, 0.1],
    model: [0.25, 0.2, 0.18, 0.16, 0.12],
    surprise: 0.05,
    freeEnergy: 0.08,
    lastObservation: [0.2, 0.2, 0.1, 0.15, 0.1],
    time: 0,
  }
}

export function observeStimulus(input: {
  light: number
  proximity: number
  speech: number
  novelty: number
  watering: number
}): number[] {
  return [input.light, input.proximity, input.speech, input.novelty, input.watering]
}

export function tickActiveInference(state: ActiveInferenceState, dt: number, observation: number[]): ActiveInferenceState {
  const obs = observation.length === DIM ? observation : state.lastObservation
  const prediction = state.prediction.map((p, i) => p + (state.model[i] - p) * Math.min(1, dt * 1.4))
  let surprise = 0
  for (let i = 0; i < DIM; i++) {
    const err = obs[i] - prediction[i]
    surprise += err * err
  }
  surprise = Math.sqrt(surprise / DIM)
  const complexity = state.model.reduce((acc, m) => acc + m * m, 0) / DIM
  const freeEnergy = surprise + 0.15 * complexity
  const model = state.model.map((m, i) => {
    const err = obs[i] - prediction[i]
    return Math.max(0, Math.min(1, m + err * 0.35 * dt * 4))
  })
  const nextPrediction = prediction.map((p, i) => p + (obs[i] - p) * Math.min(1, 0.55 * dt * 4))
  return {
    prediction: nextPrediction,
    model,
    surprise,
    freeEnergy,
    lastObservation: [...obs],
    time: state.time + dt,
  }
}

const CHANNELS = ['light', 'proximity', 'speech', 'novelty', 'water']

export function activeInferenceReport(state: ActiveInferenceState): string {
  const errors = state.prediction.map((p, i) => Math.abs(state.lastObservation[i] - p))
  const worst = errors.indexOf(Math.max(...errors))
  if (state.surprise < 0.02) return `Prediction error ${state.surprise.toFixed(2)}: the inputs match the model.`
  return `Prediction error ${state.surprise.toFixed(2)}, largest for ${CHANNELS[worst]}. The model is adjusting toward its inputs.`
}

export function activeInferenceWaveform(state: ActiveInferenceState): number[] {
  return state.prediction.map((p, i) => p - state.lastObservation[i])
}
