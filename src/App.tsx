import { useEffect, useMemo, useRef, useState } from 'react'
import './App.css'
import { CouncilPanel } from './game/council/CouncilPanel'
import { COUNCIL_TILES, DEFAULT_LLM, INTERACT_RANGE, TILE_SIZE, VIEW_H, VIEW_W } from './game/constants'
import {
  applyAnomalyMessage,
  CASE_FILE,
  createConsciousnessHub,
  messageEffect,
  setKuramotoControls,
  snapshotAnomaly,
  tickConsciousness,
} from './game/consciousness/hub'
import { createMirrorState, MIRROR_BASELINE, MIRROR_REVERSAL, runMirrorExperiment, stepMirror, type MirrorExperiment, type MirrorState } from './game/consciousness/mirror'
import { nearestDoor, worldToTile } from './game/map/collision'
import { cloneDoors, toggleDoor } from './game/map/doors'
import { anomalyNear, createFacilityMap, roomAt } from './game/map/facilityMap'
import { completeNpcDialogue, normalizeSettings } from './game/npc/localLlm'
import { ChorusControls } from './game/consciousness/ChorusControls'
import { PalateControls } from './game/consciousness/PalateControls'
import { EnsembleControls } from './game/consciousness/EnsembleControls'
import { EarControls } from './game/consciousness/EarControls'
import { FilterControls } from './game/consciousness/FilterControls'
import { PerceptronControls } from './game/consciousness/PerceptronControls'
import { SpotlightControls } from './game/consciousness/SpotlightControls'
import { BlankControls } from './game/consciousness/BlankControls'
import { MnemosyneControls } from './game/consciousness/MnemosyneControls'
import { ObserverControls } from './game/consciousness/ObserverControls'
import { StatueControls, TreeControls } from './game/consciousness/ChamberExperiments'
import { viewOf } from './game/consciousness/statue'
import {
  ZOOM_DEFAULT,
  clampZoom,
  followCamera,
  loadStoredZoom,
  pointerToWorld,
  stepZoom,
  storeZoom,
} from './game/render/camera'
import { renderGame, ROLE_COLORS } from './game/render/renderer'
import { npcAt, spawnNpcs, updateNpcs, type NpcActor } from './game/sim/npcSim'
import { createPlayer, setPlayerPath, updatePlayer, type PlayerActor } from './game/sim/player'
import type { AnomalyId, ChatTurn, LlmSettings } from './game/types'

type Mode = 'title' | 'play'

interface DialogueState {
  npcId: string
  name: string
  turns: ChatTurn[]
  pending: boolean
}

/** The 10 x 10 tiles in front of the statue: its chamber floor and the corridor outside the glass. */
const STATUE_VIEW = { x: 15, y: 5 }

/** How bright each person looks to the statue, from the color of their clothes. */
const BRIGHTNESS = Object.fromEntries(Object.entries(ROLE_COLORS).map(([role, { body }]) => {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(body.slice(i, i + 2), 16) / 255)
  return [role, 0.3 + 0.6 * (0.3 * r + 0.59 * g + 0.11 * b)]
}))

const SETTINGS_KEY = 'foundation-llm-settings'

