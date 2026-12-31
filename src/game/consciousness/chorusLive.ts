// HC-19 in the chamber: one life, moment by moment. Processes can be switched off and on while it lives.
import { liveOn, makeCreature, MODE_LABELS, PROCESS_LABELS, PROCESSES, startLife, type Life, type Mode } from './chorus'

export const RECENT = 1000
export const LIFE_SPEEDS = [4, 40, 1000]

export interface LiveChorus { seed: number; life: Life; speed: number; owed: number; recent: number[]; sum: number }

export function createLiveChorus(seed = 2026, mode: Mode = 'together', on = PROCESSES.map(() => true), speed = LIFE_SPEEDS[0]): LiveChorus {
  return { seed, life: startLife(seed, makeCreature(seed, [...on], mode)), speed, owed: 0, recent: [], sum: 0 }
}

export function tickChorus(live: LiveChorus, dt: number): void {
  live.owed += dt * live.speed
  for (; live.owed >= 1; live.owed--) {
    const worth = liveOn(live.life)
    const at = (live.life.moment - 1) % RECENT
    live.sum += worth - (live.recent[at] ?? 0)
    live.recent[at] = worth
  }
}

/** Switches one process's reports without starting over. A process that stops reporting leaves nothing behind in the shared reports. */
export function switchProcess(live: LiveChorus, process: number): void {
  const { creature } = live.life
  creature.on[process] = !creature.on[process]
  creature.held.fill(0)
}

/** Worth per 100 moments, over the last 1,000. */
export const worthLately = (live: LiveChorus) => (live.recent.length ? (live.sum / live.recent.length) * 100 : 0)

export function chorusReport(live: LiveChorus): string {
  const { creature, moment } = live.life
  const running = PROCESSES.filter((_, i) => creature.on[i]).map((p) => PROCESS_LABELS[p].toLowerCase())
  return `Moment ${moment.toLocaleString('en')}. Reporting: ${running.length ? running.join(', ') : 'nothing'}. ${MODE_LABELS[creature.mode]}. Worth per 100 moments lately: ${worthLately(live).toFixed(2)}, while still learning and trying random moves. A trained one with all five reaches about 2.5.`
}
