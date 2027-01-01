// HC-23 in the chamber: one creature, with any of the three parts left out.
import { ENSEMBLE_LIFE, makeEnsemble, PART_LABELS, PARTS, type Build, type Ensemble, type Surroundings } from './ensemble'
import { PACES, RECENT } from './filterLive'
import { live } from './gatekeeper'

export interface LiveEnsemble { seed: number; around: Surroundings; self: Ensemble; speed: number; owed: number; recent: number[]; sum: number }

export function createLiveEnsemble(seed = 2026, build: Build = '111', around: Surroundings = 'noisy', speed = PACES[0]): LiveEnsemble {
  return { seed, around, self: makeEnsemble(seed, build, around), speed, owed: 0, recent: [], sum: 0 }
}

export function tickEnsemble(state: LiveEnsemble, dt: number): void {
  const { gate } = state.self
  state.owed += dt * state.speed
  for (; state.owed >= 1; state.owed--) {
    const worth = live(gate, true, ENSEMBLE_LIFE)
    const at = (gate.moment - 1) % RECENT
    state.sum += worth - (state.recent[at] ?? 0)
    state.recent[at] = worth
  }
}

export const ensembleWorth = (state: LiveEnsemble) => (state.recent.length ? (state.sum / state.recent.length) * 100 : 0)

export function ensembleReport(state: LiveEnsemble): string {
  const { build, gate, hunches, speaking } = state.self
  const parts = PARTS.filter((_, i) => build[i] === '1').map((p) => PART_LABELS[p].toLowerCase())
  const hunch = build[1] === '1' ? ` The hunch has steered ${hunches.toLocaleString('en')} times and is ${speaking ? 'active' : 'silent'} now.` : ''
  return `Moment ${gate.moment.toLocaleString('en')} of ${ENSEMBLE_LIFE.toLocaleString('en')} in a full life. ${state.around === 'noisy' ? 'Twenty phantoms' : 'No phantoms'}. Parts in use: ${parts.join(', ') || 'none'}.${hunch} Worth per 100 moments lately: ${ensembleWorth(state).toFixed(2)}, while still learning.`
}
