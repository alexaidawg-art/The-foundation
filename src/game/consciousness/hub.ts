import type { AnomalyId, ConsciousnessSnapshot } from '../types'
import { activeInferenceReport, activeInferenceWaveform, createActiveInferenceState, observeStimulus, tickActiveInference, type ActiveInferenceState } from './activeInference'
import { createGwtState, gwtReport, gwtWaveform, tickGwt, type GwtState } from './gwt'
import { createIitState, iitReport, iitWaveform, tickIit, type IitState } from './iit'
import { createKuramotoState, kuramotoReport, kuramotoWaveform, setKuramotoControls, tickKuramoto, type KuramotoState } from './kuramoto'
import { createOrchOrState, orchOrReport, orchOrWaveform, tickOrchOr, type OrchOrState } from './orchOr'

import { createMirrorState, mirrorUtterance, type MirrorState } from './mirror'

/** Every chamber advances in steps of this length, whatever the display's frame rate. */
export const SIM_STEP = 1 / 60

/** Inputs drift back to these values, so no message or button changes a chamber for good. */
const REST = {
  sonar: 0.05, abyssDialogue: 0, vaultDialogue: 0, vaultMemory: 0.25, vaultEcho: 0.15,
  vaultThreat: 0.2, vaultCuriosity: 0.3, treeSpeech: 0, treeNovelty: 0.05, treeLight: 0.3, treeWater: 0.2,
}
const DECAY: typeof REST = {
  sonar: 0.8, abyssDialogue: 0.5, vaultDialogue: 0.5, vaultMemory: 0.05, vaultEcho: 0.3,
  vaultThreat: 0.4, vaultCuriosity: 0.4, treeSpeech: 0.6, treeNovelty: 0.4, treeLight: 0.4, treeWater: 0.2,
}

export interface ConsciousnessHub {
  /** Time received but not yet simulated, always less than one step. */
  pending: number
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
    vaultMemory: number
    vaultEcho: number
  }
}

export function createConsciousnessHub(): ConsciousnessHub {
  return {
    pending: 0,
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
      vaultMemory: 0.25,
      vaultEcho: 0.15,
    },
  }
}

export function tickConsciousness(hub: ConsciousnessHub, dt: number): ConsciousnessHub {
  const available = hub.pending + dt
  const steps = Math.floor(available / SIM_STEP + 1e-6)
  let next = hub
  for (let i = 0; i < steps; i++) next = stepChambers(next, SIM_STEP)
  return { ...next, pending: Math.max(0, available - steps * SIM_STEP) }
}

function settle(stimuli: ConsciousnessHub['stimuli'], dt: number): ConsciousnessHub['stimuli'] {
  const next = { ...stimuli }
  for (const key of Object.keys(REST) as (keyof typeof REST)[]) {
    next[key] += (REST[key] - next[key]) * DECAY[key] * dt
  }
  return next
}

function stepChambers(hub: ConsciousnessHub, dt: number): ConsciousnessHub {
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
    memory: hub.stimuli.vaultMemory,
    threat: hub.stimuli.vaultThreat,
    curiosity: hub.stimuli.vaultCuriosity,
    pattern: hub.stimuli.vaultDialogue,
    echo: hub.stimuli.vaultEcho,
  })
  return {
    ...hub,
    statue,
    rift,
    abyss,
    tree,
    vault,
    stimuli: settle(hub.stimuli, dt),
  }
}

export function applyAnomalyMessage(hub: ConsciousnessHub, id: AnomalyId, text: string): ConsciousnessHub {
  const next = { ...hub, stimuli: { ...hub.stimuli } }
  if (id === 'tree') {
    next.stimuli.treeSpeech = Math.min(1, text.length / 40)
    next.stimuli.treeNovelty = Math.min(1, 0.2 + new Set(text.toLowerCase()).size / 20)
  }
  if (id === 'vault') {
    next.stimuli.vaultMemory = 0.25 + Math.min(0.6, text.length / 80)
    next.stimuli.vaultEcho = 0.55
    next.stimuli.vaultDialogue = Math.min(1, 0.25 + text.length / 60)
    next.stimuli.vaultCuriosity = Math.min(1, 0.3 + text.length / 50)
    next.stimuli.vaultThreat = /breach|open|escape|force/i.test(text) ? 0.9 : 0.25
  }
  if (id === 'abyss') {
    next.stimuli.abyssDialogue = Math.min(1, text.split(/\s+/).length / 12)
  }
  return next
}

