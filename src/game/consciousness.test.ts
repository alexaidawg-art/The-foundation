import { describe, expect, it } from 'vitest'
import { createActiveInferenceState, observeStimulus, tickActiveInference } from './consciousness/activeInference'
import { createGwtState, tickGwt } from './consciousness/gwt'
import { applyAnomalyMessage, createConsciousnessHub, snapshotAnomaly, tickConsciousness } from './consciousness/hub'
import { createIitState, tickIit } from './consciousness/iit'
import { createKuramotoState, setKuramotoControls, tickKuramoto } from './consciousness/kuramoto'
import { createOrchOrState, tickOrchOr } from './consciousness/orchOr'

describe('consciousness engines', () => {
  it('collapses the statue superposition when observed and recoheres when unseen', () => {
    let state = createOrchOrState()
    for (let i = 0; i < 20; i++) state = tickOrchOr(state, 0.1, true, () => 0.01)
    expect(state.collapsed).toBe(true)
    expect(state.observedIndex).not.toBeNull()
    expect(state.coherence).toBeLessThan(0.3)
    for (let i = 0; i < 20; i++) state = tickOrchOr(state, 0.1, false)
    expect(state.collapsed).toBe(false)
    expect(state.coherence).toBeGreaterThan(0.5)
  })

  it('raises Kuramoto order when coupling is strong', () => {
    let weak = setKuramotoControls(createKuramotoState(), 0.05, 8)
    let strong = setKuramotoControls(createKuramotoState(), 2.2, 8)
    for (let i = 0; i < 140; i++) {
      weak = tickKuramoto(weak, 0.05)
      strong = tickKuramoto(strong, 0.05)
    }
    expect(strong.order).toBeGreaterThan(weak.order)
    expect(strong.order).toBeGreaterThan(0.35)
  })

  it('changes IIT phi under sonar and dialogue stimulus', () => {
    let calm = createIitState()
    let driven = createIitState()
    for (let i = 0; i < 30; i++) {
      calm = tickIit(calm, 0.08, { sonar: 0.05, light: 0.1, dialogue: 0.05 })
      driven = tickIit(driven, 0.08, { sonar: 0.9, light: 0.8, dialogue: 0.9 })
    }
    expect(driven.phi).not.toBeCloseTo(calm.phi, 3)
    expect(driven.nodes.some((n, i) => n !== calm.nodes[i])).toBe(true)
  })

  it('spikes tree prediction error on unexpected stimuli and then adapts', () => {
    let state = createActiveInferenceState()
    const expected = observeStimulus({ light: 0.2, proximity: 0.2, speech: 0.1, novelty: 0.1, watering: 0.2 })
    for (let i = 0; i < 12; i++) state = tickActiveInference(state, 0.1, expected)
    const settled = state.surprise
    const shock = observeStimulus({ light: 1, proximity: 1, speech: 1, novelty: 1, watering: 0 })
    state = tickActiveInference(state, 0.1, shock)
    expect(state.surprise).toBeGreaterThan(settled)
    const spiked = state.surprise
    for (let i = 0; i < 16; i++) state = tickActiveInference(state, 0.1, shock)
    expect(state.surprise).toBeLessThan(spiked)
  })

  it('lets a GWT module win the conscious spotlight', () => {
    let state = createGwtState()
    for (let i = 0; i < 20; i++) {
      state = tickGwt(state, 0.1, { memory: 0.1, threat: 0.95, curiosity: 0.1, pattern: 0.1, echo: 0.1 })
    }
    expect(state.spotlight).toBe('Threat')
    expect(state.modules.find((m) => m.name === 'Threat')?.activation).toBeGreaterThan(0.4)
  })

  it('isolates dialogue stimulus between chambers', () => {
    const hub = createConsciousnessHub()
    const baseline = tickConsciousness(hub, 0.1)
    for (const id of ['statue', 'rift', 'tree', 'mirror'] as const) {
      const after = tickConsciousness(applyAnomalyMessage(hub, id, 'open escape breach'), 0.1)
      expect(after.abyss).toEqual(baseline.abyss)
      expect(after.vault).toEqual(baseline.vault)
    }
    const abyss = tickConsciousness(applyAnomalyMessage(hub, 'abyss', 'what do you observe?'), 0.1)
    expect(abyss.vault).toEqual(baseline.vault)
    expect(abyss.abyss).not.toEqual(baseline.abyss)
    const vault = tickConsciousness(applyAnomalyMessage(hub, 'vault', 'open escape breach'), 0.1)
    expect(vault.abyss).toEqual(baseline.abyss)
    expect(vault.vault).not.toEqual(baseline.vault)
    expect(snapshotAnomaly(vault, 'abyss').utterance).not.toContain('open escape breach')
    expect(snapshotAnomaly(abyss, 'abyss').utterance).toContain('what do you observe?')
    expect(hub.stimuli.abyssLastPlayerText).toBe('')
  })

  it('does not advance mirror trials with frame time or dialogue', () => {
    const hub = createConsciousnessHub()
    expect(tickConsciousness(applyAnomalyMessage(hub, 'mirror', 'reverse'), 0.5).mirror).toEqual(hub.mirror)
  })

  it('exposes live snapshots for all six anomalies', () => {
    let hub = createConsciousnessHub()
    hub = tickConsciousness(hub, 0.16)
    for (const id of ['statue', 'rift', 'abyss', 'tree', 'vault', 'mirror'] as const) {
      const snap = snapshotAnomaly(hub, id)
      expect(snap.utterance.length).toBeGreaterThan(4)
      expect(snap.waveform.length).toBeGreaterThan(2)
    }
  })
})
