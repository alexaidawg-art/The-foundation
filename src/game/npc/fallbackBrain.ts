import { ROLE_LABEL } from '../constants'
import type { ChatTurn, NpcRole } from '../types'

export interface BrainContext {
  name: string
  role: NpcRole
  location: string
  playerLine: string
  history: ChatTurn[]
  nearbyAnomaly?: string
}

const ROLE_LINES: Record<NpcRole, string[]> = {
  guard: [
    'Keep your badge visible. Heavy Containment is not a tour route.',
    'If a beacon flips red, you freeze and wait for my call.',
    'I walk this hall so the things behind the glass stay behind the glass.',
  ],
  scientist: [
    'Readings are stable, which is never the same as safe.',
    'Log every anomaly utterance. The Foundation pays for patterns.',
    'Cryo telemetry drifted two points overnight. I am not calling that noise yet.',
  ],
  doctor: [
    'Infirmary is quiet. I would like it to stay that way.',
    'If you hear ringing after visiting HC-02, come straight here.',
    'Class-D physicals are due. Half of them will pretend they are fine.',
  ],
  operator: [
    'Command has eyes on every corridor camera that still answers.',
    'Lobby traffic is light. South gate stays manned.',
    'If the mainframe hiccups, I want a technician before I want a theory.',
  ],
  technician: [
    'Generators are holding load. Do not lean on the yellow housings.',
    'Server racks run hot when HC-02 starts singing.',
    'Fuel pressure is green. I still check it twice a shift.',
  ],
  classd: [
    'They say if you keep your head down you get another month.',
    'Mess hall stew again. I am not asking what is in it.',
    'Guards watch the dorm doors like we are the anomalies.',
  ],
}

function pick<T>(items: T[], seed: string): T {
  let h = 0
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0
  return items[h % items.length]
}

export function fallbackReply(ctx: BrainContext): string {
  const role = ROLE_LABEL[ctx.role] ?? ctx.role
  const line = ctx.playerLine.trim().toLowerCase()
  const prior = ctx.history.filter((t) => t.role === 'player').length

  if (!line) {
    return `I am on duty in ${ctx.location}.`
  }
  if (/(hello|hi|hey|who are you)/.test(line)) {
    return `${ctx.name}, ${role}. You caught me in ${ctx.location}.`
  }
  if (/(where|location|room)/.test(line)) {
    return `We are in ${ctx.location}. If you are lost, follow the hazard paint back to the lobby emblem.`
  }
  if (/\bscp\b/.test(line)) {
    return `We do not use those names in the halls. The chambers north of the checkpoint stay numbered, sealed, and watched.`
  }
  if (/(anomaly|chamber|containment|statue|rift|tank|tree|vault|object)/.test(line)) {
    if (ctx.role === 'classd') {
      return 'They do not tell us the numbers. We just hear the doors and try not to look up.'
    }
    return `${pick(ROLE_LINES[ctx.role], ctx.name + line)} ${ctx.nearbyAnomaly ? `Nearest concern from here is ${ctx.nearbyAnomaly}.` : 'Heavy Containment is north of the checkpoint.'}`
  }
  if (/(help|lost|what should i do|objective)/.test(line)) {
    return 'Start in the lobby, clear the checkpoint, then walk the Heavy Containment glass. Talk to staff. Every chamber console shows its live readings.'
  }
  if (/(afraid|scared|danger)/.test(line)) {
    return ctx.role === 'guard'
      ? 'Fear is useful if it keeps you behind the line. Stay where I can see you.'
      : 'Everyone here is a little afraid. Procedure is how we keep it from spreading.'
  }
  if (prior > 2) {
    return `${pick(ROLE_LINES[ctx.role], ctx.name + prior)} You have asked ${prior} things already. I still have a post to keep in ${ctx.location}.`
  }
  return `${pick(ROLE_LINES[ctx.role], ctx.name + line + ctx.location)} (${role}, ${ctx.location})`
}

export function buildSystemPrompt(ctx: Omit<BrainContext, 'playerLine'>): string {
  return [
    `You are ${ctx.name}, a ${ROLE_LABEL[ctx.role]} inside a classified underground Foundation facility.`,
    `Current location: ${ctx.location}.`,
    'Stay in character. Be concise, grounded, and specific to your job and room.',
    'The chambers run machine-cognition experiments. Never claim an anomaly is conscious, and never invent measurements.',
    'Do not invent escape plans or real-world harmful instructions.',
    ctx.nearbyAnomaly ? `A contained anomaly nearby is ${ctx.nearbyAnomaly}.` : '',
  ]
    .filter(Boolean)
    .join(' ')
}
