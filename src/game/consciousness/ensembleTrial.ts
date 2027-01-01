import type { Build, Surroundings } from './ensemble'

/** Summary of docs/data/hc23-ensemble.json, 48 seeds: worth per 100 moments. Among phantoms 010 is the same creature as 000, and 011 the same as 001. */
export const RECORDED_ENSEMBLE: { build: Build; worth: Record<Surroundings, number> }[] = [
  { build: '000', worth: { quiet: 0.9336, noisy: 0.5398 } },
  { build: '100', worth: { quiet: 0.9263, noisy: 0.7704 } },
  { build: '010', worth: { quiet: 1.0860, noisy: 0.5398 } },
  { build: '001', worth: { quiet: 1.9747, noisy: 0.6344 } },
  { build: '110', worth: { quiet: 1.0468, noisy: 1.0383 } },
  { build: '101', worth: { quiet: 1.9688, noisy: 1.2113 } },
  { build: '011', worth: { quiet: 2.0869, noisy: 0.6344 } },
  { build: '111', worth: { quiet: 2.0987, noisy: 1.4202 } },
]
