import type { BlankRow } from './blank'

/** Summaries of docs/data/hc15-lives.json. A test recomputes them. */
export const RECORDED_LIVES: { trial: BlankRow[]; followUp: BlankRow[] } = {
  trial: [
    { twin: 'full', lesion: 'none', lives: 40, learned: 30, meals: 54.225 },
    { twin: 'memoryOnly', lesion: 'none', lives: 40, learned: 6, meals: 11.4 },
    { twin: 'driveOnly', lesion: 'none', lives: 40, learned: 0, meals: 0 },
    { twin: 'neither', lesion: 'none', lives: 40, learned: 0, meals: 0 },
    { twin: 'scrambled', lesion: 'none', lives: 40, learned: 22, meals: 38.6 },
    { twin: 'otherBody', lesion: 'none', lives: 40, learned: 0, meals: 0.05 },
    { twin: 'full', lesion: 'memory', lives: 40, learned: 0, meals: 0 },
    { twin: 'full', lesion: 'drive', lives: 40, learned: 20, meals: 36.2 },
  ],
  followUp: [
    { twin: 'full', lesion: 'none', lives: 40, learned: 25, meals: 46.225 },
    { twin: 'scrambled', lesion: 'none', lives: 40, learned: 21, meals: 39.125 },
    { twin: 'noise', lesion: 'none', lives: 40, learned: 0, meals: 0 },
  ],
}
