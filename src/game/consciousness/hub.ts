import type { AnomalyId, ConsciousnessSnapshot } from '../types'
import { createGwtState, gwtReport, gwtWaveform, tickGwt, type GwtState } from './gwt'
import { createIitState, iitReport, iitWaveform, tickIit, type IitState } from './iit'
import { createKuramotoState, kuramotoReport, kuramotoWaveform, setKuramotoControls, tickKuramoto, type KuramotoState } from './kuramoto'

import { createStatueState, GRID, statueReport, tickStatue, type StatueState } from './statue'
import { createLiveTree, treeReport, type LiveTree } from './tree'
import { blankReport, createLiveBlank, LEARNED, TEST, tickBlank, wiringByTurn, type LiveBlank } from './blank'
import { chorusReport, createLiveChorus, tickChorus, worthLately, type LiveChorus } from './chorusLive'
import { createLiveEnsemble, ensembleReport, ensembleWorth, tickEnsemble, type LiveEnsemble } from './ensembleLive'
import { createLiveFilter, filterReport, filterWorth, tickFilter, weightOnReal, type LiveFilter } from './filterLive'
import { createLivePerceptron, perceptronReport, rightLately, tickPerceptron, type LivePerceptron } from './perceptronLive'
import { createLiveSpotlight, spotlightReport, tickSpotlight, type LiveSpotlight } from './spotlight'
import { mnemosyneReport, type MnemosyneState } from './mnemosyne'
import { createObserverState, EVENTS, observerReport, type ObserverState } from './observer'
import { createMirrorState, mirrorUtterance, type MirrorState } from './mirror'

/** Every chamber advances in steps of this length, whatever the display's frame rate. */
export const SIM_STEP = 1 / 60

/** Inputs drift back to these values, so no message or button changes a chamber for good. */
const REST = {
  sonar: 0.05, abyssDialogue: 0, vaultDialogue: 0, vaultMemory: 0.25, vaultEcho: 0.15,
  vaultThreat: 0.2, vaultCuriosity: 0.3,
}
const DECAY: typeof REST = {
  sonar: 0.8, abyssDialogue: 0.5, vaultDialogue: 0.5, vaultMemory: 0.05, vaultEcho: 0.3,
  vaultThreat: 0.4, vaultCuriosity: 0.4,
}

export interface ConsciousnessHub {
  /** Time received but not yet simulated, always less than one step. */
  pending: number
  statue: StatueState
  rift: KuramotoState
  abyss: IitState
  tree: LiveTree
  vault: GwtState
  mirror: MirrorState
  observer: ObserverState
  mnemosyne: MnemosyneState
  blank: LiveBlank
  spotlight: LiveSpotlight
  perceptron: LivePerceptron
  chorus: LiveChorus
  filter: LiveFilter
  ensemble: LiveEnsemble
  stimuli: {
    sonar: number
    light: number
    abyssDialogue: number
    vaultDialogue: number
    vaultThreat: number
    vaultCuriosity: number
    vaultMemory: number
    vaultEcho: number
  }
}

