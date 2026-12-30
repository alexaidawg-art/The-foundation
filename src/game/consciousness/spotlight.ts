// HC-14: does a system steer its attention better when it keeps a simple model of that attention?
// Inspired by Graziano's Attention Schema Theory. The "model" is five learned numbers that predict where the spotlight goes next.
import { deriveSeed, gaussian, seededRandom } from './random'

export const SPOTLIGHT_PROTOCOL = 'HC-14-v1'
export const LIFE = 4000
/** Halfway through, the spotlight starts to respond differently. Nothing announces this. */
export const CHANGE = LIFE / 2

export const WORLD = {
  follow: [0.5, 0.25], // share of the way the spotlight moves toward a command, before and after the change
  pull: [0.3, 0.6], // how strongly a flash drags it away, before and after
  jitter: 0.02,
  blur: 0.03, // error in the late report of where the spotlight was
  width: 0.15, // how far off the target the spotlight can be and still read it
  flash: 0.15, // chance per moment that a flash starts
  flashEnds: 0.3, // and that a running one stops
  jump: 0.03, // chance that the target jumps instead of drifting
  drift: 0.03,
  reach: 1.5, // largest command
}
/** Moments before the system learns where its spotlight was. */
export const DELAY = 4

export const VERSIONS = ['schema', 'frozen', 'scrambled', 'reflex', 'command', 'told'] as const
/** Added after the first trial, because the first rival learned poorly even without a delay. */
export const FOLLOW_UP = ['schema', 'direct', 'reflex'] as const
export type Version = (typeof VERSIONS)[number] | 'direct'
export const VERSION_LABELS: Record<Version, string> = {
  schema: 'Models its own attention',
  frozen: 'Model stops learning at the change',
  scrambled: 'Model trained on mismatched moments',
  reflex: 'Same information, no model of attention',
  direct: 'Second rival, no model of attention',
  command: 'Assumes the spotlight obeys',
  told: 'Told the truth (upper limit)',
}

/** Learning rates, each chosen on practice seeds 1 to 12 for its own version only. */
export const RATE = { schema: 0.3, reflex: 0.3, direct: 0.1 }
export const RATES = [0.003, 0.01, 0.03, 0.1, 0.3, 0.6, 1, 1.5]

export interface Moment { target: number; flash: number; at: number }

const clamp = (v: number, most: number) => Math.max(-most, Math.min(most, v))
const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i], 0)

/** The target and the flashes. The same for every version of a seed. */
export function makeScene(seed: number, length = LIFE + 1): Moment[] {
  const random = seededRandom(deriveSeed(seed, 1))
  const scene: Moment[] = []
  let target = 0
  let flash = 0
  let at = 0
  for (let i = 0; i < length; i++) {
    const jumps = random() < WORLD.jump
    const place = random() * 2 - 1
    target = jumps ? place : clamp(target + WORLD.drift * gaussian(random), 1)
    const change = random()
    const where = random() * 2 - 1
    if (flash) {
      if (change < WORLD.flashEnds) flash = 0
    } else if (change < WORLD.flash) {
      flash = 1
      at = where
    }
    scene.push({ target, flash, at })
  }
  return scene
}

/** Where the spotlight really goes. No version except "told" can read these numbers. */
export function moveSpotlight(from: number, command: number, m: Moment, moment: number, noise: number): number {
  const era = moment < CHANGE ? 0 : 1
  return clamp(from + WORLD.follow[era] * (command - from) + WORLD.pull[era] * m.flash * (m.at - from) + WORLD.jitter * noise, 1.5)
}

/** Everything the next position can depend on: itself, the command and the flash. The learned weights say how. */
export const features = (from: number, command: number, m: Moment) => [from, command, m.flash * m.at, m.flash * from, 1]

/** Before any learning the model says that a command is obeyed at once and flashes do nothing. */
export const OBEDIENT = [0, 1, 0, 0, 0]

/** The command that should put the spotlight on the target, according to the model. */
export function steer(weights: number[], from: number, m: Moment): number {
  const without = dot(weights, features(from, 0, m))
  const effect = weights[1]
  return clamp((m.target - without) / (Math.abs(effect) < 0.05 ? 0.05 : effect), WORLD.reach)
}

