import { describe, expect, it } from 'vitest'
import { createGwtState, tickGwt } from './consciousness/gwt'
import { applyAnomalyMessage, createConsciousnessHub, snapshotAnomaly, tickConsciousness } from './consciousness/hub'
import { createIitState, tickIit } from './consciousness/iit'
import { createKuramotoState, setKuramotoControls, tickKuramoto } from './consciousness/kuramoto'

describe('consciousness engines', () => {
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

  it('changes the integration measure under sonar and dialogue stimulus', () => {
    let calm = createIitState()
    let driven = createIitState()
    for (let i = 0; i < 30; i++) {
      calm = tickIit(calm, 0.08, { sonar: 0.05, light: 0.1, dialogue: 0.05 })
      driven = tickIit(driven, 0.08, { sonar: 0.9, light: 0.8, dialogue: 0.9 })
    }
    expect(driven.integration).toBeGreaterThan(calm.integration * 2)
    expect(driven.nodes.some((n, i) => n !== calm.nodes[i])).toBe(true)
  })

  it('lets a GWT module win the workspace', () => {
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
    expect(hub.stimuli.abyssDialogue).toBe(0)
    expect(hub.stimuli.vaultThreat).toBe(0.2)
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
      expect(snap.report.length).toBeGreaterThan(4)
      expect(snap.waveform.length).toBeGreaterThan(2)
    }
  })
})