export function createConsciousnessHub(): ConsciousnessHub {
  return {
    pending: 0,
    statue: createStatueState(),
    rift: createKuramotoState(),
    abyss: createIitState(),
    tree: createLiveTree(),
    vault: createGwtState(),
    mirror: createMirrorState(),
    observer: createObserverState(),
    mnemosyne: { episode: null, result: null },
    blank: createLiveBlank(),
    spotlight: createLiveSpotlight(),
    perceptron: createLivePerceptron(),
    chorus: createLiveChorus(),
    filter: createLiveFilter(),
    ensemble: createLiveEnsemble(),
    stimuli: {
      sonar: 0.1,
      light: 0.2,
      abyssDialogue: 0,
      vaultDialogue: 0,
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
  tickBlank(hub.blank, dt)
  tickSpotlight(hub.spotlight, dt)
  tickPerceptron(hub.perceptron, dt)
  tickChorus(hub.chorus, dt)
  tickFilter(hub.filter, dt)
  tickEnsemble(hub.ensemble, dt)
  const statue = tickStatue(hub.statue, dt)
  const rift = tickKuramoto(hub.rift, dt)
  const abyss = tickIit(hub.abyss, dt, {
    sonar: hub.stimuli.sonar,
    light: hub.stimuli.light,
    dialogue: hub.stimuli.abyssDialogue,
  })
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
    vault,
    stimuli: settle(hub.stimuli, dt),
  }
}

export function applyAnomalyMessage(hub: ConsciousnessHub, id: AnomalyId, text: string): ConsciousnessHub {
  const next = { ...hub, stimuli: { ...hub.stimuli } }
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
    const { statue } = hub
    const columns = Array.from({ length: GRID }, (_, x) => statue.seen.reduce((sum, v, i) => (i % GRID === x ? sum + v : sum), 0) / GRID)
    return {
      id,
      title: 'HC-01 Pale Statue',
      theory: 'Vision by rhythm (inspired by the 40 Hz binding hypothesis of Crick and Koch, 1990)',
      metrics: { cells: statue.seen.filter((v) => v > 0).length / (GRID * GRID) },
      labels: { cells: 'Share of cells lit' },
      waveform: columns,
      grid: { size: GRID, light: statue.seen, groups: statue.groups },
      report: statueReport(statue),
      status: `${statue.covered ? 'EYES COVERED (CONTROL)' : statue.card ? 'LOOKING AT A TEST PICTURE' : 'LOOKING AT THE ROOM'}, ${statue.frequency} Hz`,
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
    const { tree } = hub
    return {
      id,
      title: 'HC-04 Living Tree',
      theory: 'Associative learning maze (modeled loosely on Gagliano et al., 2016)',
      metrics: { link: tree.tree.link, lean: tree.lean },
      labels: { link: 'Fan-light link', lean: 'Growth in test' },
      waveform: [...Array<number>(Math.max(0, 3 - tree.links.length)).fill(0), ...tree.links],
      report: treeReport(tree),
      status: tree.canLearn ? 'CAN LEARN' : 'CANNOT LEARN (CONTROL)',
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
  if (id === 'observer') {
    const { observer } = hub
    return {
      id,
      title: 'HC-09 The Observer',
      theory: 'Inner-text feedback loop (does a language model gain from its own last sentence?)',
      metrics: { step: observer.step / EVENTS },
      labels: { step: 'Episode progress' },
      waveform: [],
      report: observerReport(observer),
      status: observer.arm === 'own' ? 'LOOP CLOSED' : 'LOOP CHANGED OR CUT (CONTROL)',
    }
  }
  if (id === 'mnemosyne') {
    return {
      id,
      title: 'HC-07 The Mnemosyne',
      theory: 'Reconstructive memory and conflict detection (inspired by Bartlett, 1932)',
      metrics: {},
      labels: {},
      waveform: [],
      report: mnemosyneReport(hub.mnemosyne),
      status: hub.mnemosyne.episode ? `RETOLD ${hub.mnemosyne.episode.retold} TIMES` : 'NOTHING STORED',
    }
  }
  if (id === 'blank') {
    const { net, recent } = hub.blank
    const turns = wiringByTurn(net)
    const total = turns.reduce((a, b) => a + b, 0)
    const meals = recent.filter(Boolean).length
    return {
      id,
      title: 'HC-15 The Blank',
      theory: 'Self-wiring spiking network (Hebbian plasticity gated by hunger and memory)',
      metrics: { hunger: net.hunger, right: total ? turns[0] / total : 0 },
      labels: { hunger: 'Hunger', right: 'Output wiring that fits the body' },
      waveform: [],
      report: blankReport(hub.blank),
      status: recent.length === TEST && meals >= LEARNED ? 'FINDING FOOD' : net.world.meals ? 'EATING NOW AND THEN' : 'NOTHING EATEN YET',
    }
  }
  if (id === 'palate') {
    return { id, title: 'HC-22 The Palate', theory: 'Chemical sampling and learned resource valuation',
      metrics: {}, labels: {}, waveform: [], report: 'Two anonymous chemical measurements per object; no preset cue valuation.', status: 'EXPERIMENT READY' }
  }
  if (id === 'ear') {
    return { id, title: 'HC-21 The Ear', theory: 'Outcome-driven sensory channel selection (inspired by Gordon Pask)',
      metrics: {}, labels: {}, waveform: [], report: 'Twelve available channels; two acquired per trial.', status: 'EXPERIMENT READY' }
  }
  if (id === 'ensemble') {
    const { x } = hub.ensemble.self.gate
    return {
      id,
      title: 'HC-23 The Ensemble',
      theory: 'Filter, hunch and meeting place in one creature: do tested parts help each other?',
      metrics: { food: x[27], water: x[28], worth: Math.max(0, Math.min(1, ensembleWorth(hub.ensemble) / 3)) },
      labels: { food: 'How sure of food', water: 'How sure of water', worth: 'Recent success' },
      waveform: [],
      report: ensembleReport(hub.ensemble),
      status: `${[...hub.ensemble.self.build].filter((c) => c === '1').length} OF 3 PARTS`,
    }
  }
  if (id === 'filter') {
    return {
      id,
      title: 'HC-20 The Filter',
      theory: 'Trust in a report, earned by checking it (related to sensory gating and reality monitoring)',
      metrics: { real: weightOnReal(hub.filter), worth: Math.max(0, Math.min(1, filterWorth(hub.filter) / 3)) },
      labels: { real: 'Weight on reports not made up', worth: 'Recent success' },
      waveform: [],
      report: filterReport(hub.filter),
      status: hub.filter.mind.gate === 'open' ? 'FILTER OPEN' : 'FILTER IN USE',
    }
  }
  if (id === 'chorus') {
    const { creature, world } = hub.chorus.life
    const running = creature.on.filter(Boolean).length
    return {
      id,
      title: 'HC-19 The Chorus',
      theory: 'Many processes at once (inspired by Baars and by the Society of Marvin Minsky)',
      metrics: { food: world.needs[0], water: world.needs[1], worth: Math.max(0, Math.min(1, worthLately(hub.chorus) / 3)) },
      labels: { food: 'Need for food', water: 'Need for water', worth: 'Recent success' },
      waveform: [],
      report: chorusReport(hub.chorus),
      status: `${running} OF 5 PROCESSES REPORTING`,
    }
  }
  if (id === 'perceptron') {
    const right = rightLately(hub.perceptron)
    return {
      id,
      title: 'HC-18 The Perceptron',
      theory: 'Learning from mistakes (the perceptron of Frank Rosenblatt, 1958, and its successors)',
      metrics: { right },
      labels: { right: 'Right answers, last 200 pictures' },
      waveform: [],
      report: perceptronReport(hub.perceptron),
      status: hub.perceptron.machine.startsWith('original') ? '1958 STYLE' : 'REBUILT',
    }
  }
  if (id === 'spotlight') {
    const { trace, moment, version } = hub.spotlight
    const recent = trace.slice(Math.max(0, moment - 59), moment + 1)
    return {
      id,
      title: 'HC-14 The Spotlight',
      theory: 'Model of its own attention (inspired by the Attention Schema Theory of Graziano)',
      metrics: { read: recent.reduce((sum, t) => sum + t.read, 0) / recent.length },
      labels: { read: 'Target read, last 60 moments' },
      waveform: recent.length >= 3 ? recent.map((t) => t.read) : [0, 0, 0],
      report: spotlightReport(hub.spotlight),
      status: version === 'schema' ? 'MODEL IN USE' : 'OTHER VERSION (CONTROL)',
    }
  }
  return {
    id,
    title: 'HC-05 Wheel-Lock Vault',
    theory: 'Workspace competition (inspired by Global Workspace Theory)',
    metrics: { winner: hub.vault.broadcast, delivered: hub.vault.connected ? hub.vault.broadcast : 0 },
    labels: { winner: 'Winner activation', delivered: 'Delivered to others' },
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
  if (id === 'vault') return 'Module inputs raised by the message\'s length and a short list of alarm words. Its meaning is not processed.'
  return 'No effect. This chamber has no input for messages.'
}

/** Setting only: shown under a "Fiction" label and never derived from a measurement. */
export const CASE_FILE: Record<AnomalyId, string> = {
  statue: 'A pale figure recovered from a flooded quarry. Night staff say its head is never where they left it.',
  rift: 'A tear in the air that hums. Technicians say the server racks run hotter when it is loud.',
  abyss: 'A tank deeper than the floor it stands on. Nobody has signed for the sonar rig.',
  tree: 'A tree found growing in a sealed bunker, with no light and no soil record.',
  vault: 'A wheel-lock door with no room behind it on any blueprint.',
  mirror: 'A mirror whose reflection was once logged moving the wrong way.',
  observer: 'A sealed booth with one window. The visitor log has entries in the same handwriting for every night shift.',
  mnemosyne: 'A filing room found bricked up behind the service hall. Every folder describes the same visitor differently.',
  palate: 'Two sealed testing ports equipped with identical sampling pads and unmarked reagent cards.',
  ear: 'A bank of twelve unmarked terminals. The maintenance card calls for two connections at a time.',
  ensemble: 'Three crates from three closed chambers, bolted together by the night shift. The work order is missing.',
  filter: 'A switchboard where every line rings at once. The operator left a list of numbers not to answer.',
  chorus: 'Five radios in one crate, tuned to different stations. Carried together, they are said to keep better time.',
  perceptron: 'A room-sized cabinet of lamps and wires, delivered from a Navy store. The dust on it is newer than the crate.',
  spotlight: 'A theatre found under the lobby. The lamp follows somebody across the stage every evening at closing time.',
  blank: 'A crate delivered to the lobby with no sender. The packing slip lists its contents as "nothing yet".',
}

export { setKuramotoControls }
