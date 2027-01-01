import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SHOOTOUT_SEEDS, FIRST_SHOOTOUT_SEED, CANDIDATE_BUDGETS, SHOOTOUT_WORLDS, SHOOTOUT_EAR_ARMS, UPDATE_BUDGETS, SHOOTOUT_DELAYS, ATTENTION_ARMS, runShootoutSeed, type AttentionShootoutRow, type EarShootoutRow } from './geminiShootout'

const data = JSON.parse(readFileSync('docs/data/gemini-shootout.json', 'utf8')) as { ear: EarShootoutRow[]; attention: AttentionShootoutRow[] }
describe('Gemini #10 archive', () => {
  it('has every registered row once, finite scores, and exact budget parity', () => {
    expect(data.ear).toHaveLength(SHOOTOUT_SEEDS * 36)
    expect(data.attention).toHaveLength(SHOOTOUT_SEEDS * 12)
    const ear = new Map(data.ear.map(r => [`${r.seed}/${r.world}/${r.cap}/${r.arm}`, r]))
    const att = new Map(data.attention.map(r => [`${r.seed}/${r.delay}/${r.budget}/${r.arm}`, r]))
    expect(ear.size).toBe(data.ear.length); expect(att.size).toBe(data.attention.length)
    for (let s = FIRST_SHOOTOUT_SEED; s < FIRST_SHOOTOUT_SEED + SHOOTOUT_SEEDS; s++) {
      for (const w of SHOOTOUT_WORLDS) for (const c of CANDIDATE_BUDGETS) for (const a of SHOOTOUT_EAR_ARMS) {
        const r = ear.get(`${s}/${w}/${c}/${a}`)!
        expect(r.scoreCalls).toBe(ear.get(`${s}/${w}/${c}/resource`)!.scoreCalls)
        expect(Number.isFinite(r.postNet)).toBe(true)
        expect(r.postAccuracy).toBeGreaterThanOrEqual(0); expect(r.postAccuracy).toBeLessThanOrEqual(1)
      }
      for (const d of SHOOTOUT_DELAYS) for (const b of UPDATE_BUDGETS) for (const a of ATTENTION_ARMS) {
        const r = att.get(`${s}/${d}/${b}/${a}`)!
        expect(r.learningMultiplies).toBeLessThanOrEqual(b * r.reportsAvailable)
        for (const k of ['whole','before','after','end'] as const) {
          expect(r[k]).toBeGreaterThanOrEqual(0); expect(r[k]).toBeLessThanOrEqual(1)
        }
      }
    }
  })
  it('replays all 48 conditions for first held-out seed exactly', () => {
    const again = runShootoutSeed(FIRST_SHOOTOUT_SEED)
    expect(again.ear).toEqual(data.ear.filter(r => r.seed === FIRST_SHOOTOUT_SEED))
    expect(again.attention).toEqual(data.attention.filter(r => r.seed === FIRST_SHOOTOUT_SEED))
  })
})
