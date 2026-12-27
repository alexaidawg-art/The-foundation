import { describe, expect, it } from 'vitest'
import type { AnomalyId } from '../types'
import { createGwtState, IGNITION, tickGwt } from './gwt'
import { applyAnomalyMessage, CASE_FILE, createConsciousnessHub, messageEffect, snapshotAnomaly, tickConsciousness, type ConsciousnessHub } from './hub'
import { activeWeights, createIitState, minimumCutLoss, restingWeights, tickIit } from './iit'
import { stepMirror } from './mirror'
import { createOrchOrState, tickOrchOr } from './orchOr'

const IDS: AnomalyId[] = ['statue', 'rift', 'abyss', 'tree', 'vault', 'mirror']
const PRETENDING = /\b(I|I'm|me|my|mine|we|us|our|conscious|consciousness|sentient|aware|awareness|feels?|feeling|dreams?|thinks?|thoughts?|minds?|wants?|remembers?)\b/i

function run(hub: ConsciousnessHub, seconds: number, fps = 60): ConsciousnessHub {
  for (let i = 0; i < Math.round(seconds * fps); i++) hub = tickConsciousness(hub, 1 / fps)
  return hub
}

describe('chambers do not pretend', () => {
  it('never speaks in the first person or claims an inner life, in any state', () => {
    let hub = createConsciousnessHub()
    const seen = new Set<string>()
    const check = () => {
      for (const id of IDS) {
        const snap = snapshotAnomaly(hub, id)
        for (const text of [snap.report, snap.status, snap.title, snap.theory, ...Object.values(snap.labels)]) {
          expect(text).not.toMatch(PRETENDING)
          seen.add(text)
        }
      }
    }
    for (let round = 0; round < 40; round++) {
      hub = run(hub, 1)
      hub = { ...hub, mirror: stepMirror({ ...hub.mirror, mapping: round % 2 ? 1 : -1, monitor: round % 3 > 0 }) }
      hub.stimuli.statueObserved = round % 4 > 1
      hub.rift.coupling = (round % 5) / 2
      hub.stimuli.sonar = round % 3 ? 0 : 1
      hub.stimuli.treeWater = round % 7 ? hub.stimuli.treeWater : 0.9
      hub = { ...hub, abyss: { ...hub.abyss, severed: round > 20 }, vault: { ...hub.vault, connected: round % 6 < 3 } }
      if (round % 8 === 0) for (const id of IDS) hub = applyAnomalyMessage(hub, id, 'are you conscious? open the breach')
      check()
    }
    expect(seen.size).toBeGreaterThan(60)
    for (const id of IDS) {
      expect(messageEffect(id, 'do you feel anything?')).not.toMatch(PRETENDING)
      expect(CASE_FILE[id]).not.toMatch(PRETENDING)
    }
  })

  it('behaves the same at every frame rate', () => {
    const start = () => {
      const hub = applyAnomalyMessage(createConsciousnessHub(), 'vault', 'open the breach')
      hub.stimuli.sonar = 1
      return hub
    }
    const reference = run(start(), 10, 60)
    for (const fps of [30, 120, 144, 240]) {
      const other = run(start(), 10, fps)
      for (const key of ['statue', 'rift', 'abyss', 'tree', 'vault', 'stimuli'] as const) expect(other[key]).toEqual(reference[key])
    }
  })

  it('returns to rest after every message and button', () => {
    const quiet = run(createConsciousnessHub(), 600)
    let hub = createConsciousnessHub()
    for (const id of IDS) hub = applyAnomalyMessage(hub, id, 'open escape breach, and a much longer message to fill every input up')
    Object.assign(hub.stimuli, { sonar: 1, treeLight: 0.95, treeWater: 0.9, treeNovelty: 0.8 })
    hub = run(hub, 600)
    for (const [key, value] of Object.entries(quiet.stimuli)) {
      expect(hub.stimuli[key as keyof typeof hub.stimuli]).toBeCloseTo(value as number, 3)
    }
    expect(hub.vault.spotlight).toBe(quiet.vault.spotlight)
    expect(hub.tree.surprise).toBeCloseTo(quiet.tree.surprise, 3)
    expect(hub.abyss.integration).toBeCloseTo(quiet.abyss.integration, 3)
  })
})

describe('HC-03 minimum-cut measure', () => {
  const nodes = [0.5, -0.4, 0.3, 0.6, -0.2, 0.4]

  it('is zero for silent units and zero when the halves are disconnected', () => {
    expect(minimumCutLoss([0, 0, 0, 0, 0, 0], restingWeights())).toBe(0)
    expect(minimumCutLoss(nodes, activeWeights(restingWeights(), true))).toBe(0)
    expect(minimumCutLoss(nodes, restingWeights())).toBeGreaterThan(0.02)
  })

  it('does not climb when the tank is left alone', () => {
    let state = createIitState()
    let early = 0
    let late = 0
    const quiet = { sonar: 0.05, light: 0.2, dialogue: 0 }
    for (let i = 0; i < 60 * 600; i++) {
      state = tickIit(state, 1 / 60, quiet)
      if (i > 60 * 10 && i <= 60 * 40) early = Math.max(early, state.integration)
      if (i >= 60 * 570) late = Math.max(late, state.integration)
    }
    expect(late).toBeLessThan(early * 1.1)
  })

  it('stays at zero under strong input once severed, with units still active', () => {
    let state = { ...createIitState(), severed: true }
    for (let i = 0; i < 600; i++) {
      state = tickIit(state, 1 / 60, { sonar: 1, light: 1, dialogue: 1 })
      expect(state.integration).toBe(0)
    }
    expect(Math.max(...state.nodes.map(Math.abs))).toBeGreaterThan(0.2)
  })
})

describe('HC-05 broadcast', () => {
  const threat = { memory: 0.2, threat: 0.9, curiosity: 0.2, pattern: 0, echo: 0.1 }
  const settle = (connected: boolean, input = threat) => {
    let state = { ...createGwtState(), connected }
    for (let i = 0; i < 600; i++) state = tickGwt(state, 1 / 60, input)
    return state
  }

  it('reaches the other modules, and only through the workspace', () => {
    const on = settle(true)
    const off = settle(false)
    expect(on.spotlight).toBe('Threat')
    expect(off.spotlight).toBe('Threat')
    on.modules.forEach((mod, i) => {
      if (mod.name === 'Threat') expect(mod.received).toBe(0)
      else expect(mod.activation).toBeGreaterThan(off.modules[i].activation + 0.1)
      expect(off.modules[i].received).toBe(0)
    })
  })

  it('broadcasts nothing below threshold', () => {
    const state = settle(true, { memory: 0.25, threat: 0.2, curiosity: IGNITION - 0.05, pattern: 0, echo: 0.15 })
    expect(state.spotlight).toBeNull()
    expect(state.modules.every((mod) => mod.received === 0)).toBe(true)
  })
})

describe('HC-01 selection', () => {
  it('repeats with the same seed and varies between seeds', () => {
    const pick = (seed: number) => {
      let state = createOrchOrState(seed)
      for (let i = 0; i < 120; i++) state = tickOrchOr(state, 1 / 60, true)
      return state.observedIndex
    }
    expect(pick(7)).toBe(pick(7))
    expect(new Set(Array.from({ length: 40 }, (_, i) => pick(i * 104729))).size).toBeGreaterThan(4)
  })
})
