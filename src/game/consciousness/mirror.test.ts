import { describe, expect, it } from 'vitest'
import { createMirrorState, MIRROR_BASELINE, MIRROR_REVERSAL, runMirrorExperiment, stepMirror } from './mirror'

describe('HC-06 sensorimotor forward model', () => {
  it('replays identically with the same seed and varies cues with different seeds', () => {
    expect(runMirrorExperiment(1)).toEqual(runMirrorExperiment(1))
    expect(runMirrorExperiment(1).adaptive.map((t) => t.target)).not.toEqual(runMirrorExperiment(2).adaptive.map((t) => t.target))
  })

  it.each([0, 1, 2, 2026, 0xffffffff])('uses matched target schedules and learns after reversal, seed %i', (seed) => {
    const result = runMirrorExperiment(seed)
    expect(result.adaptive).toHaveLength(MIRROR_BASELINE + MIRROR_REVERSAL)
    expect(result.adaptive.map((t) => t.target)).toEqual(result.frozen.map((t) => t.target))
    expect(result.adaptive.slice(0, MIRROR_BASELINE).every((t) => t.success && t.mapping === 1)).toBe(true)
    expect(result.frozen.slice(0, MIRROR_BASELINE).every((t) => t.success && t.mapping === 1)).toBe(true)
    expect(result.adaptive[MIRROR_BASELINE].estimateBefore).toBe(1)
    expect(result.adaptive[MIRROR_BASELINE].prediction).not.toBe(result.adaptive[MIRROR_BASELINE].outcome)
    expect(result.adaptiveHits).toBe(10)
    expect(result.frozenHits).toBe(0)
    expect(result.frozen.every((t) => t.estimateAfter === 1)).toBe(true)
  })

  it('does not change inputs or expose the true mapping to the action policy', () => {
    const initial = createMirrorState(5)
    const normal = stepMirror(initial)
    const reversed = stepMirror({ ...initial, mapping: -1 })
    expect(initial.count).toBe(0)
    expect(initial.history).toEqual([])
    expect(normal.history[0].action).toBe(reversed.history[0].action)
    expect(normal.history[0].prediction).toBe(reversed.history[0].prediction)
    expect(normal.history[0].outcome).not.toBe(reversed.history[0].outcome)
  })

  it('retains a bounded history, preserves counts and keeps estimates bounded', () => {
    let state = createMirrorState()
    for (let i = 0; i < 200; i++) {
      state = stepMirror({ ...state, mapping: i % 2 ? 1 : -1 })
      expect(Math.abs(state.estimate)).toBeLessThanOrEqual(1)
    }
    expect(state.count).toBe(200)
    expect(state.history).toHaveLength(48)
    expect(state.history[0].trial).toBe(153)
    expect(state.successes).toBeGreaterThanOrEqual(0)
    expect(state.successes).toBeLessThanOrEqual(state.count)
  })
})
