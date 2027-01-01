import type { Mode, Process } from './chorus'

/** Summary of docs/data/hc19-processes.json, 40 seeds: worth per 100 moments. `number` is for 0 to 5 kinds of report, over all combinations. */
export const RECORDED_CHORUS: {
  number: number[]
  modes: Record<Mode, number>
  without: Record<Process, number>
  whole: [number, number]
  habit: { practice: number; home: number; away: number }[]
} = {
  number: [0.083, 0.864, 1.554, 2.056, 2.372, 2.512],
  modes: { together: 2.512, beat: 1.692, turns: 2.227, apart: 2.613 },
  without: { sight: 2.483, working: 2.301, episodic: 2.379, drive: 2.535, prediction: 2.164 },
  whole: [2.643, 2.622],
  habit: [
    { practice: 0, home: -0.486, away: -0.492 },
    { practice: 1000, home: 0.800, away: -0.269 },
    { practice: 5000, home: 1.471, away: -0.296 },
    { practice: 20000, home: 1.746, away: -0.250 },
    { practice: 60000, home: 1.951, away: -0.327 },
  ],
}