export interface Trace { target: number; flash: number | null; spotlight: number; believed: number; read: number }

export interface SpotlightResult {
  seed: number
  version: Version
  delay: number
  /** Average reading quality, from 0 to 1, over the whole life. */
  whole: number
  /** The same over 1,000 moments before the change, 250 right after it, and the last 1,000. */
  before: number
  after: number
  end: number
  /** Average gap between where the spotlight was and where the version took it to be. */
  gap: number
}

export interface LifeOptions { delay?: number; rate?: number; length?: number; trace?: (t: Trace) => void }

export function runSpotlight(seed: number, version: Version, options: LifeOptions = {}): SpotlightResult {
  const { delay = DELAY, length = LIFE, trace } = options
  const scene = makeScene(seed, length + 1)
  const own = seededRandom(deriveSeed(seed, 2))
  const shuffle = seededRandom(deriveSeed(seed, 3))
  const rate = options.rate ?? (version === 'reflex' || version === 'direct' ? RATE[version] : RATE.schema)
  const model = [...OBEDIENT]
  const places = [0] // where the spotlight really was
  const reports = [0] // what the system is told about that, `delay` moments late
  const commands: number[] = []
  // The reflex starts from the same assumption: command the target.
  const reflex = new Array<number>(5 + 4 * delay).fill(0)
  reflex[0] = 1
  const inputs: number[][] = []
  const reads: number[] = []
  let gap = 0

  for (let t = 0; t < length; t++) {
    const now = scene[t]
    const known = Math.max(0, t - delay)
    // Learning uses only what has been reported by now.
    if (known > 0 && t > delay) {
      const s = known - 1
      if (version === 'schema' || version === 'scrambled' || (version === 'frozen' && t < CHANGE)) {
        const x = features(reports[s], commands[s], scene[s])
        const outcome = version === 'scrambled' ? reports[1 + Math.floor(shuffle() * known)] : reports[known]
        const error = outcome - dot(model, x)
        const size = 1 + dot(x, x)
        for (let i = 0; i < model.length; i++) model[i] += (rate * error * x[i]) / size
      } else if (version === 'reflex') {
        // It is told for free that a larger command moves the spotlight up.
        const miss = reports[known] - scene[s].target
        const size = 1 + dot(inputs[s], inputs[s])
        for (let i = 0; i < reflex.length; i++) reflex[i] -= (rate * miss * inputs[s][i]) / size
      } else if (version === 'direct') {
        // Learns which command leads where: the command it gave was the right one for the place the spotlight then reached.
        const x = [reports[known], ...inputs[s].slice(1)]
        const error = commands[s] - dot(reflex, x)
        const size = 1 + dot(x, x)
        for (let i = 0; i < reflex.length; i++) reflex[i] += (rate * error * x[i]) / size
      }
    }

    // Where is the spotlight now? The model plays the last commands and flashes forward from the last report.
    let believed = reports[known]
    if (version === 'command') believed = commands.length ? commands[t - 1] : 0
    else if (version === 'told') believed = places[t]
    else if (version !== 'reflex' && version !== 'direct') for (let s = known; s < t; s++) believed = dot(model, features(believed, commands[s], scene[s]))

    let command = now.target
    if (version === 'told') {
      const era = t < CHANGE ? 0 : 1
      const pull = WORLD.pull[era]
      command = steer([1 - WORLD.follow[era], WORLD.follow[era], pull, -pull, 0], believed, now)
    } else if (version === 'reflex' || version === 'direct') {
      const x = [now.target, reports[known], now.flash * now.at, now.flash * reports[known], 1]
      for (let s = t - delay; s < t; s++) {
        x.push(commands[s] ?? 0, s < 0 ? 0 : scene[s].flash * scene[s].at, s < 0 ? 0 : scene[s].flash * reports[known], s < 0 ? 0 : scene[s].flash)
      }
      inputs.push(x)
      command = clamp(dot(reflex, x), WORLD.reach)
    } else if (version !== 'command') {
      command = steer(model, believed, now)
    }
    commands.push(command)
    gap += Math.abs(believed - places[t])
    const place = moveSpotlight(places[t], command, now, t, gaussian(own))
    places.push(place)
    reports.push(place + WORLD.blur * gaussian(own))
    const read = Math.exp(-((place - now.target) ** 2) / (2 * WORLD.width ** 2))
    reads.push(read)
    trace?.({ target: now.target, flash: now.flash ? now.at : null, spotlight: place, believed, read })
  }
  const mean = (from: number, to: number) => {
    const part = reads.slice(from, to)
    return part.length ? part.reduce((a, b) => a + b, 0) / part.length : 0
  }
  return {
    seed, version, delay, whole: mean(0, length), before: mean(CHANGE - 1000, CHANGE), after: mean(CHANGE, CHANGE + 250),
    end: mean(length - 1000, length), gap: gap / length,
  }
}

