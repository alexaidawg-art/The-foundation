import { describe, expect, it } from 'vitest'
import { makeCase, trainTransfer, runTransfer, runTransferSeed, runHabitSeed, makeHabitCase, shortest, fingerprint, TRANSFER_FAMILIES, TRANSFER_ARMS, HABIT_CAP } from './geminiTransfer'

describe('Gemini transfer protocol invariants (practice only)', () => {
  it('generates connected cases and independent deterministic grids', () => {
    for (const f of TRANSFER_FAMILIES) {
      const c = makeCase(f, 8123)
      expect(c).toEqual(makeCase(f, 8123))
      expect(shortest(c.grid, c.start, c.goal).actions).not.toBeNull()
      expect(fingerprint(c.grid)).toBe(c.bits)
      if (f === 'moving') expect(shortest(c.grid, c.start, c.goal2).actions).not.toBeNull()
    }
  })
  it('never mutates the trained table in any exam', () => {
    const training = trainTransfer(412)
    const before = JSON.stringify(training)
    for (const family of TRANSFER_FAMILIES) for (const arm of TRANSFER_ARMS) runTransfer(412, family, arm, training)
    expect(JSON.stringify(training)).toBe(before)
  })
  it('gives each arm exactly the same test layout, goals and step cap', () => {
    const r = runTransferSeed(486)
    for (const f of TRANSFER_FAMILIES) {
      const rows = r.rows.filter(x => x.family === f)
      expect(new Set(rows.map(x => x.bits)).size).toBe(1)
      expect(new Set(rows.map(x => x.initialGoal)).size).toBe(1)
      expect(new Set(rows.map(x => x.finalGoal)).size).toBe(1)
      expect(rows.every(x => x.steps <= 150 && x.collisions === 0)).toBe(true)
      expect(rows.find(x => x.arm === 'oracle')!.success).toBe(true)
    }
  })
})
describe('Gemini habit/replan protocol invariants (practice only)', () => {
  it('keeps the blocked and sham cases paired and navigable', () => {
    const c = makeHabitCase(701)
    const changed = c.grid.slice(); changed[c.blockedCell] = 1
    expect(shortest(changed, c.start, c.goal).actions).not.toBeNull()
    const rows = runHabitSeed(701)
    expect(new Set(rows.map(x => x.hash)).size).toBe(1)
    expect(new Set(rows.map(x => x.blockedAt)).size).toBe(1)
    expect(rows.every(x => x.practiceSteps === 3 * x.routeLength && x.steps <= HABIT_CAP)).toBe(true)
  })
  it('does not plan with the hybrid trigger in the sham; blocks the route in disrupted', () => {
    const rows = runHabitSeed(705)
    const sham = rows.filter(x => !x.disrupted)
    expect(sham.every(x => x.success && x.failed === 0)).toBe(true)
    expect(sham.find(x => x.arm === 'hybrid')!.planningCalls).toBe(0)
    const disrupted = rows.filter(x => x.disrupted)
    const h = disrupted.find(x => x.arm === 'hybrid')!
    const full = disrupted.find(x => x.arm === 'replan')!
    expect(h.success).toBe(true)
    expect(h.failed).toBe(3)
    expect(h.firstReplan).toBe(h.firstFailure! + 3)
    expect(full.failed).toBe(1)
    expect(h.planningCalls).toBeLessThan(full.planningCalls)
    expect(disrupted.find(x => x.arm === 'habit')!.success).toBe(false)
  })
})
