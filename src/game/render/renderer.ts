import { ROOM } from '../consciousness/blank'
import { FACT_IDS, readFact } from '../consciousness/mnemosyne'
import { BOXES, keyBox } from '../consciousness/observer'
import { ROOM as FLOOR } from '../consciousness/chorus'
import { weights } from '../consciousness/filter'
import { weight } from '../consciousness/gatekeeper'
import { onShow } from '../consciousness/perceptronLive'
import { TILE_SIZE, VIEW_H, VIEW_W } from '../constants'
import { collisionMask, isWalkableTile, worldToTile } from '../map/collision'
import { GRID } from '../consciousness/statue'
import { roomAt } from '../map/facilityMap'
import type { ConsciousnessHub } from '../consciousness/hub'
import type { NpcActor } from '../sim/npcSim'
import { TILE, type Direction, type Door, type FacilityMap } from '../types'
import { PAL } from './palette'

/** Colors only separate neighboring groups; they carry no other meaning. */
export const GROUP_COLORS = ['#338ced', '#e0b43a', '#3ad0c8', '#e07a2f', '#c5ced8']

export interface Camera {
  x: number
  y: number
}

export interface RenderState {
  map: FacilityMap
  doors: Door[]
  player: { x: number; y: number; dir: Direction; moving: boolean; anim: number }
  npcs: NpcActor[]
  hub: ConsciousnessHub
  time: number
  debugCollision: boolean
  camera: Camera
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string): void {
  ctx.fillStyle = color
  ctx.fillRect(Math.round(x), Math.round(y), w, h)
}

function floorColor(roomId: string | undefined, checker: boolean): string {
  if (roomId === 'medical') return checker ? '#3a4548' : '#445054'
  if (roomId === 'cafeteria') return checker ? '#3a342c' : '#443c32'
  if (roomId === 'command') return checker ? '#1c2830' : '#22323c'
  if (roomId === 'generator' || roomId === 'reactor') return checker ? '#2c2a24' : '#343028'
  if (roomId?.startsWith('chamber')) return checker ? '#262b30' : '#2d3338'
  if (roomId === 'lobby') return checker ? '#30363e' : '#383f48'
  return checker ? PAL.floor : PAL.floor2
}

function drawTile(
  ctx: CanvasRenderingContext2D,
  map: FacilityMap,
  tile: number,
  tx: number,
  ty: number,
  x: number,
  y: number,
  time: number,
  door?: Door,
): void {
  if (tile === TILE.VOID) {
    px(ctx, x, y, 16, 16, ((tx + ty) % 2 === 0) ? '#0c0e12' : '#10141a')
    if ((tx * 13 + ty * 7) % 11 === 0) px(ctx, x + 3, y + 5, 3, 2, '#171b22')
    if ((tx * 5 + ty * 9) % 13 === 0) px(ctx, x + 9, y + 10, 2, 2, '#090b0e')
    return
  }
  if (tile === TILE.WALL) {
    px(ctx, x, y, 16, 16, '#2b313a')
    px(ctx, x, y, 16, 3, '#4d5662')
    px(ctx, x, y + 13, 16, 3, '#1a1e24')
    px(ctx, x + 1, y + 4, 14, 8, '#353c46')
    px(ctx, x + 3, y + 6, 2, 2, '#1d2228')
    px(ctx, x + 11, y + 8, 2, 2, '#1d2228')
    return
  }
  if (tile === TILE.GLASS) {
    px(ctx, x, y, 16, 16, '#16343c')
    px(ctx, x + 1, y + 1, 14, 14, '#3aa8b8')
    px(ctx, x + 2, y + 2, 3, 11, '#b7eef4')
    px(ctx, x + 1, y, 14, 1, '#d7f6fb')
    return
  }
  if (tile === TILE.DOOR) {
    px(ctx, x, y, 16, 16, '#242a32')
    if (door?.open) {
      px(ctx, x, y + 1, 4, 14, '#2f8f6b')
      px(ctx, x + 12, y + 1, 4, 14, '#2f8f6b')
      px(ctx, x + 4, y + 2, 8, 12, '#1b2228')
    } else {
      px(ctx, x + 1, y + 1, 14, 14, '#6a7380')
      px(ctx, x + 7, y + 1, 2, 14, '#2b313a')
      px(ctx, x + 3, y + 7, 2, 2, door?.locked ? PAL.red : PAL.yellow)
      px(ctx, x + 11, y + 7, 2, 2, PAL.teal)
    }
    return
  }
  if (tile === TILE.HAZARD) {
    for (let i = 0; i < 16; i += 4) px(ctx, x + i, y, 4, 16, i % 8 === 0 ? '#d4b03a' : '#1a1a12')
    return
  }
  if (tile === TILE.ROAD) {
    px(ctx, x, y, 16, 16, '#23262c')
    px(ctx, x + 7, y + 2, 2, 12, '#c9a227')
    return
  }

  const room = roomAt(map, tx, ty)
  const checker = (tx + ty) % 2 === 0
  px(ctx, x, y, 16, 16, floorColor(room?.id, checker))
  px(ctx, x, y, 16, 1, '#1a1f26')
  px(ctx, x, y, 1, 16, '#1a1f26')
  if (room?.id === 'command' && (tx + ty) % 5 === 0) px(ctx, x + 6, y + 6, 2, 2, '#1f6f74')
  if (tile === TILE.FURNITURE) px(ctx, x + 1, y + 12, 14, 3, 'rgba(0,0,0,0.25)')
  if (Math.sin(time * 0.7 + tx) > 1.7) px(ctx, x + 7, y + 7, 1, 1, PAL.teal)
}