/** Average difference between two versions over the same seeds, with an approximate 95% interval. */
export function difference(results: SpotlightResult[], a: Version, b: Version, delay = DELAY, key: 'whole' | 'before' | 'after' | 'end' = 'whole') {
  const other = new Map(results.filter((r) => r.version === b && r.delay === delay).map((r) => [r.seed, r[key]]))
  const gaps = results.filter((r) => r.version === a && r.delay === delay && other.has(r.seed)).map((r) => r[key] - other.get(r.seed)!)
  const mean = gaps.reduce((x, y) => x + y, 0) / gaps.length
  const spread = Math.sqrt(gaps.reduce((x, y) => x + (y - mean) ** 2, 0) / Math.max(1, gaps.length - 1))
  const margin = (1.96 * spread) / Math.sqrt(gaps.length)
  return { mean, low: mean - margin, high: mean + margin, seeds: gaps.length }
}

/** One life, computed at once and played back in the chamber. When it ends, the next seed begins. */
export interface LiveSpotlight { seed: number; version: Version; trace: Trace[]; moment: number; owed: number; speed: number }
export const SPEEDS = [5, 50, 400]

export function createLiveSpotlight(seed = 2026, version: Version = 'schema', speed = SPEEDS[0]): LiveSpotlight {
  const trace: Trace[] = []
  runSpotlight(seed, version, { trace: (t) => trace.push(t) })
  return { seed, version, trace, moment: 0, owed: 0, speed }
}

/** Moves the playback on, in place. */
export function tickSpotlight(live: LiveSpotlight, dt: number): void {
  live.owed += dt * live.speed
  for (; live.owed >= 1; live.owed--) {
    if (++live.moment < live.trace.length) continue
    Object.assign(live, createLiveSpotlight((live.seed + 1) >>> 0, live.version, live.speed), { owed: live.owed })
  }
}

export function spotlightReport({ trace, moment }: LiveSpotlight): string {
  const now = trace[moment]
  return `Moment ${moment} of ${trace.length}: the spotlight is ${Math.abs(now.spotlight - now.target).toFixed(2)} from the target, which is read at ${Math.round(now.read * 100)}%.${moment >= CHANGE ? ' The spotlight has become slower and easier to distract.' : ''}`
}

export interface SpotlightRow { version: Version; delay: number; seeds: number; whole: number; before: number; end: number }

export function summarizeSpotlight(results: SpotlightResult[]): SpotlightRow[] {
  const rows: SpotlightRow[] = []
  for (const r of results) {
    let row = rows.find((x) => x.version === r.version && x.delay === r.delay)
    if (!row) rows.push(row = { version: r.version, delay: r.delay, seeds: 0, whole: 0, before: 0, end: 0 })
    row.seeds++
    for (const key of ['whole', 'before', 'end'] as const) row[key] += r[key]
  }
  return rows.map((r) => ({ ...r, whole: r.whole / r.seeds, before: r.before / r.seeds, end: r.end / r.seeds }))
}

export function* spotlightExperiment(first: number, seeds: number): Generator<number, SpotlightResult[]> {
  const versions: Version[] = [...VERSIONS, 'direct']
  const results: SpotlightResult[] = []
  for (let i = 0; i < seeds; i++) {
    for (const version of versions) {
      results.push(runSpotlight((first + i) >>> 0, version))
      yield results.length / (seeds * versions.length)
    }
  }
  return results
}
