// HC-20 in the chamber: one creature among extra processes. The filter, and what the extra ones report, can be changed while it lives.
import { makeMind, step, weights, type Gate, type Kind, type Mind } from './filter'

export const RECENT = 1000
export const PACES = [4, 40, 1000]

export interface LiveFilter { seed: number; mind: Mind; speed: number; owed: number; recent: number[]; sum: number }

export function createLiveFilter(seed = 2026, extra = 10, kind: Kind = 'phantom', gate: Gate = 'trust', speed = PACES[0]): LiveFilter {
  return { seed, mind: makeMind(seed, extra, kind, gate), speed, owed: 0, recent: [], sum: 0 }
}

export function tickFilter(live: LiveFilter, dt: number): void {
  live.owed += dt * live.speed
  for (; live.owed >= 1; live.owed--) {
    const worth = step(live.mind, true)
    const at = (live.mind.moment - 1) % RECENT
    live.sum += worth - (live.recent[at] ?? 0)
    live.recent[at] = worth
  }
}

/** Changes the filter without starting over. */
export function setGate(live: LiveFilter, gate: Gate): LiveFilter {
  live.mind.gate = gate
  return { ...live }
}

export const filterWorth = (live: LiveFilter) => (live.recent.length ? (live.sum / live.recent.length) * 100 : 0)

/** How much of the total weight goes to reports that are not made up. */
export function weightOnReal({ mind }: LiveFilter): number {
  const w = weights(mind)
  const total = w.reduce((a, b) => a + b, 0)
  return total ? w.reduce((sum, v, i) => sum + (mind.reporters[i].real ? v : 0), 0) / total : 0
}

export function filterReport(live: LiveFilter): string {
  const { extra, kind, gate, moment } = live.mind
  const company = extra ? `${extra} extra processes, ${kind === 'truthful' ? 'all truthful' : 'all making places up'}` : 'No extra processes'
  return `Moment ${moment.toLocaleString('en')}. ${company}. Filter: ${gate}. ${Math.round(weightOnReal(live) * 100)}% of the weight is on reports that are not made up. Worth per 100 moments lately: ${filterWorth(live).toFixed(2)}, while still learning.`
}
