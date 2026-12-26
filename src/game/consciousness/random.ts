/** Small seeded generator (mulberry32), so every recorded run can be replayed exactly. */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** Standard normal draw (Box-Muller). */
export function gaussian(random: () => number): number {
  return Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random())
}

export function deriveSeed(...parts: number[]): number {
  let h = 2166136261
  for (const p of parts) h = Math.imul(h ^ (p >>> 0), 16777619) ^ (h >>> 13)
  return h >>> 0
}
