import type { Company, Keeper } from './gatekeeper'

/** Summary of docs/data/hc20-gatekeeper.json, 40 seeds: worth per 100 moments. */
export const RECORDED_GATE: Record<Keeper, Record<Company, number | null>> = {
  open: { none: 1.8941, truthful: 2.4956, phantom: 0.8965, matched: 0.8447, choir: 1.1544, neutral: null },
  relative: { none: 2.3652, truthful: 2.5219, phantom: 2.4644, matched: 2.0442, choir: 2.5047, neutral: 2.1274 },
  told: { none: 2.3218, truthful: 2.4813, phantom: 2.4140, matched: 2.0731, choir: 2.4761, neutral: 2.1541 },
  abstain: { none: 2.5955, truthful: 2.7707, phantom: 2.2499, matched: 2.0637, choir: 2.2152, neutral: 2.0890 },
  sham: { none: 1.8479, truthful: 2.4654, phantom: 0.9948, matched: 0.8106, choir: 1.0436, neutral: null },
  learned: { none: 2.5060, truthful: 2.5388, phantom: 2.3444, matched: 2.2024, choir: 2.4371, neutral: null },
  coin: { none: 2.3037, truthful: 2.7920, phantom: 0.8661, matched: 0.8153, choir: 1.2003, neutral: null },
}
