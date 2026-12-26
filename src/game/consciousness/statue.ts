// HC-01: does rhythm help a grid of light cells tell two overlapping shapes apart?
// Each lit cell is a noisy oscillator. Neighbors with similar brightness pull each other into step,
// after a wiring delay, and everything pushes everything else apart. A reader sees only spike times.
import { deriveSeed, gaussian, seededRandom } from './random'

export const GRID = 10
const CELLS = GRID * GRID
const DT = 0.001
const PULL = 60 // rad/s, shared among a cell's neighbors
const PUSH = 15 // rad/s, from the average of all cells
const SPREAD = 0.05 // natural speeds differ by about 5%
const PHASE_NOISE = 1.5 // rad per square-root second
const SIMILARITY = 0.15 // brightness difference at which the pull fades
const WINDOW = 0.004 // two spikes this close count as together
export const VIEWING_TIME = 0.6
const SETTLE = 0.1 // spikes before this are ignored
export const DEFAULT_DELAY = 0.004

export interface Scene {
  /** Brightness per cell, 0 where there is nothing to see. */
  light: number[]
  /** Which shape a cell belongs to, or -1. Used for scoring only, never by the network. */
  shape: number[]
}

/** Two rectangles of different brightness, one partly covering the other, seen through noise. */
export function makeScene(seed: number, noise = 0.15): Scene {
  const random = seededRandom(seed)
  const light = Array<number>(CELLS).fill(0)
  const shape = Array<number>(CELLS).fill(-1)
  const size = () => 4 + Math.floor(random() * 3)
  const back = { x: Math.floor(random() * 3), y: Math.floor(random() * 3), w: size(), h: size() }
  const front = { x: back.x + 2 + Math.floor(random() * 2), y: back.y + 2 + Math.floor(random() * 2), w: size(), h: size() }
  const brightFront = random() < 0.5
  ;[back, front].forEach((r, i) => {
    const level = (i === 1) === brightFront ? 0.75 : 0.45
    for (let y = r.y; y < Math.min(GRID, r.y + r.h); y++) {
      for (let x = r.x; x < Math.min(GRID, r.x + r.w); x++) {
        shape[y * GRID + x] = i
        light[y * GRID + x] = level
      }
    }
  })
  return { shape, light: light.map((v) => (v ? Math.max(0.05, v + noise * gaussian(random)) : 0)) }
}

interface Wiring {
  lit: number[]
  neighbors: { from: number; weight: number }[][]
}

/** Links between lit neighbors, weighted by how alike their brightness is. */
export function wire(light: number[]): Wiring {
  const lit = light.flatMap((v, i) => (v > 0 ? [i] : []))
  const index = new Map(lit.map((cell, i) => [cell, i]))
  const neighbors = lit.map((cell) => {
    const x = cell % GRID
    const y = Math.floor(cell / GRID)
    const found: { from: number; weight: number }[] = []
    for (let dy = -1; dy <= 1; dy++) {
      for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx
        const ny = y + dy
        if ((!dx && !dy) || nx < 0 || ny < 0 || nx >= GRID || ny >= GRID) continue
        const from = index.get(ny * GRID + nx)
        if (from === undefined) continue
        const d = (light[cell] - light[lit[from]]) / SIMILARITY
        found.push({ from, weight: Math.exp((-d * d) / 2) })
      }
    }
    return found
  })
  return { lit, neighbors }
}

/** Spike times in seconds for every lit cell. */
export function simulate(light: number[], frequency: number, delay: number, seed: number, duration = VIEWING_TIME): { lit: number[]; spikes: number[][] } {
  const random = seededRandom(seed)
  const { lit, neighbors } = wire(light)
  const n = lit.length
  const speed = lit.map(() => 2 * Math.PI * frequency * (1 + SPREAD * gaussian(random)))
  const lag = Math.max(0, Math.round(delay / DT))
  const past = Array.from({ length: lag + 1 }, () => new Float64Array(n))
  for (let i = 0; i < n; i++) past[0][i] = random() * 2 * Math.PI
  // Before the picture appears, every cell was running freely at its own speed.
  for (let k = 1; k <= lag; k++) for (let i = 0; i < n; i++) past[k][i] = past[0][i] - speed[i] * k * DT
  const spikes = lit.map((): number[] => [])
  const jitter = PHASE_NOISE * Math.sqrt(DT)
  let head = 0
  for (let step = 1; step <= Math.round(duration / DT); step++) {
    const now = past[head]
    const delayed = past[(head + lag) % (lag + 1)]
    const next = new Float64Array(n)
    let sx = 0
    let sy = 0
    for (let i = 0; i < n; i++) {
      sx += Math.cos(now[i])
      sy += Math.sin(now[i])
    }
    for (let i = 0; i < n; i++) {
      let pull = 0
      for (const { from, weight } of neighbors[i]) pull += weight * Math.sin(delayed[from] - now[i])
      const push = (sy * Math.cos(now[i]) - sx * Math.sin(now[i])) / n
      const rate = speed[i] + (PULL * pull) / Math.max(1, neighbors[i].length) - PUSH * push
      next[i] = now[i] + rate * DT + jitter * gaussian(random)
      if (Math.floor(next[i] / (2 * Math.PI)) > Math.floor(now[i] / (2 * Math.PI))) spikes[i].push(step * DT)
    }
    head = (head + lag) % (lag + 1)
    past[head] = next
  }
  return { lit, spikes }
}