function loadSettings(): LlmSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return normalizeSettings(raw ? (JSON.parse(raw) as Partial<LlmSettings>) : DEFAULT_LLM)
  } catch {
    return normalizeSettings(DEFAULT_LLM)
  }
}

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const map = useMemo(() => createFacilityMap(), [])
  const [mode, setMode] = useState<Mode>('title')
  const [settingsOpen, setSettingsOpen] = useState(false)
  const [settings, setSettings] = useState<LlmSettings>(() => loadSettings())
  const [debugCollision, setDebugCollision] = useState(false)
  const [prompt, setPrompt] = useState('')
  const [dialogue, setDialogue] = useState<DialogueState | null>(null)
  const [draft, setDraft] = useState('')
  const [anomalyId, setAnomalyId] = useState<AnomalyId | null>(null)
  const [anomalyDraft, setAnomalyDraft] = useState('')
  const [anomalyLog, setAnomalyLog] = useState<string[]>([])
  const [mirrorComparison, setMirrorComparison] = useState<MirrorExperiment | null>(null)
  const [councilOpen, setCouncilOpen] = useState(false)
  const [consoleTick, setConsoleTick] = useState(0)
  const [llmNote, setLlmNote] = useState('Local brain fallback ready')
  const [zoom, setZoom] = useState(() => loadStoredZoom())

  const keys = useRef(new Set<string>())
  const touch = useRef({ x: 0, y: 0 })
  const zoomRef = useRef(zoom)
  const pointersRef = useRef(new Map<number, { x: number; y: number }>())
  const pinchRef = useRef<{ distance: number; zoom: number } | null>(null)
  const tapRef = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const lastTapRef = useRef({ time: 0, x: 0, y: 0 })
  const playerRef = useRef<PlayerActor>(createPlayer(map.playerSpawn.x, map.playerSpawn.y))
  const npcRef = useRef<NpcActor[]>(spawnNpcs(map.npcSpawns))
  const doorRef = useRef(cloneDoors(map.doors))
  const [firstHub] = useState(createConsciousnessHub)
  const hubRef = useRef(firstHub)
  const timeRef = useRef(0)
  const modeRef = useRef(mode)
  const debugRef = useRef(debugCollision)
  const anomalyRef = useRef(anomalyId)
  const dialogueRef = useRef(dialogue)
  const councilRef = useRef(councilOpen)

  modeRef.current = mode
  debugRef.current = debugCollision
  anomalyRef.current = anomalyId
  dialogueRef.current = dialogue
  councilRef.current = councilOpen

  useEffect(() => {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
  }, [settings])

  useEffect(() => {
    storeZoom(zoom)
  }, [zoom])

  function applyZoom(next: number): void {
    const clamped = clampZoom(next)
    zoomRef.current = clamped
    setZoom(clamped)
  }

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null
      const typing = target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      if (typing) return
      keys.current.add(e.key.toLowerCase())
      if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(e.key.toLowerCase())) e.preventDefault()
      if (e.key === 'F3') setDebugCollision((v) => !v)
      if (modeRef.current === 'play' && (e.key === '+' || e.key === '=' || e.key === 'Add')) {
        e.preventDefault()
        applyZoom(stepZoom(zoomRef.current, 1))
      }
      if (modeRef.current === 'play' && (e.key === '-' || e.key === '_' || e.key === 'Subtract')) {
        e.preventDefault()
        applyZoom(stepZoom(zoomRef.current, -1))
      }
      if (modeRef.current === 'play' && (e.key === '0' || e.key === ')')) {
        applyZoom(ZOOM_DEFAULT)
      }
      if ((e.key === 'e' || e.key === 'E' || e.key === ' ') && modeRef.current === 'play') interact()
      if (e.key === 'Escape') {
        setDialogue(null)
        setAnomalyId(null)
        setCouncilOpen(false)
        setSettingsOpen(false)
      }
    }
    const up = (e: KeyboardEvent) => keys.current.delete(e.key.toLowerCase())
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
    }
  }, [])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    canvas.width = VIEW_W
    canvas.height = VIEW_H
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const onWheel = (e: WheelEvent) => {
      if (modeRef.current !== 'play') return
      e.preventDefault()
      const direction = e.deltaY < 0 ? 1 : -1
      applyZoom(clampZoom(zoomRef.current * (direction > 0 ? 1.08 : 1 / 1.08)))
    }
    canvas.addEventListener('wheel', onWheel, { passive: false })
    let raf = 0
    let last = performance.now()

    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      timeRef.current += dt
      if (modeRef.current === 'play' && !dialogueRef.current) {
        const input = readInput()
        playerRef.current = updatePlayer(playerRef.current, map, doorRef.current, dt, input)
        const npcUpdate = updateNpcs(npcRef.current, map, doorRef.current, dt)
        npcRef.current = npcUpdate.npcs
        doorRef.current = npcUpdate.doors
      }
      const people = [...npcRef.current.map((n) => ({ x: n.x, y: n.y, brightness: BRIGHTNESS[n.role] })), { x: playerRef.current.x, y: playerRef.current.y, brightness: BRIGHTNESS.player }]
      hubRef.current = { ...hubRef.current, statue: { ...hubRef.current.statue, room: viewOf(people, STATUE_VIEW.x, STATUE_VIEW.y, TILE_SIZE) } }
      hubRef.current = tickConsciousness(hubRef.current, dt)
      const camera = followCamera(playerRef.current.x, playerRef.current.y, map, zoomRef.current)
      renderGame(ctx, {
        map,
        doors: doorRef.current,
        player: playerRef.current,
        npcs: npcRef.current,
        hub: hubRef.current,
        time: timeRef.current,
        debugCollision: debugRef.current,
        camera,
        zoom: zoomRef.current,
      })
      if (Math.floor(timeRef.current * 8) !== Math.floor((timeRef.current - dt) * 8)) {
        setPrompt(describeInteract())
        if (anomalyRef.current) setConsoleTick((n) => n + 1)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(raf)
      canvas.removeEventListener('wheel', onWheel)
    }
  }, [map])

  function readInput(): { x: number; y: number } {
    let x = touch.current.x
    let y = touch.current.y
    if (keys.current.has('a') || keys.current.has('arrowleft')) x -= 1
    if (keys.current.has('d') || keys.current.has('arrowright')) x += 1
    if (keys.current.has('w') || keys.current.has('arrowup')) y -= 1
    if (keys.current.has('s') || keys.current.has('arrowdown')) y += 1
    return { x, y }
  }

  function nearbyAnomaly() {
    const tile = worldToTile(playerRef.current.x, playerRef.current.y)
    return anomalyNear(map, tile)
  }

  function atCouncil(): boolean {
    const tile = worldToTile(playerRef.current.x, playerRef.current.y)
    return COUNCIL_TILES.some((t) => t.x === tile.x && t.y === tile.y)
  }

  function describeInteract(): string {
    if (modeRef.current !== 'play' || dialogueRef.current || anomalyRef.current || councilRef.current) return ''
    if (atCouncil()) return 'Call the O5 council  [E]'
    const player = playerRef.current
    const anomaly = nearbyAnomaly()
    if (anomaly) return `Open ${anomaly.name} console  [E]`
    const door = nearestDoor(doorRef.current, player.x, player.y, INTERACT_RANGE)
    if (door) return `${door.open ? 'Close' : 'Open'} ${door.label}  [E]`
    const npc = npcAt(npcRef.current, player.x, player.y, INTERACT_RANGE)
    if (npc) return `Talk to ${npc.name}  [E]`
    return ''
  }

  function interact(): void {
    if (dialogueRef.current || anomalyRef.current || councilRef.current) return
    if (atCouncil()) {
      setCouncilOpen(true)
      return
    }
    const player = playerRef.current
    const anomaly = nearbyAnomaly()
    if (anomaly) {
      setAnomalyDraft('')
      setAnomalyId(anomaly.id)
      setAnomalyLog([])
      return
    }
    const door = nearestDoor(doorRef.current, player.x, player.y, INTERACT_RANGE)
    if (door) {
      doorRef.current = doorRef.current.map((d) => (d.id === door.id ? toggleDoor(d, 5) : d))
      return
    }
    const npc = npcAt(npcRef.current, player.x, player.y, INTERACT_RANGE)
    if (npc) {
      setDialogue({ npcId: npc.id, name: npc.name, turns: npc.history, pending: false })
    }
  }

  async function sendDialogue(): Promise<void> {
    if (!dialogue || !draft.trim()) return
    const npc = npcRef.current.find((n) => n.id === dialogue.npcId)
    if (!npc) return
    const playerLine = draft.trim()
    setDraft('')
    const turns: ChatTurn[] = [...npc.history, { role: 'player', text: playerLine }]
    setDialogue({ ...dialogue, turns, pending: true })
    const tile = worldToTile(npc.x, npc.y)
    const room = roomAt(map, tile.x, tile.y)
    const result = await completeNpcDialogue(
      {
        name: npc.name,
        role: npc.role,
        location: room?.name ?? 'the facility',
        playerLine,
        history: npc.history,
      },
      settings,
    )
    npc.history = [...turns, { role: 'npc', text: result.text }]
    setLlmNote(result.source === 'llm' ? `Local LLM · ${settings.model}` : 'Fallback brain · local LLM offline')
    setDialogue({ npcId: npc.id, name: npc.name, turns: npc.history, pending: false })
  }

  function sendAnomaly(): void {
    if (!anomalyId || !anomalyDraft.trim()) return
    const text = anomalyDraft.trim()
    hubRef.current = applyAnomalyMessage(hubRef.current, anomalyId, text)
    setAnomalyLog((log) => [...log, `You: ${text}`, messageEffect(anomalyId, text)])
    setAnomalyDraft('')
  }

  function walkToPointer(clientX: number, clientY: number): void {
    const canvas = canvasRef.current
    if (!canvas) return
    const rect = canvas.getBoundingClientRect()
    const camera = followCamera(playerRef.current.x, playerRef.current.y, map, zoomRef.current)
    const world = pointerToWorld(clientX, clientY, rect, camera, zoomRef.current)
    const tile = worldToTile(world.x, world.y)
    playerRef.current = setPlayerPath(playerRef.current, map, doorRef.current, tile)
  }

  function pointerDistance(): number {
    const points = [...pointersRef.current.values()]
    if (points.length < 2) return 0
    return Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y)
  }

  function onCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>): void {
    if (mode !== 'play') return
    e.currentTarget.setPointerCapture(e.pointerId)
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    if (pointersRef.current.size >= 2) {
      tapRef.current = null
      pinchRef.current = { distance: pointerDistance(), zoom: zoomRef.current }
      return
    }
    tapRef.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }
  }

  function onCanvasPointerMove(e: React.PointerEvent<HTMLCanvasElement>): void {
    if (!pointersRef.current.has(e.pointerId)) return
    pointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY })
    const tap = tapRef.current
    if (tap && tap.id === e.pointerId && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 12) {
      tap.moved = true
    }
    const pinch = pinchRef.current
    if (pinch && pointersRef.current.size >= 2 && pinch.distance > 0) {
      applyZoom(pinch.zoom * (pointerDistance() / pinch.distance))
    }
  }

  function onCanvasPointerUp(e: React.PointerEvent<HTMLCanvasElement>): void {
    pointersRef.current.delete(e.pointerId)
    if (pointersRef.current.size < 2) pinchRef.current = null
    const tap = tapRef.current
    if (!tap || tap.id !== e.pointerId) return
    tapRef.current = null
    if (mode !== 'play' || tap.moved || pointersRef.current.size > 0) return
    const now = performance.now()
    const last = lastTapRef.current
    const doubled = now - last.time < 320 && Math.hypot(e.clientX - last.x, e.clientY - last.y) < 28
    lastTapRef.current = { time: now, x: e.clientX, y: e.clientY }
    if (doubled) {
      applyZoom(ZOOM_DEFAULT)
      return
    }
    walkToPointer(e.clientX, e.clientY)
  }

  const snapshot = anomalyId ? snapshotAnomaly(hubRef.current, anomalyId) : null
  void consoleTick

  return (
    <div className="app">
      <div className="stage">
        <canvas
          ref={canvasRef}
          className="game"
          onPointerDown={onCanvasPointerDown}
          onPointerMove={onCanvasPointerMove}
          onPointerUp={onCanvasPointerUp}
          onPointerCancel={onCanvasPointerUp}
        />
      </div>

      {mode === 'play' && (
        <div className="topbar">
          <button type="button" onClick={() => setDebugCollision((v) => !v)}>Collision</button>
          <button type="button" onClick={() => setSettingsOpen(true)}>Local LLM</button>
          <button type="button" onClick={() => { setAnomalyId(null); setDialogue(null); setCouncilOpen(true) }}>O5 Council</button>
        </div>
      )}

      {mode === 'title' && (
        <div className="title-screen">
          <div>
            <h1>THE FOUNDATION</h1>
            <p>
              Site exploration for a newly assigned field agent. Walk the underground facility,
              speak with staff, and run live machine-cognition experiments in nine containment chambers.
            </p>
            <div className="row" style={{ justifyContent: 'center', marginTop: 16 }}>
              <button type="button" onClick={() => setMode('play')}>Enter Site</button>
              <button type="button" onClick={() => setSettingsOpen(true)}>Local LLM Settings</button>
            </div>
            <p className="hint">WASD / arrows to move · E or Space to interact · tap to walk on touch screens · pinch, wheel, or +/− to zoom</p>
          </div>
        </div>
      )}

      {prompt && <div className="prompt">{prompt}</div>}

      {dialogue && (
        <div className="dialogue">
          <h3>{dialogue.name}</h3>
          <div className="hint">{llmNote}</div>
          <div className="log">
            {dialogue.turns.map((turn, i) => (
              <div key={`${turn.role}-${i}`}>{turn.role === 'player' ? 'You' : dialogue.name}: {turn.text}</div>
            ))}
            {dialogue.pending && <div>…</div>}
          </div>
          <div className="row">
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void sendDialogue()}
              placeholder="Say something"
            />
            <button type="button" onClick={() => void sendDialogue()}>Send</button>
            <button type="button" onClick={() => setDialogue(null)}>Close</button>
          </div>
        </div>
      )}

      {snapshot && (
        <div className="console">
          <h3>{snapshot.title}</h3>
          <div className="hint">{snapshot.theory}</div>
          <div className="hint">{snapshot.status}</div>
          {anomalyId && <div className="hint fiction">Fiction: {CASE_FILE[anomalyId]}</div>}
          {anomalyId !== 'mirror' && <div className="mirror-readout measured">Measured: {snapshot.report}</div>}
          {snapshot.waveform.length > 0 && <Waveform values={snapshot.waveform} />}
          <div className="metrics">
            {Object.entries(snapshot.metrics).map(([key, value]) => (
              <div className="metric" key={key}>
                <span>{snapshot.labels[key] ?? key}</span>
                <div className="bar"><span style={{ width: `${Math.min(100, Math.abs(value) * 100)}%` }} /></div>
                <span>{value.toFixed(2)}</span>
              </div>
            ))}
          </div>
          {snapshot.modules && (
            <div className="metrics">
              {snapshot.modules.map((mod) => (
                <div className="metric" key={mod.name}>
                  <span>{mod.winner ? `★ ${mod.name}` : mod.name}</span>
                  <div className="bar"><span style={{ width: `${mod.activation * 100}%` }} /></div>
                  <span>{mod.activation.toFixed(2)}</span>
                </div>
              ))}
            </div>
          )}
          {anomalyId === 'rift' && (
            <div className="sliders">
              <label>
                Coupling K {hubRef.current.rift.coupling.toFixed(2)}
                <input
                  type="range"
                  min={0}
                  max={2.5}
                  step={0.01}
                  value={hubRef.current.rift.coupling}
                  onChange={(e) => {
                    hubRef.current = {
                      ...hubRef.current,
                      rift: setKuramotoControls(hubRef.current.rift, Number(e.target.value), hubRef.current.rift.carrierHz),
                    }
                  }}
                />
              </label>
              <label>
                Carrier {hubRef.current.rift.carrierHz.toFixed(1)} Hz
                <input
                  type="range"
                  min={0.5}
                  max={48}
                  step={0.1}
                  value={hubRef.current.rift.carrierHz}
                  onChange={(e) => {
                    hubRef.current = {
                      ...hubRef.current,
                      rift: setKuramotoControls(hubRef.current.rift, hubRef.current.rift.coupling, Number(e.target.value)),
                    }
                  }}
                />
              </label>
            </div>
          )}
          {anomalyId === 'abyss' && (
            <div className="row">
              <button type="button" onClick={() => { hubRef.current.stimuli.sonar = 1 }}>Sonar ping</button>
              <button type="button" onClick={() => { hubRef.current.stimuli.light = hubRef.current.stimuli.light > 0.5 ? 0.15 : 0.9 }}>Light</button>
              <button type="button" onClick={() => { hubRef.current = { ...hubRef.current, abyss: { ...hubRef.current.abyss, severed: !hubRef.current.abyss.severed } } }}>{snapshot.status.includes('CONTROL') ? 'Reconnect halves' : 'Disconnect halves'}</button>
            </div>
          )}
          {anomalyId === 'vault' && (
            <div className="row">
              <button type="button" onClick={() => { hubRef.current = { ...hubRef.current, vault: { ...hubRef.current.vault, connected: !hubRef.current.vault.connected } } }}>Cut / restore broadcast</button>
            </div>
          )}
          {anomalyId === 'statue' && snapshot.grid ? (
            <StatueControls
              state={hubRef.current.statue}
              grid={snapshot.grid}
              update={(change) => {
                hubRef.current = { ...hubRef.current, statue: { ...hubRef.current.statue, ...change, wait: 0 } }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'tree' ? (
            <TreeControls
              state={hubRef.current.tree}
              update={(tree) => {
                hubRef.current = { ...hubRef.current, tree }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'observer' ? (
            <ObserverControls
              state={hubRef.current.observer}
              settings={settings}
              openSettings={() => setSettingsOpen(true)}
              update={(observer) => {
                hubRef.current = { ...hubRef.current, observer }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'mnemosyne' ? (
            <MnemosyneControls
              state={hubRef.current.mnemosyne}
              settings={settings}
              openSettings={() => setSettingsOpen(true)}
              update={(mnemosyne) => {
                hubRef.current = { ...hubRef.current, mnemosyne }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'blank' ? (
            <BlankControls
              state={hubRef.current.blank}
              update={(blank) => {
                hubRef.current = { ...hubRef.current, blank }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'palate' ? (
            <PalateControls close={() => setAnomalyId(null)} />
          ) : anomalyId === 'ear' ? (
            <EarControls close={() => setAnomalyId(null)} />
          ) : anomalyId === 'ensemble' ? (
            <EnsembleControls
              state={hubRef.current.ensemble}
              update={(ensemble) => {
                hubRef.current = { ...hubRef.current, ensemble }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'filter' ? (
            <FilterControls
              state={hubRef.current.filter}
              update={(filter) => {
                hubRef.current = { ...hubRef.current, filter }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'chorus' ? (
            <ChorusControls
              state={hubRef.current.chorus}
              update={(chorus) => {
                hubRef.current = { ...hubRef.current, chorus }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'perceptron' ? (
            <PerceptronControls
              state={hubRef.current.perceptron}
              update={(perceptron) => {
                hubRef.current = { ...hubRef.current, perceptron }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'spotlight' ? (
            <SpotlightControls
              state={hubRef.current.spotlight}
              update={(spotlight) => {
                hubRef.current = { ...hubRef.current, spotlight }
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : anomalyId === 'mirror' ? (
            <MirrorControls
              state={hubRef.current.mirror}
              comparison={mirrorComparison}
              report={snapshot.report}
              update={(next) => {
                hubRef.current = { ...hubRef.current, mirror: next }
                setConsoleTick((n) => n + 1)
              }}
              compare={(seed) => setMirrorComparison(runMirrorExperiment(seed))}
              reset={(seed) => {
                hubRef.current = { ...hubRef.current, mirror: createMirrorState(seed) }
                setMirrorComparison(null)
                setConsoleTick((n) => n + 1)
              }}
              close={() => setAnomalyId(null)}
            />
          ) : <>
          <div className="log">
            {anomalyLog.map((line, i) => (
              <div key={`${i}-${line}`}>{line}</div>
            ))}
          </div>
          <div className="row">
            <input value={anomalyDraft} onChange={(e) => setAnomalyDraft(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && sendAnomaly()} placeholder="Transmit to chamber" />
            <button type="button" onClick={sendAnomaly}>Send</button>
            <button type="button" onClick={() => setAnomalyId(null)}>Close</button>
          </div>
          </>}
        </div>
      )}

      {councilOpen && <CouncilPanel settings={settings} openSettings={() => setSettingsOpen(true)} close={() => setCouncilOpen(false)} />}

      {settingsOpen && (
        <div className="modal">
          <div className="card">
            <h3>LOCAL LLM SETTINGS</h3>
            <p className="hint">
              Point this at Ollama, LM Studio, or any OpenAI-compatible local server.
              If the endpoint is offline, NPCs keep talking through the built-in fallback brain.
            </p>
            <label>
              <span>
                <input
                  type="checkbox"
                  checked={settings.enabled}
                  onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
                />{' '}
                Enable local LLM requests
              </span>
            </label>
            <label>
              Endpoint
              <input value={settings.endpoint} onChange={(e) => setSettings({ ...settings, endpoint: e.target.value })} />
            </label>
            <label>
              Model
              <input value={settings.model} onChange={(e) => setSettings({ ...settings, model: e.target.value })} />
            </label>
            <label>
              API key (optional)
              <input value={settings.apiKey} onChange={(e) => setSettings({ ...settings, apiKey: e.target.value })} />
            </label>
            <div className="row">
              <button type="button" onClick={() => setSettingsOpen(false)}>Save</button>
            </div>
          </div>
        </div>
      )}

      {mode === 'play' && (
        <div className="zoom-controls">
          <button type="button" aria-label="Zoom in" onClick={() => applyZoom(stepZoom(zoomRef.current, 1))}>+</button>
          <button type="button" aria-label="Zoom out" onClick={() => applyZoom(stepZoom(zoomRef.current, -1))}>−</button>
          <button type="button" aria-label="Reset zoom" onClick={() => applyZoom(ZOOM_DEFAULT)}>1×</button>
        </div>
      )}

      {mode === 'play' && (
        <div className="touch">
          <div className="dpad">
            <button type="button" className="up" onPointerDown={() => { touch.current.y = -1 }} onPointerUp={() => { touch.current.y = 0 }} onPointerLeave={() => { touch.current.y = 0 }}>▲</button>
            <button type="button" className="left" onPointerDown={() => { touch.current.x = -1 }} onPointerUp={() => { touch.current.x = 0 }} onPointerLeave={() => { touch.current.x = 0 }}>◀</button>
            <button type="button" className="right" onPointerDown={() => { touch.current.x = 1 }} onPointerUp={() => { touch.current.x = 0 }} onPointerLeave={() => { touch.current.x = 0 }}>▶</button>
            <button type="button" className="down" onPointerDown={() => { touch.current.y = 1 }} onPointerUp={() => { touch.current.y = 0 }} onPointerLeave={() => { touch.current.y = 0 }}>▼</button>
          </div>
          <div className="touch-actions">
            <button type="button" onClick={interact}>Interact / Door / Talk</button>
          </div>
        </div>
      )}
    </div>
  )
}

function MirrorControls({ state, comparison, report, update, compare, reset, close }: {
  state: MirrorState
  comparison: MirrorExperiment | null
  report: string
  update: (state: MirrorState) => void
  compare: (seed: number) => void
  reset: (seed: number) => void
  close: () => void
}) {
  const [seedInput, setSeedInput] = useState(String(state.seed))
  const seed = Number(seedInput)
  const validSeed = seedInput.trim() !== '' && Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff
  function exportComparison() {
    if (!comparison) return
    const blob = new Blob([JSON.stringify({ protocol: 'HC-06-v1', ...comparison }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `HC-06-seed-${comparison.seed}.json`
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  return (
    <div className="mirror-controls">
      <div className="hint">Actuator task: match the target. Reverse the actuator to test adaptation.</div>
      <div className="mirror-readout">Seed {state.seed} · {state.successes}/{state.count} hits · {state.mapping === 1 ? 'Normal mapping' : 'Reversed mapping'}</div>
      <div className="row">
        <button type="button" onClick={() => update(stepMirror(state))}>Step trial</button>
        <button type="button" onClick={() => update({ ...state, mapping: state.mapping === 1 ? -1 : 1 })}>Reverse mapping</button>
        <button type="button" onClick={() => update({ ...state, monitor: !state.monitor })}>{state.monitor ? 'Freeze model' : 'Enable learning'}</button>
      </div>
      <div className="mirror-readout" role="status">{report}</div>
      <label className="mirror-seed">Experiment seed
        <input type="number" min={0} max={0xffffffff} step={1} value={seedInput} onChange={(e) => setSeedInput(e.target.value)} />
      </label>
      <div className="row">
        <button type="button" disabled={!validSeed} onClick={() => reset(seed)}>Reset live trial</button>
        <button type="button" disabled={!validSeed} onClick={() => compare(seed)}>Run paired reversal</button>
      </div>
      {comparison && (
        <div className="mirror-result" role="status">
          <strong>Paired result · seed {comparison.seed}</strong>
          <div className="hint">{MIRROR_BASELINE} normal trials, then {MIRROR_REVERSAL} reversed trials per arm.</div>
          <div>Adaptive: {comparison.adaptiveHits}/{MIRROR_REVERSAL} reversal hits</div>
          <div>Frozen: {comparison.frozenHits}/{MIRROR_REVERSAL} reversal hits</div>
          <button type="button" onClick={exportComparison}>Export trial data</button>
        </div>
      )}
      <div className="hint">Learning performance is not a measure of subjective experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}

function Waveform({ values }: { values: number[] }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    canvas.width = 340
    canvas.height = 72
    ctx.fillStyle = '#0b0f14'
    ctx.fillRect(0, 0, 340, 72)
    ctx.strokeStyle = '#3ad0c8'
    ctx.beginPath()
    values.forEach((v, i) => {
      const x = (i / Math.max(1, values.length - 1)) * 340
      const y = 36 - v * 24
      if (i === 0) ctx.moveTo(x, y)
      else ctx.lineTo(x, y)
    })
    ctx.stroke()
  }, [values])
  return <canvas ref={ref} className="wave" />
}
