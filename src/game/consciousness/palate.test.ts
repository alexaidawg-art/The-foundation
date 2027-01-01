import { describe, expect, it } from 'vitest'
import { EXAM, MEMORY, TRAIN, makePalate, PalateValue, PALATE_WORLDS, runPalateFamily } from './palate'

describe('Palate: taste-only simulated chemical acquisition', () => {
  it('starts neutral for both learners, independently of measurements', () => {
    for (const kind of ['local', 'linear', 'random'] as const) {
      const model = new PalateValue(kind)
      expect(model.scores([[1, 50], [-4, 0]])).toEqual([.5, .5])
      expect(model.choose([[1, 50], [-4, 0]], .9, .11, false)).toBe(0)
      expect(model.choose([[1, 50], [-4, 0]], .9, .91, false)).toBe(1)
    }
  })
  it('matches chemistry and positions across worlds; equal and constant offer identical outcomes', () => {
    const worlds = PALATE_WORLDS.map(w => makePalate(26001, w))
    for (const world of worlds) {
      expect(world.pre).toHaveLength(EXAM)
      expect(world.trainA).toHaveLength(TRAIN)
      expect(world.trainB).toHaveLength(TRAIN)
      for (const phase of ['pre', 'trainA', 'familiarA', 'novelA', 'trainB', 'novelB'] as const) {
        expect(world[phase].map(t => t.cues)).toEqual(worlds[0][phase].map(t => t.cues))
        expect(world[phase].map(t => t.families)).toEqual(worlds[0][phase].map(t => t.families))
        expect(world[phase].filter(t => t.families[0] === 0)).toHaveLength(world[phase].length / 2)
        for (const trial of world[phase]) {
          expect(trial.recoveries.every(r => r >= 0 && r <= 1)).toBe(true)
          if (world.world === 'equal' || world.world === 'constant') expect(trial.recoveries[0]).toBe(trial.recoveries[1])
          if (world.world === 'constant') expect(trial.recoveries[0]).toBe(.5)
          if (world.world === 'reversal' || world.world === 'stationary') {
            const expected = world.world === 'reversal' && (phase === 'trainB' || phase === 'novelB') ? 1 - world.firstRich : world.firstRich
            const selected = trial.recoveries[0] > trial.recoveries[1] ? 0 : 1
            expect(trial.families[selected]).toBe(expected)
          }
        }
      }
    }
    expect(makePalate(26001, 'reversal')).toEqual(worlds[0])
    expect(worlds[0].novelA.map(t => t.cues)).not.toEqual(worlds[0].familiarA.map(t => t.cues))
  })
  it('holds only observed outcomes in a bounded rolling record and leaves the baseline neutral', () => {
    const model = new PalateValue('local')
    for (let i = 0; i < MEMORY + 5; i++) model.add([i, .1], .5)
    expect(model.records).toHaveLength(MEMORY)
    expect(model.records[0].cue[0]).toBe(5)
    expect(model.scores([[3, 7], [50, 20]])).toEqual([.5, .5])
    const random = new PalateValue('random')
    random.add([1, 2], .9)
    expect(random.records).toHaveLength(0)
    expect(random.scores([[1, 2], [3, 4]])).toEqual([.5, .5])
  })
  it('matches pre-learning choices and withholds every exam outcome by design', () => {
    const arms = runPalateFamily(26001, 'reversal')
    for (const arm of arms) {
      expect(arm.trace.pre).toEqual(arms[0].trace.pre)
      for (const phase of ['pre', 'familiar', 'novel', 'reversed'] as const) {
        expect(arm.trace[phase]).toHaveLength(EXAM)
        expect(arm.trace[phase].every(t => t.received === null)).toBe(true)
        expect(arm.summary[phase].meanReceived).toBeNull()
      }
      for (const phase of ['trainA', 'trainB'] as const) {
        expect(arm.trace[phase]).toHaveLength(TRAIN)
        expect(arm.trace[phase].every(t => t.received !== null)).toBe(true)
      }
    }
  })
  it('cannot prefer a chemical pattern merely from an exact constant outcome under these rules', () => {
    const arms = runPalateFamily(26001, 'constant')
    for (const arm of arms) expect(arm.trace).toEqual(arms[0].trace)
  })
  it('separates the sensor matching measure from actual choice and outcome learning', () => {
    const stationary = runPalateFamily(26001, 'stationary')
    const equal = runPalateFamily(26001, 'equal')
    for (const arm of [...stationary, ...equal]) expect(arm.summary.discrimination).toEqual(stationary[0].summary.discrimination)
    expect(stationary[0].summary.discrimination.novel).toBeGreaterThan(.8)
  })
})
