import type { RecallArm, RecallLesion } from './blankRecall'
import type { HiddenArm, Recall } from './blankHidden'
import type { BlankRow } from './blank'
import type { SignalRow } from './blankSignal'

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

/** Summaries of docs/data/hc15-signal.json. A test recomputes them. */
export const RECORDED_SIGNAL: SignalRow[] = [
  { arm: 'memory', setting: 'base', lives: 200, learned: 114, meals: 42.02 },
  { arm: 'scrambled', setting: 'base', lives: 200, learned: 111, meals: 41.365 },
  { arm: 'meaningless', setting: 'base', lives: 200, learned: 0, meals: 0.255 },
  { arm: 'closer', setting: 'base', lives: 200, learned: 140, meals: 53.02 },
  { arm: 'closerFull', setting: 'base', lives: 200, learned: 126, meals: 48.275 },
  { arm: 'memoryNoDrive', setting: 'base', lives: 200, learned: 34, meals: 12.605 },
  { arm: 'closerNoDrive', setting: 'base', lives: 200, learned: 41, meals: 15.59 },
  { arm: 'memory', setting: 'slowLearning', lives: 40, learned: 20, meals: 36.15 },
  { arm: 'scrambled', setting: 'slowLearning', lives: 40, learned: 8, meals: 15.325 },
  { arm: 'closer', setting: 'slowLearning', lives: 40, learned: 24, meals: 42.3 },
  { arm: 'memory', setting: 'fastLearning', lives: 40, learned: 22, meals: 41.275 },
  { arm: 'scrambled', setting: 'fastLearning', lives: 40, learned: 17, meals: 33.975 },
  { arm: 'closer', setting: 'fastLearning', lives: 40, learned: 25, meals: 48.225 },
  { arm: 'memory', setting: 'slowFading', lives: 40, learned: 23, meals: 38.9 },
  { arm: 'scrambled', setting: 'slowFading', lives: 40, learned: 17, meals: 32.775 },
  { arm: 'closer', setting: 'slowFading', lives: 40, learned: 24, meals: 44.825 },
  { arm: 'memory', setting: 'fastFading', lives: 40, learned: 26, meals: 45.9 },
  { arm: 'scrambled', setting: 'fastFading', lives: 40, learned: 18, meals: 34.175 },
  { arm: 'closer', setting: 'fastFading', lives: 40, learned: 29, meals: 53.575 },
  { arm: 'memory', setting: 'lessGrowth', lives: 40, learned: 22, meals: 38.725 },
  { arm: 'scrambled', setting: 'lessGrowth', lives: 40, learned: 12, meals: 22.025 },
  { arm: 'closer', setting: 'lessGrowth', lives: 40, learned: 21, meals: 39.55 },
  { arm: 'memory', setting: 'moreGrowth', lives: 40, learned: 22, meals: 37.225 },
  { arm: 'scrambled', setting: 'moreGrowth', lives: 40, learned: 24, meals: 44.275 },
  { arm: 'closer', setting: 'moreGrowth', lives: 40, learned: 23, meals: 42.3 },
]

/** Summary of docs/data/hc15-hidden.json (seeds 5001 to 5200). A test recomputes it. */
export const RECORDED_HIDDEN: { arm: HiddenArm; lives: number; learned: number; meals: number }[] = [
  { arm: 'open', lives: 200, learned: 145, meals: 53.73 },
  { arm: 'own', lives: 200, learned: 91, meals: 30.39 },
  { arm: 'held', lives: 200, learned: 4, meals: 1.25 },
  { arm: 'none', lives: 200, learned: 1, meals: 3.04 },
  { arm: 'scrambled', lives: 200, learned: 0, meals: 0.26 },
  { arm: 'sham', lives: 200, learned: 0, meals: 0.30 },
  { arm: 'ownNoDrive', lives: 200, learned: 18, meals: 6.57 },
]

/** Mean meals of the finished "own" networks, tested with each kind of recall. */
export const RECORDED_SWAPS: Record<Recall, number> = { own: 30.39, open: 34.10, scrambled: 15.34, held: 14.43, none: 6.83, sham: 5.16 }

/** Summary of docs/data/hc15-recall.json (seeds 6001 to 6100). `held` counts networks that held at least one direction. A test recomputes it. */
export const RECORDED_RECALL: { arm: RecallArm; lives: number; held: number; score: number }[] = [
  { arm: 'lit', lives: 100, held: 97, score: 0.662 },
  { arm: 'full', lives: 100, held: 28, score: 0.068 },
  { arm: 'noLoops', lives: 100, held: 0, score: 0.000 },
  { arm: 'noGlow', lives: 100, held: 0, score: 0.000 },
  { arm: 'randomSignal', lives: 100, held: 0, score: -0.001 },
  { arm: 'noDrive', lives: 100, held: 24, score: 0.063 },
]

/** Mean score of the finished "full" networks after each change. */
export const RECORDED_LESIONS: Record<RecallLesion, number> = { none: 0.068, cut: 0.000, shuffled: 0.010, cleared: 0.000, long: 0.068 }

/** Summary of docs/data/hc15-scale.json. Scores at each delay (0, 2, 5, 10, 20), then the controls at 5, then what the first step follows after a switched cue. */
export const RECORDED_SCALE: { cells: number; lives: number; delays: number[]; cut: number; lit: number; latest: number; first: number }[] = [
  { cells: 24, lives: 200, delays: [0.190, 0.072, 0.071, 0.072, 0.070], cut: 0.000, lit: 0.502, latest: 0.071, first: 0.083 },
  { cells: 100, lives: 100, delays: [0.158, 0.033, 0.033, 0.033, 0.033], cut: 0.000, lit: 0.422, latest: 0.040, first: 0.041 },
  { cells: 1000, lives: 40, delays: [0.099, 0.005, 0.006, 0.007, 0.005], cut: 0.000, lit: 0.320, latest: 0.039, first: 0.041 },
]