/** Share of spikes in either train that have a partner in the other within the window. */
export function coincidence(a: number[], b: number[]): number {
  if (!a.length || !b.length) return 0
  let matched = 0
  const count = (from: number[], to: number[]) => {
    let j = 0
    for (const t of from) {
      while (j < to.length && to[j] < t - WINDOW - 1e-9) j++
      if (j < to.length && to[j] <= t + WINDOW + 1e-9) matched++
    }
  }
  count(a, b)
  count(b, a)
  return matched / (a.length + b.length)
}

/**
 * How well a pairwise likeness separates same-shape pairs from different-shape pairs.
 * This is the chance that a random same-shape pair scores higher: 0.5 is guessing, 1 is perfect.
 */
export function separation(shape: number[], likeness: (i: number, j: number) => number): number {
  const same: number[] = []
  const different: number[] = []
  for (let i = 0; i < shape.length; i++) {
    for (let j = i + 1; j < shape.length; j++) (shape[i] === shape[j] ? same : different).push(likeness(i, j))
  }
  if (!same.length || !different.length) return 0.5
  different.sort((a, b) => a - b)
  const below = (v: number, orEqual: boolean) => {
    let lo = 0
    let hi = different.length
    while (lo < hi) {
      const mid = (lo + hi) >> 1
      if (different[mid] < v || (orEqual && different[mid] === v)) lo = mid + 1
      else hi = mid
    }
    return lo
  }
  return same.reduce((sum, v) => sum + (below(v, false) + below(v, true)) / 2, 0) / (same.length * different.length)
}

/** Same wiring and viewing time, but cells pass on a steady level instead of a rhythm. */
function steadyLevels(light: number[], seed: number): number[] {
  const random = seededRandom(seed)
  const { lit, neighbors } = wire(light)
  let level = lit.map((c) => light[c])
  const jitter = PHASE_NOISE * Math.sqrt(DT) * 0.1
  for (let step = 0; step < Math.round(VIEWING_TIME / DT); step++) {
    level = level.map((v, i) => {
      let pull = 0
      for (const { from, weight } of neighbors[i]) pull += weight * (level[from] - v)
      return v + DT * ((PULL * pull) / Math.max(1, neighbors[i].length) + 5 * (light[lit[i]] - v)) + jitter * gaussian(random)
    })
  }
  return level
}

export interface VisionTrial {
  rhythm: number
  scrambled: number
}

/** One picture at one rhythm, and the same spikes with each cell's timing shifted at random. */
export function visionTrial(scene: Scene, frequency: number, delay: number, seed: number): VisionTrial {
  const { lit, spikes } = simulate(scene.light, frequency, delay, seed)
  const shape = lit.map((c) => scene.shape[c])
  const random = seededRandom(deriveSeed(seed, 1))
  const span = VIEWING_TIME - SETTLE
  const kept = spikes.map((train) => train.filter((t) => t > SETTLE))
  const shifted = kept.map((train) => {
    const by = random() * span
    return train.map((t) => SETTLE + ((t - SETTLE + by) % span)).sort((a, b) => a - b)
  })
  return {
    rhythm: separation(shape, (i, j) => coincidence(kept[i], kept[j])),
    scrambled: separation(shape, (i, j) => coincidence(shifted[i], shifted[j])),
  }
}

/** The two controls that use no rhythm: reading the light directly, and the same wiring with steady signals. */
export function steadyTrial(scene: Scene, seed: number): { direct: number; steady: number } {
  const lit = scene.light.flatMap((v, i) => (v > 0 ? [i] : []))
  const shape = lit.map((c) => scene.shape[c])
  const level = steadyLevels(scene.light, seed)
  return {
    direct: separation(shape, (i, j) => -Math.abs(scene.light[lit[i]] - scene.light[lit[j]])),
    steady: separation(shape, (i, j) => -Math.abs(level[i] - level[j])),
  }
}
