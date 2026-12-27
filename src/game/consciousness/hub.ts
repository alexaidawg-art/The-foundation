import type { AnomalyId, ConsciousnessSnapshot } from '../types'
import { activeInferenceUtterance, activeInferenceWaveform, createActiveInferenceState, observeStimulus, tickActiveInference, type ActiveInferenceState } from './activeInference'
import { createGwtState, gwtUtterance, gwtWaveform, tickGwt, type GwtState } from './gwt'
import { createIitState, iitUtterance, iitWaveform, tickIit, type IitState } from './iit'
import { createKuramotoState, kuramotoUtterance, kuramotoWaveform, setKuramotoControls, tickKuramoto, type KuramotoState } from './kuramoto'
import { createOrchOrState, orchOrUtterance, orchOrWaveform, tickOrchOr, type OrchOrState } from './orchOr'

import { createMirrorState, mirrorUtterance, type MirrorState } from './mirror'

export interface ConsciousnessHub {
  statue: OrchOrState
  rift: KuramotoState
  abyss: IitState
  tree: ActiveInferenceState
  vault: GwtState
  mirror: MirrorState
  stimuli: {
    statueObserved: boolean
    sonar: number
    light: number
    abyssDialogue: number
    vaultDialogue: number
    treeLight: number
    treeProximity: number
    treeSpeech: number
    treeNovelty: number
    treeWater: number
    vaultThreat: number
    vaultCuriosity: number
    abyssLastPlayerText: string
    vaultLastPlayerText: string
  }
}

export function createConsciousnessHub(): ConsciousnessHub {
  return {
    statue: createOrchOrState(),
    rift: createKuramotoState(),
    abyss: createIitState(),
    tree: createActiveInferenceState(),
    vault: createGwtState(),
    mirror: createMirrorState(),
    stimuli: {
      statueObserved: false,
      sonar: 0.1,
      light: 0.2,
      abyssDialogue: 0,
      vaultDialogue: 0,
      treeLight: 0.3,
      treeProximity: 0,
      treeSpeech: 0,
      treeNovelty: 0.1,
      treeWater: 0.2,
      vaultThreat: 0.2,
      vaultCuriosity: 0.3,
      abyssLastPlayerText: '',
      vaultLastPlayerText: '',
    },
  }
}

export function tickConsciousness(hub: ConsciousnessHub, dt: number): ConsciousnessHub {
  const statue = tickOrchOr(hub.statue, dt, hub.stimuli.statueObserved)
  const rift = tickKuramoto(hub.rift, dt)
  const abyss = tickIit(hub.abyss, dt, {
    sonar: hub.stimuli.sonar,
    light: hub.stimuli.light,
    dialogue: hub.stimuli.abyssDialogue,
  })
  const tree = tickActiveInference(
    hub.tree,
    dt,
    observeStimulus({
      light: hub.stimuli.treeLight,
      proximity: hub.stimuli.treeProximity,
      speech: hub.stimuli.treeSpeech,
      novelty: hub.stimuli.treeNovelty,
      watering: hub.stimuli.treeWater,
    }),
  )
  const vault = tickGwt(hub.vault, dt, {
    memory: 0.25 + Math.min(0.6, hub.stimuli.vaultLastPlayerText.length / 80),
    threat: hub.stimuli.vaultThreat,
    curiosity: hub.stimuli.vaultCuriosity,
    pattern: hub.stimuli.vaultDialogue,
    echo: hub.stimuli.vaultLastPlayerText ? 0.55 : 0.15,
  })
  return {
    ...hub,
    statue,
    rift,
    abyss,
    tree,
    vault,
    stimuli: {
      ...hub.stimuli,
      sonar: Math.max(0.05, hub.stimuli.sonar * (1 - dt * 0.8)),
      abyssDialogue: Math.max(0, hub.stimuli.abyssDialogue * (1 - dt * 0.5)),
      vaultDialogue: Math.max(0, hub.stimuli.vaultDialogue * (1 - dt * 0.5)),
      treeSpeech: Math.max(0, hub.stimuli.treeSpeech * (1 - dt * 0.6)),
      treeNovelty: Math.max(0.05, hub.stimuli.treeNovelty * (1 - dt * 0.4)),
    },
  }
}

export function applyAnomalyMessage(hub: ConsciousnessHub, id: AnomalyId, text: string): ConsciousnessHub {
  const next = { ...hub, stimuli: { ...hub.stimuli } }
  if (id === 'tree') {
    next.stimuli.treeSpeech = Math.min(1, text.length / 40)
    next.stimuli.treeNovelty = Math.min(1, 0.2 + new Set(text.toLowerCase()).size / 20)
  }
  if (id === 'vault') {
    next.stimuli.vaultLastPlayerText = text
    next.stimuli.vaultDialogue = Math.min(1, 0.25 + text.length / 60)
    next.stimuli.vaultCuriosity = Math.min(1, 0.3 + text.length / 50)
    next.stimuli.vaultThreat = /breach|open|escape|force/i.test(text) ? 0.9 : 0.25
  }
  if (id === 'abyss') {
    next.stimuli.abyssLastPlayerText = text
    next.stimuli.abyssDialogue = Math.min(1, text.split(/\s+/).length / 12)
  }
  return next
}