export function snapshotAnomaly(hub: ConsciousnessHub, id: AnomalyId): ConsciousnessSnapshot {
  if (id === 'statue') {
    return {
      id,
      title: 'HC-01 Pale Statue',
      theory: 'Observer-effect toy with Orch-OR vocabulary (no quantum process)',
      metrics: {
        coherence: hub.statue.coherence,
        collapsed: hub.statue.collapsed ? 1 : 0,
        observedIndex: hub.statue.observedIndex === null ? 0 : hub.statue.observedIndex + 1,
      },
      labels: { coherence: 'Coherence var.', collapsed: 'State selected', observedIndex: 'Selected state' },
      waveform: orchOrWaveform(hub.statue),
      report: orchOrReport(hub.statue),
      status: hub.stimuli.statueObserved ? 'OBSERVED' : 'UNOBSERVED',
    }
  }
  if (id === 'rift') {
    return {
      id,
      title: 'HC-02 Dimensional Rift',
      theory: 'Kuramoto coupled oscillators',
      metrics: {
        order: hub.rift.order,
        coupling: hub.rift.coupling,
        carrierHz: hub.rift.carrierHz,
      },
      labels: { order: 'Sync r(t)', coupling: 'Coupling K', carrierHz: 'Carrier Hz' },
      waveform: kuramotoWaveform(hub.rift),
      report: kuramotoReport(hub.rift),
      status: hub.rift.order > 0.62 ? 'SYNCHRONIZED' : hub.rift.order > 0.28 ? 'PARTLY SYNCHRONIZED' : 'NEAR CHANCE LEVEL',
    }
  }
  if (id === 'abyss') {
    return {
      id,
      title: 'HC-03 Abyssal Tank',
      theory: 'Recurrent network with a minimum-cut measure (inspired by IIT, not Φ)',
      metrics: { integration: hub.abyss.integration },
      labels: { integration: 'Min-cut loss' },
      waveform: iitWaveform(hub.abyss),
      nodes: hub.abyss.nodes,
      report: iitReport(hub.abyss),
      status: hub.abyss.severed ? 'HALVES DISCONNECTED (CONTROL)' : 'NETWORK CONNECTED',
    }
  }
  if (id === 'tree') {
    return {
      id,
      title: 'HC-04 Living Tree',
      theory: 'Prediction-error learning (inspired by predictive processing)',
      metrics: {
        surprise: hub.tree.surprise,
        freeEnergy: hub.tree.freeEnergy,
      },
      labels: { surprise: 'Prediction error', freeEnergy: 'Error + penalty' },
      waveform: activeInferenceWaveform(hub.tree),
      report: activeInferenceReport(hub.tree),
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
      report: mirrorUtterance(m),
      status: m.monitor ? 'ADAPTIVE MODEL' : 'FROZEN MODEL (CONTROL)',
    }
  }
  return {
    id,
    title: 'HC-05 Wheel-Lock Vault',
    theory: 'Workspace competition (inspired by Global Workspace Theory)',
    metrics: { broadcast: hub.vault.broadcast },
    labels: { broadcast: 'Broadcast level' },
    waveform: gwtWaveform(hub.vault),
    modules: hub.vault.modules.map((mod) => ({
      name: mod.name,
      activation: mod.activation,
      winner: mod.name === hub.vault.spotlight,
    })),
    report: gwtReport(hub.vault),
    status: hub.vault.spotlight ? `${hub.vault.connected ? 'BROADCASTING' : 'BROADCAST CUT (CONTROL)'}: ${hub.vault.spotlight}` : 'NO BROADCAST',
  }
}

/** What a typed message physically does to a chamber. None of the chambers understand language. */
export function messageEffect(id: AnomalyId, text: string): string {
  if (id === 'abyss') return `Input raised by the message's length (${text.split(/\s+/).length} words). Its meaning is not processed.`
  if (id === 'tree') return 'Speech and novelty inputs raised by the message\'s length and variety of letters. Its meaning is not processed.'
  if (id === 'vault') return 'Module inputs raised by the message\'s length and a short list of alarm words. Its meaning is not processed.'
  return 'No effect. This chamber has no input for messages.'
}

/** Setting only: shown under a "Fiction" label and never derived from a measurement. */
export const CASE_FILE: Record<AnomalyId, string> = {
  statue: 'A pale figure recovered from a flooded quarry. Night staff disagree about which alcove it stood in.',
  rift: 'A tear in the air that hums. Technicians say the server racks run hotter when it is loud.',
  abyss: 'A tank deeper than the floor it stands on. Nobody has signed for the sonar rig.',
  tree: 'A tree found growing in a sealed bunker, with no light and no soil record.',
  vault: 'A wheel-lock door with no room behind it on any blueprint.',
  mirror: 'A mirror whose reflection was once logged moving the wrong way.',
}

export { setKuramotoControls }