function drawProp(
  ctx: CanvasRenderingContext2D,
  kind: string,
  x: number,
  y: number,
  w: number,
  h: number,
  time: number,
  hub: ConsciousnessHub,
): void {
  const pw = w * 16
  const ph = h * 16
  if (kind === 'generator') {
    px(ctx, x, y + 2, pw, ph - 2, '#6d5a18')
    px(ctx, x + 2, y + 4, pw - 4, ph - 8, '#d4b03a')
    px(ctx, x + 4, y + 8, pw - 8, 5, '#3a3010')
    px(ctx, x + 6, y + ph - 8, 5, 4, Math.sin(time * 7) > 0 ? '#3ad0c8' : '#e23b3b')
    px(ctx, x + pw - 12, y + 6, 6, 3, '#efe08a')
    return
  }
  if (kind === 'statue') {
    const { statue } = hub
    const look = statue.turn === 'left' ? -3 : statue.turn === 'right' ? 3 : 0
    px(ctx, x + 12, y + 18, 16, 6, '#3a3a38')
    px(ctx, x + 14, y + 8, 12, 18, '#d5cec3')
    px(ctx, x + 16 + look / 3, y + 2, 8, 8, '#f2ebe1')
    if (statue.covered) px(ctx, x + 15, y + 4, 10, 4, '#1a1e24')
    else {
      px(ctx, x + 17 + look, y + 5, 2, 2, '#2a2a28')
      px(ctx, x + 21 + look, y + 5, 2, 2, '#2a2a28')
    }
    // The screen beside it shows the groups found in the last glance.
    px(ctx, x + 40, y + 2, 24, 24, '#4d5662')
    px(ctx, x + 42, y + 4, 20, 20, '#0b0f14')
    statue.groups.forEach((g, i) => {
      if (g >= 0) px(ctx, x + 42 + (i % GRID) * 2, y + 4 + Math.floor(i / GRID) * 2, 2, 2, GROUP_COLORS[g % GROUP_COLORS.length])
    })
    return
  }
  if (kind === 'rift') {
    const glow = 90 + hub.rift.order * 130
    ctx.fillStyle = `rgba(40, ${glow}, 255, 0.35)`
    ctx.beginPath()
    ctx.ellipse(x + pw / 2, y + ph / 2, 16, 18, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = `rgb(${50 + hub.rift.order * 40},${glow},${255})`
    ctx.beginPath()
    ctx.ellipse(x + pw / 2, y + ph / 2, 9 + hub.rift.order * 5, 13, hub.rift.psi, 0, Math.PI * 2)
    ctx.fill()
    px(ctx, x + pw / 2 - 2, y + ph / 2 - 2, 4, 4, '#f4fbff')
    return
  }
  if (kind === 'tank') {
    px(ctx, x, y, pw, ph, '#0a242c')
    px(ctx, x + 2, y + 2, pw - 4, ph - 4, '#0d4a58')
    px(ctx, x + 4, y + 4, pw - 8, 4, '#1d6d7c')
    const tent = Math.sin(time * 2.2) * 3
    px(ctx, x + 14, y + 16 + tent, 10, 22, '#06151a')
    px(ctx, x + 26, y + 22 - tent, 14, 7, '#082028')
    px(ctx, x + 20, y + 12, 8, 8, hub.abyss.severed ? '#1a3038' : '#2a6a78')
    px(ctx, x + 22, y + 14, 2, 2, '#9fe7ef')
    return
  }
  if (kind === 'tree') {
    const { tree } = hub
    const lean = Math.max(-6, Math.min(6, tree.lean * 4))
    if (tree.light) px(ctx, tree.light < 0 ? x - 8 : x + pw + 2, y + 6, 6, 10, '#ffe9a0')
    if (tree.fan) {
      const fx = tree.fan < 0 ? x - 8 : x + pw + 2
      px(ctx, fx, y + 22, 6, 6, '#8b95a1')
      px(ctx, fx + (Math.sin(time * 20) > 0 ? 1 : 3), y + 23, 2, 4, '#e8edf2')
    }
    px(ctx, x + pw / 2 - 4, y + 22, 8, ph - 22, '#5a3a22')
    px(ctx, x + pw / 2 - 2 + lean / 2, y + 24, 3, ph - 26, '#7a5230')
    ctx.fillStyle = tree.canLearn ? '#2f7a3c' : '#6f7a3c'
    ctx.beginPath()
    ctx.arc(x + pw / 2 + lean, y + 16, 15, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#1f5a2c'
    ctx.beginPath()
    ctx.arc(x + pw / 2 - 8 + lean, y + 20, 8, 0, Math.PI * 2)
    ctx.arc(x + pw / 2 + 8 + lean, y + 18, 8, 0, Math.PI * 2)
    ctx.fill()
    return
  }
  if (kind === 'vault') {
    px(ctx, x + 2, y + 2, pw - 4, ph - 4, '#3d444e')
    px(ctx, x + 6, y + 6, pw - 12, ph - 12, '#555e6a')
    ctx.strokeStyle = '#c5ced8'
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x + pw / 2, y + ph / 2, 14, 0, Math.PI * 2)
    ctx.stroke()
    for (let i = 0; i < 6; i++) {
      const a = time * 0.4 + (i * Math.PI) / 3
      px(ctx, x + pw / 2 + Math.cos(a) * 10 - 1, y + ph / 2 + Math.sin(a) * 10 - 1, 3, 3, '#d9e0e8')
    }
    px(ctx, x + pw / 2 - 3, y + ph / 2 - 3, 6, 6, hub.vault.spotlight ? PAL.teal : PAL.yellow)
    return
  }
  if (kind === 'mirror') {
    // Two panels show the commanded and actual movement of the test actuator.
    const trial = hub.mirror.history.at(-1)
    px(ctx, x + 2, y + 2, pw - 4, ph - 4, '#35424e')
    for (let panel = 0; panel < 2; panel++) {
      const sx = x + 6 + panel * 36
      const heading = trial ? (panel === 0 ? trial.action : trial.outcome) : 1
      px(ctx, sx, y + 7, 32, ph - 18, '#0b2029')
      px(ctx, sx + 4, y + 12, 24, 2, '#466477')
      px(ctx, sx + 4, y + 34, 24, 2, '#466477')
      px(ctx, sx + 12 + heading * 8, y + 22, 8, 8, panel === 0 ? '#64b8df' : trial && !trial.success ? '#f1a75d' : PAL.teal)
    }
    px(ctx, x + 8, y + ph - 8, pw - 16, 3, hub.mirror.monitor ? PAL.teal : PAL.yellow)
    return
  }
  if (kind === 'observer') {
    // Four boxes show where the key really is. The wire above them is lit while text is fed back.
    const { observer } = hub
    const box = keyBox(observer)
    px(ctx, x + 2, y + 2, pw - 4, ph - 4, '#2b3440')
    px(ctx, x + 8, y + 8, pw - 16, 18, '#0b2029')
    px(ctx, x + 12, y + 16, pw - 24, 2, observer.arm === 'silent' || !observer.inner ? '#33404d' : observer.arm === 'own' ? PAL.teal : PAL.yellow)
    BOXES.forEach((name, i) => {
      px(ctx, x + 8 + i * 17, y + 36, 13, 13, { red: '#c8504a', blue: '#4a86d0', green: '#4fa463', yellow: '#d8b94a' }[name])
      if (name === box) px(ctx, x + 12 + i * 17, y + 40, 5, 5, '#ffffff')
    })
    return
  }
  if (kind === 'palate') {
    // Two identical-looking synthetic chemical sampling pads, no live process.
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    for (const dx of [12, pw - 42]) {
      px(ctx, x + dx, y + 12, 30, 30, '#596675')
      px(ctx, x + dx + 5, y + 17, 20, 20, '#263a40')
      px(ctx, x + dx + 9, y + 21, 12, 12, '#a2b4b6')
    }
    px(ctx, x + 18, y + ph - 12, pw - 36, 3, PAL.teal)
    return
  }
  if (kind === 'ear') {
    // Static twelve-port terminal. Trials run only at the console.
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    px(ctx, x + 8, y + 8, pw - 16, ph - 16, '#0b0f14')
    for (let i = 0; i < 12; i++) {
      const tx = x + 14 + (i % 6) * 14
      const ty = y + 16 + Math.floor(i / 6) * 23
      px(ctx, tx, ty, 8, 8, '#536372')
      px(ctx, tx + 2, ty + 2, 4, 4, '#151b25')
    }
    px(ctx, x + 14, y + ph - 15, pw - 28, 3, PAL.teal)
    return
  }
  if (kind === 'ensemble') {
    // Left, the small room from above, with made-up places as in HC-20 and the hunch as a white frame. Right, one lamp for each part.
    const { gate, build, goal, speaking } = hub.ensemble.self
    const cell = 10
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    px(ctx, x + 4, y + 4, FLOOR * cell, FLOOR * cell, '#0b0f14')
    const dot = (at: { x: number; y: number }, size: number, color: string) => px(ctx, x + 4 + at.x * cell + (cell - size) / 2, y + 4 + at.y * cell + (cell - size) / 2, size, size, color)
    gate.voices.forEach((v, n) => { if (!v.real) v.claims.forEach((c, i) => { if (c) dot(c, 8, `rgba(190, 120, 200, ${(0.1 + 0.6 * weight(gate, n, i)).toFixed(2)})`) }) })
    dot(gate.world.sites[0], 6, '#d98a4e')
    dot(gate.world.sites[1], 6, PAL.teal)
    if (speaking && goal) {
      dot(goal, 8, '#ffffff')
      dot(goal, 6, '#0b0f14')
    }
    dot(gate.world.me, 6, PAL.yellow)
    ;[...build].forEach((on, i) => px(ctx, x + pw - 24, y + 14 + i * 18, 12, 10, on === '1' ? PAL.yellow : '#11161b'))
    return
  }
  if (kind === 'filter') {
    // The small room from above. Faint marks are places that were made up: the more a report is trusted, the brighter.
    const { mind } = hub.filter
    const { world } = mind
    const cell = 10
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    px(ctx, x + 20, y + 4, FLOOR * cell, FLOOR * cell, '#0b0f14')
    const dot = (at: { x: number; y: number }, size: number, color: string) => px(ctx, x + 20 + at.x * cell + (cell - size) / 2, y + 4 + at.y * cell + (cell - size) / 2, size, size, color)
    const w = weights(mind)
    mind.reporters.forEach((r, i) => { if (!r.real) for (const c of r.claims) if (c) dot(c, 8, `rgba(190, 120, 200, ${(0.1 + 0.6 * w[i]).toFixed(2)})`) })
    dot(world.sites[0], 6, '#d98a4e')
    dot(world.sites[1], 6, PAL.teal)
    dot(world.me, 6, PAL.yellow)
    return
  }
  if (kind === 'chorus') {
    // Left, the small room from above. Right, one lamp for each process.
    const { world, creature } = hub.chorus.life
    const cell = 10
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    px(ctx, x + 4, y + 4, FLOOR * cell, FLOOR * cell, '#0b0f14')
    const dot = (at: { x: number; y: number }, size: number, color: string) => px(ctx, x + 4 + at.x * cell + (cell - size) / 2, y + 4 + at.y * cell + (cell - size) / 2, size, size, color)
    dot(world.gust, 8, '#5d6b78')
    dot(world.sites[0], 6, '#d98a4e')
    dot(world.sites[1], 6, PAL.teal)
    dot(world.me, 6, PAL.yellow)
    creature.on.forEach((on, i) => px(ctx, x + pw - 24, y + 8 + i * 13, 12, 8, on ? PAL.yellow : '#11161b'))
    return
  }
  if (kind === 'perceptron') {
    // Left, what the eye sees now. Right, a lamp for each answer: lit is the reply given, green if it is right.
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#3a3f45')
    px(ctx, x + 6, y + 6, 6 * 8 + 2, 6 * 8 + 2, '#0b0f14')
    const seen = onShow(hub.perceptron)
    for (let i = 0; i < seen.length; i++) if (seen[i]) px(ctx, x + 7 + (i % 6) * 8, y + 7 + Math.floor(i / 6) * 8, 7, 7, PAL.yellow)
    const { reply, now } = hub.perceptron
    const lamp = reply * now.answer > 0 ? PAL.teal : '#d98a4e'
    px(ctx, x + pw - 30, y + 14, 14, 14, reply > 0 ? lamp : '#1b2127')
    px(ctx, x + pw - 30, y + 36, 14, 14, reply > 0 ? '#1b2127' : lamp)
    return
  }
  if (kind === 'spotlight') {
    // A dark stage: the marker is the target, the pale beam is where attention really is.
    const now = hub.spotlight.trace[hub.spotlight.moment]
    const across = (v: number) => Math.round(((Math.max(-1.2, Math.min(1.2, v)) + 1.2) / 2.4) * (pw - 20))
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2b3540')
    px(ctx, x + 4, y + 4, pw - 8, ph - 8, '#0b0f14')
    if (now.flash !== null) px(ctx, x + 8 + across(now.flash), y + 8, 4, 4, '#d98a4e')
    px(ctx, x + 4 + across(now.spotlight), y + 14, 12, ph - 22, '#8f9a80')
    px(ctx, x + 8 + across(now.target), y + ph - 20, 4, 8, PAL.yellow)
    return
  }
  if (kind === 'blank') {
    // The network's own small room, seen from above: its body and the food.
    const { at, food } = hub.blank.net.world
    const size = Math.floor((pw - 8) / ROOM)
    const cell = ([cx, cy]: [number, number], color: string) => px(ctx, x + 4 + cx * size + 1, y + 4 + cy * size + 1, size - 2, size - 2, color)
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#5a6673')
    px(ctx, x + 4, y + 4, size * ROOM, size * ROOM, '#10161c')
    cell(food, PAL.yellow)
    cell(at, '#eef2f5')
    return
  }
  if (kind === 'mnemosyne') {
    // Four drawers, one per fact: lit while the fading text still states it. The card beside them is the note.
    const { episode, result } = hub.mnemosyne
    const text = episode?.versions.at(-1) ?? ''
    px(ctx, x + 2, y + 2, pw - 4, ph - 4, '#3a3128')
    FACT_IDS.forEach((fact, i) => {
      const value = readFact(text, fact)
      px(ctx, x + 8, y + 7 + i * 13, 34, 10, value === null ? '#241e18' : value === episode?.facts[fact] ? PAL.teal : PAL.yellow)
      px(ctx, x + 22, y + 11 + i * 13, 6, 2, '#0b0f14')
    })
    px(ctx, x + 50, y + 16, 22, 28, episode ? '#e9e2cf' : '#4a4137')
    if (result?.notes) px(ctx, x + 54, y + 34, 14, 4, result.notes.altered.check.verdict === 'conflict' ? PAL.teal : PAL.yellow)
    return
  }
  if (kind === 'server') {
    px(ctx, x + 1, y, pw - 2, ph, '#101820')
    for (let i = 3; i < ph - 3; i += 5) {
      px(ctx, x + 3, y + i, pw - 6, 3, '#1a2830')
      px(ctx, x + 5, y + i + 1, 3, 1, Math.sin(time * 9 + i) > 0 ? '#3ad0c8' : '#1d4a4a')
      px(ctx, x + 10, y + i + 1, 3, 1, Math.sin(time * 7 + i) > 0 ? '#4aa3ff' : '#1d3a4a')
    }
    return
  }
  if (kind === 'cryo') {
    px(ctx, x + 3, y + 1, pw - 6, ph - 2, '#163038')
    px(ctx, x + 5, y + 3, pw - 10, ph - 6, Math.sin(time * 3 + x) > 0 ? '#4ad0e0' : '#2a8898')
    px(ctx, x + 9, y + 10, 8, 16, '#d7eef2')
    px(ctx, x + 11, y + 12, 4, 4, '#f2c7a4')
    return
  }
  if (kind === 'bed') {
    px(ctx, x + 2, y + 6, pw - 4, ph - 8, '#d5dde6')
    px(ctx, x + 3, y + 3, 10, 7, '#f4f7fa')
    px(ctx, x + 2, y + ph - 4, pw - 4, 2, '#8b95a1')
    return
  }
  if (kind === 'table') {
    px(ctx, x + 2, y + 4, pw - 4, ph - 8, '#6a5340')
    px(ctx, x + 4, y + 6, pw - 8, 3, '#8a6d52')
    return
  }
  if (kind === 'desk' || kind === 'console' || kind === 'counter') {
    px(ctx, x + 1, y + 3, pw - 2, ph - 5, kind === 'console' ? '#1c2830' : '#4a4034')
    if (kind === 'console') {
      px(ctx, x + 3, y + 5, pw - 6, 4, '#12343a')
      px(ctx, x + 4, y + 6, pw - 8, 2, Math.sin(time * 5) > 0 ? '#3ad0c8' : '#1f6f74')
    }
    return
  }
  if (kind === 'worldmap') {
    px(ctx, x, y, pw, ph, '#0c1820')
    px(ctx, x + 3, y + 3, pw - 6, ph - 6, '#145864')
    px(ctx, x + 10, y + 8, 14, 8, '#3ad0c8')
    px(ctx, x + 28, y + 12, 10, 6, '#2a8898')
    px(ctx, x + 18, y + 20, 16, 5, '#1d6d7c')
    return
  }
  if (kind === 'crate') {
    px(ctx, x + 1, y + 2, pw - 2, ph - 3, '#6a5138')
    px(ctx, x + 3, y + 4, pw - 6, 2, '#8a6a48')
    px(ctx, x + pw / 2 - 1, y + 2, 2, ph - 3, '#3a2c1e')
    return
  }
  if (kind === 'weaponrack') {
    px(ctx, x + 2, y + 1, pw - 4, ph - 2, '#2a3138')
    for (let i = 4; i < ph - 4; i += 6) px(ctx, x + 5, y + i, pw - 10, 2, '#8b95a1')
    return
  }
  if (kind === 'medcab') {
    px(ctx, x + 2, y + 1, pw - 4, ph - 2, '#e6edf2')
    px(ctx, x + pw / 2 - 1, y + 5, 3, 9, '#e23b3b')
    px(ctx, x + 4, y + 8, pw - 8, 3, '#e23b3b')
    return
  }
  if (kind === 'bunk') {
    px(ctx, x + 2, y + 2, pw - 4, 10, '#c5ced6')
    px(ctx, x + 2, y + 16, pw - 4, 10, '#b7c0c8')
    px(ctx, x + 3, y + 3, 8, 4, '#eef3f7')
    return
  }
  if (kind === 'fueltank') {
    px(ctx, x + 3, y + 1, pw - 6, ph - 2, '#7b8591')
    px(ctx, x + 5, y + 3, pw - 10, ph - 6, '#9aa4b0')
    px(ctx, x + 6, y + 6, pw - 12, 3, '#d4b03a')
    return
  }
  if (kind === 'robot') {
    px(ctx, x + 10, y + 8, 20, 24, '#8a93a0')
    px(ctx, x + 14, y + 4, 12, 8, '#6d7682')
    px(ctx, x + 16, y + 12, 4, 4, Math.sin(time * 4) > 0 ? '#3ad0c8' : '#1f6f74')
    px(ctx, x + 24, y + 12, 4, 4, Math.sin(time * 4) > 0 ? '#3ad0c8' : '#1f6f74')
    px(ctx, x + 6, y + 16, 5, 12, '#6d7682')
    px(ctx, x + 29, y + 16, 5, 12, '#6d7682')
    return
  }
  if (kind === 'detector') {
    px(ctx, x + 3, y + 1, 4, ph - 2, '#8b95a1')
    px(ctx, x + pw - 7, y + 1, 4, ph - 2, '#8b95a1')
    px(ctx, x + 7, y + 4, pw - 14, 2, Math.sin(time * 8) > 0 ? '#3ad0c8' : '#1f6f74')
    return
  }
  if (kind === 'booth') {
    px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#2a333c')
    px(ctx, x + 4, y + 4, pw - 8, 8, '#3ad0c8')
    return
  }
  if (kind === 'bench') {
    px(ctx, x + 2, y + 4, pw - 4, 6, '#5a4634')
    px(ctx, x + 3, y + ph - 6, 3, 4, '#3a2c1e')
    px(ctx, x + pw - 6, y + ph - 6, 3, 4, '#3a2c1e')
    return
  }
  if (kind === 'plant') {
    px(ctx, x + 5, y + 10, 6, 5, '#5a4634')
    px(ctx, x + 4, y + 3, 8, 8, '#2f7a3c')
    return
  }
  px(ctx, x + 1, y + 1, pw - 2, ph - 2, '#444')
}

function drawPerson(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dir: Direction,
  moving: boolean,
  anim: number,
  colors: { body: string; head: string; accent: string },
): void {
  const bob = moving ? Math.round(Math.sin(anim * 12) * 1) : 0
  const step = moving ? (Math.sin(anim * 12) > 0 ? 1 : -1) : 0
  const sx = Math.round(x - 6)
  const sy = Math.round(y - 13 + bob)
  px(ctx, sx + 2, sy + 13, 3, 3, '#14171c')
  px(ctx, sx + 7, sy + 13, 3, 3, '#14171c')
  px(ctx, sx + 2 + step, sy + 12, 3, 2, '#1c2128')
  px(ctx, sx + 1, sy + 6, 10, 7, colors.body)
  px(ctx, sx + 2, sy + 1, 8, 6, colors.head)
  px(ctx, sx + 1, sy + 7, 10, 2, colors.accent)
  px(ctx, sx + 3, sy, 6, 2, colors.body)
  if (dir === 'left') px(ctx, sx + 3, sy + 3, 2, 2, '#1a120c')
  else if (dir === 'right') px(ctx, sx + 7, sy + 3, 2, 2, '#1a120c')
  else {
    px(ctx, sx + 4, sy + 3, 1, 2, '#1a120c')
    px(ctx, sx + 7, sy + 3, 1, 2, '#1a120c')
  }
}

export const ROLE_COLORS: Record<string, { body: string; head: string; accent: string }> = {
  guard: { body: '#2a313c', head: PAL.skin, accent: '#8b1e1e' },
  scientist: { body: '#e4e9ef', head: PAL.skin, accent: '#3ad0c8' },
  doctor: { body: '#f4f7fa', head: PAL.skin, accent: '#e23b3b' },
  operator: { body: '#2f4a62', head: PAL.skin, accent: '#4aa3ff' },
  technician: { body: '#6a5a32', head: PAL.skin, accent: '#e0b43a' },
  classd: { body: '#e07a2f', head: PAL.skin, accent: '#8a3d12' },
  player: { body: '#3d5a45', head: PAL.skin, accent: '#3ad0c8' },
}

export function followCamera(playerX: number, playerY: number, map: FacilityMap): Camera {
  const maxX = map.width * TILE_SIZE - VIEW_W
  const maxY = map.height * TILE_SIZE - VIEW_H
  return {
    x: Math.max(0, Math.min(maxX, playerX - VIEW_W / 2)),
    y: Math.max(0, Math.min(maxY, playerY - VIEW_H / 2)),
  }
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { map, doors, camera, time } = state
  ctx.imageSmoothingEnabled = false
  px(ctx, 0, 0, VIEW_W, VIEW_H, PAL.void)

  const startX = Math.max(0, Math.floor(camera.x / TILE_SIZE) - 1)
  const startY = Math.max(0, Math.floor(camera.y / TILE_SIZE) - 1)
  const endX = Math.min(map.width - 1, Math.ceil((camera.x + VIEW_W) / TILE_SIZE) + 1)
  const endY = Math.min(map.height - 1, Math.ceil((camera.y + VIEW_H) / TILE_SIZE) + 1)

  for (let ty = startY; ty <= endY; ty++) {
    for (let tx = startX; tx <= endX; tx++) {
      const tile = map.tiles[ty][tx]
      const door = doors.find((d) => d.tiles.some((t) => t.x === tx && t.y === ty))
      drawTile(ctx, map, tile, tx, ty, tx * TILE_SIZE - camera.x, ty * TILE_SIZE - camera.y, time, door)
    }
  }

  for (const prop of map.props) {
    drawProp(ctx, prop.kind, prop.x * TILE_SIZE - camera.x, prop.y * TILE_SIZE - camera.y, prop.w, prop.h, time, state.hub)
  }

  const emblemX = 41 * TILE_SIZE - camera.x
  const emblemY = 40 * TILE_SIZE - camera.y
  ctx.strokeStyle = '#c5ced8'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.arc(emblemX, emblemY, 16, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.moveTo(emblemX, emblemY - 11)
  ctx.lineTo(emblemX + 10, emblemY + 7)
  ctx.lineTo(emblemX - 10, emblemY + 7)
  ctx.closePath()
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(emblemX, emblemY + 1, 4, 0, Math.PI * 2)
  ctx.stroke()

  for (const beacon of map.beacons) {
    const on = Math.sin(time * 6 + beacon.x) > 0
    px(ctx, beacon.x * TILE_SIZE - camera.x + 5, beacon.y * TILE_SIZE - camera.y + 1, 6, 5, on ? '#ff4a4a' : '#6a1c1c')
    if (on) px(ctx, beacon.x * TILE_SIZE - camera.x + 6, beacon.y * TILE_SIZE - camera.y + 2, 4, 3, '#ffd0d0')
  }

  const actors = [
    ...state.npcs.map((npc) => ({ ...npc, colors: ROLE_COLORS[npc.role] })),
    { ...state.player, colors: ROLE_COLORS.player },
  ].sort((a, b) => a.y - b.y)

  for (const actor of actors) {
    drawPerson(ctx, actor.x - camera.x, actor.y - camera.y, actor.dir, actor.moving, actor.anim, actor.colors)
  }

  if (state.debugCollision) {
    const mask = collisionMask(map, doors)
    ctx.globalAlpha = 0.35
    for (let ty = startY; ty <= endY; ty++) {
      for (let tx = startX; tx <= endX; tx++) {
        px(ctx, tx * TILE_SIZE - camera.x, ty * TILE_SIZE - camera.y, 16, 16, mask[ty][tx] ? '#ff3355' : '#33ff88')
      }
    }
    ctx.globalAlpha = 1
  }

  const tile = worldToTile(state.player.x, state.player.y)
  const room = roomAt(map, tile.x, tile.y)
  ctx.fillStyle = 'rgba(6,8,12,0.78)'
  ctx.fillRect(6, 28, 250, 16)
  ctx.fillStyle = PAL.white
  ctx.font = '10px monospace'
  ctx.fillText(room?.name ?? 'Site Perimeter', 10, 39)

  const mw = 78
  const mh = 54
  const mx = VIEW_W - mw - 6
  const my = 6
  ctx.fillStyle = 'rgba(6,8,12,0.8)'
  ctx.fillRect(mx - 2, my - 2, mw + 4, mh + 4)
  for (let y = 0; y < map.height; y++) {
    for (let x = 0; x < map.width; x++) {
      ctx.fillStyle = isWalkableTile(map, doors, x, y) ? '#4a5562' : '#15181e'
      ctx.fillRect(mx + x, my + y, 1, 1)
    }
  }
  ctx.fillStyle = PAL.teal
  ctx.fillRect(mx + tile.x, my + tile.y, 2, 2)
}