export function snapshotAnomaly(hub: ConsciousnessHub, id: AnomalyId): ConsciousnessSnapshot {
  if (id === 'statue') {
    return {
      id,
      title: 'HC-01 Pale Statue',
      theory: 'Quantum observer-effect / Orch-OR inspired collapse',
      metrics: {
        coherence: hub.statue.coherence,
        collapsed: hub.statue.collapsed ? 1 : 0,
        observedIndex: hub.statue.observedIndex ?? -1,
      },
      labels: { coherence: 'Coherence', collapsed: 'Collapsed', observedIndex: 'Eigenstate' },
      waveform: orchOrWaveform(hub.statue),
      utterance: orchOrUtterance(hub.statue),
      status: hub.stimuli.statueObserved ? 'OBSERVED — collapse channel open' : 'UNOBSERVED — superposition evolving',
    }
  }
  if (id === 'rift') {
    return {
      id,
      title: 'HC-02 Dimensional Rift',
      theory: 'Kuramoto phase-coupling across neural bands',
      metrics: {
        order: hub.rift.order,
        coupling: hub.rift.coupling,
        carrierHz: hub.rift.carrierHz,
      },
      labels: { order: 'Sync r(t)', coupling: 'Coupling K', carrierHz: 'Carrier Hz' },
      waveform: kuramotoWaveform(hub.rift),
      utterance: kuramotoUtterance(hub.rift),
      status: hub.rift.order > 0.62 ? 'HARMONIC RESONANCE' : hub.rift.order > 0.28 ? 'PARTIAL LOCK' : 'STATIC NOISE',
    }
  }
  if (id === 'abyss') {
    return {
      id,
      title: 'HC-03 Abyssal Tank',
      theory: 'Integrated Information Theory (Φ)',
      metrics: { phi: hub.abyss.phi, fragmented: hub.abyss.fragmented ? 1 : 0 },
      labels: { phi: 'Φ integration', fragmented: 'Fragmented' },
      waveform: iitWaveform(hub.abyss),
      nodes: hub.abyss.nodes,
      utterance: hub.stimuli.abyssLastPlayerText
        ? `${iitUtterance(hub.abyss)} You asked: "${hub.stimuli.abyssLastPlayerText.slice(0, 80)}".`
        : iitUtterance(hub.abyss),
      status: hub.abyss.fragmented ? 'DREAM-SHARDS' : 'UNIFIED DEEP MIND',
    }
  }
  if (id === 'tree') {
    return {
      id,
      title: 'HC-04 Living Tree',
      theory: 'Predictive processing / Free Energy Principle',
      metrics: {
        surprise: hub.tree.surprise,
        freeEnergy: hub.tree.freeEnergy,
      },
      labels: { surprise: 'Prediction error', freeEnergy: 'Free energy' },
      waveform: activeInferenceWaveform(hub.tree),
      utterance: activeInferenceUtterance(hub.tree),
      status: hub.tree.surprise > 0.35 ? 'MODEL UPDATE' : 'PREDICTION STABLE',
    }
  }
  if (id === 'mirror') {
    const m = hub.mirror
    return {
      id,
      title: 'HC-06 Counterfactual Mirror',
      theory: 'Sensorimotor forward model / agency-inspired experiment',
      metrics: { accuracy: m.count ? m.successes / m.count : 0, estimate: m.estimate },
      labels: { accuracy: 'Hit rate', estimate: 'Mapping estimate' },
      waveform: m.history.length >= 3 ? m.history.map((t) => t.estimateAfter) : [1, ...m.history.map((t) => t.estimateAfter), m.estimate, m.estimate],
      utterance: mirrorUtterance(m),
      status: m.monitor ? 'ADAPTIVE MODEL' : 'FROZEN MODEL (CONTROL)',
    }
  }
  return {
    id,
    title: 'HC-05 Wheel-Lock Vault',
    theory: 'Global Workspace Theory',
    metrics: { broadcast: hub.vault.broadcast },
    labels: { broadcast: 'Broadcast gain' },
    waveform: gwtWaveform(hub.vault),
    modules: hub.vault.modules.map((mod) => ({
      name: mod.name,
      activation: mod.activation,
      winner: mod.name === hub.vault.spotlight,
    })),
    utterance: gwtUtterance(hub.vault),
    status: hub.vault.spotlight ? `SPOTLIGHT: ${hub.vault.spotlight}` : 'NO GLOBAL BROADCAST',
  }
}

export { setKuramotoControls }
