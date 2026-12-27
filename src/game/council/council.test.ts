import { describe, expect, it, vi } from 'vitest'
import { COUNCIL_TILES } from '../constants'
import { isWalkableTile } from '../map/collision'
import { cloneDoors } from '../map/doors'
import { createFacilityMap, roomAt } from '../map/facilityMap'
import { normalizeSettings } from '../npc/localLlm'
import { findPath } from '../pathfinding/astar'
import {
  appendRecord, deliberate, execute, MEMBERS, pooled, predictionPrompt, proposalPrompt, restoreRecords, score, seedFor,
  type CouncilRecord, type Motion,
} from './council'
import { EXPERIMENT_IDS, EXPERIMENTS, runCommand, validateCommand, type Command } from './experiments'

const settings = normalizeSettings({ model: 'test-model', apiKey: 'secret-key' })
const command: Command = { experiment: 'mirror', settings: { noise: 0.1, learning: 0.5 } }

/** A stand-in endpoint. The handler sees the system brief and the latest prompt. */
function model(handler: (brief: string, prompt: string, call: number) => string) {
  let call = 0
  return vi.fn(async (_url: unknown, init?: RequestInit) => {
    const { messages } = JSON.parse(String(init?.body)) as { messages: { content: string }[] }
    const content = handler(messages[0].content, messages.at(-1)!.content, call++)
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }), { status: 200 })
  }) as unknown as typeof fetch
}

const propose = (noise: number) => JSON.stringify({ experiment: 'mirror', settings: { noise, learning: 0.5 }, hypothesis: `Noise ${noise} matters.` })

function motionWith(council: number, neutral: number, name = 'test-model'): Motion {
  return {
    command, proposals: [{ command, hypothesis: '', by: ['O5-1'] }], votes: {}, selection: 'only proposal', model: name,
    predictions: Object.fromEntries(MEMBERS.map((m) => [m.id, council])), neutral: MEMBERS.map(() => neutral),
  }
}

describe('experiments', () => {
  it('refuses anything outside the typed bounds', () => {
    expect(validateCommand({ experiment: 'shell', settings: {} })).toContain('must be one of')
    expect(validateCommand({ experiment: 'toString', settings: {} })).toContain('must be one of')
    expect(validateCommand(null)).toContain('must be one of')
    expect(validateCommand({ experiment: 'rift', settings: { coupling: 99, carrier: 8 } })).toContain('from 0 to 2.5')
    expect(validateCommand({ experiment: 'rift', settings: { coupling: 1 } })).toContain('carrier must be a number')
    expect(validateCommand({ experiment: 'rift', settings: { coupling: 'NaN', carrier: 8 } })).toContain('must be a number')
    expect(validateCommand({ experiment: 'mirror', settings: { noise: '0.12', learning: 0.5, extra: 1 } })).toEqual(command)
  })

  it('replays exactly, stays within 0 to 1, and depends on its settings', () => {
    for (const id of EXPERIMENT_IDS) {
      const at = (pick: 'min' | 'max') => ({ experiment: id, settings: Object.fromEntries(EXPERIMENTS[id].settings.map((s) => [s.key, s[pick]])) })
      const low = runCommand(at('min'), 11)
      const high = runCommand(at('max'), 11)
      expect(runCommand(at('min'), 11)).toBe(low)
      for (const v of [low, high]) {
        expect(v).toBeGreaterThanOrEqual(0)
        expect(v).toBeLessThanOrEqual(1)
      }
      expect(Math.abs(high - low), id).toBeGreaterThan(0.05)
    }
    expect(runCommand(command, 1)).not.toBe(runCommand(command, 2))
  })
})

describe('deliberation', () => {
  it('seals votes and predictions before anything runs, and keeps the control free of roles', async () => {
    const prompts: { brief: string; prompt: string }[] = []
    const fetchImpl = model((brief, prompt) => {
      prompts.push({ brief, prompt })
      if (prompt.includes('Propose one')) return propose(brief.includes('O5-5') ? 0.4 : 0.1)
      if (prompt.includes('"vote"')) return '{"vote": 2}'
      return `<think>hmm {</think> {"prediction": ${brief.includes('council') ? 0.6 : 0.3}}`
    })
    const motion = await deliberate([], 7, { settings, fetchImpl })
    expect(motion.command.settings.noise).toBe(0.4)
    expect(motion.proposals.map((p) => p.by.length)).toEqual([4, 1])
    expect(Object.values(motion.predictions)).toEqual([0.6, 0.6, 0.6, 0.6, 0.6])
    expect(motion.neutral).toEqual([0.3, 0.3, 0.3, 0.3, 0.3])
    expect(motion).not.toHaveProperty('outcome')

    const asked = prompts.filter((p) => p.prompt.includes('"prediction"'))
    expect(asked).toHaveLength(10)
    expect(new Set(asked.map((p) => p.prompt)).size).toBe(1)
    expect(asked.slice(5).every((p) => !p.brief.includes('O5'))).toBe(true)

    const record = execute(motion, 0.5, [])
    expect(record.outcome).toBe(runCommand(motion.command, seedFor(1)))
    motion.predictions['O5-1'] = record.outcome
    expect(record.motion!.predictions['O5-1']).toBe(0.6)
    expect(JSON.stringify(record)).not.toContain('secret-key')
  })

  it('retries once, then records an abstention instead of inventing an answer', async () => {
    const fetchImpl = model((brief, prompt) => {
      if (brief.includes('O5-2')) return 'As a statistician I would rather not say.'
      if (prompt.includes('Propose one')) return propose(0.1)
      return '{"prediction": 0.5}'
    })
    const motion = await deliberate([], 1, { settings, fetchImpl })
    expect(motion.predictions['O5-2']).toBeNull()
    expect(motion.proposals[0].by).not.toContain('O5-2')
    const rejected = model((_, __, call) => (call === 0 ? '{"experiment":"mirror","settings":{"noise":5,"learning":0.5}}' : propose(0.2)))
    await expect(deliberate([], 1, { settings, fetchImpl: rejected })).resolves.toMatchObject({ command: { settings: { noise: 0.2 } } })
  })

  it('records no votes when there is only one proposal, because nobody was asked', async () => {
    const prompts: string[] = []
    const fetchImpl = model((brief, prompt) => {
      prompts.push(prompt)
      if (prompt.includes('"prediction"')) return '{"prediction": 0.5}'
      return brief.includes('O5-1') ? propose(0.1) : 'no idea'
    })
    const motion = await deliberate([], 1, { settings, fetchImpl })
    expect(prompts.some((p) => p.includes('"vote"'))).toBe(false)
    expect(motion).toMatchObject({ selection: 'only proposal', votes: {} })
    expect(execute(motion, null, []).motion).toMatchObject({ selection: 'only proposal', votes: {} })
  })

  it('tells a vote, a tie and no valid votes apart', async () => {
    const hold = (cast: (brief: string) => string) => deliberate([], 3, { settings, fetchImpl: model((brief, prompt) => {
      if (prompt.includes('Propose one')) return propose(brief.includes('O5-1') ? 0.4 : 0.1)
      return prompt.includes('"prediction"') ? '{"prediction": 0.5}' : cast(brief)
    }) })
    expect((await hold(() => '{"vote": 1}')).selection).toBe('vote')
    const none = await hold(() => 'pass')
    expect(none.selection).toBe('no valid votes')
    expect(Object.values(none.votes)).toEqual([null, null, null, null, null])
    const tie = await hold((b) => (/O5-[12]/.test(b) ? '{"vote": 1}' : /O5-[34]/.test(b) ? '{"vote": 2}' : 'pass'))
    expect(tie.selection).toBe('tied vote')
  })

  it('never meets without a language model', async () => {
    const offline = vi.fn(async () => { throw new Error('ECONNREFUSED') }) as unknown as typeof fetch
    await expect(deliberate([], 1, { settings, fetchImpl: offline })).rejects.toThrow('ECONNREFUSED')
    await expect(deliberate([], 1, { settings, fetchImpl: model(() => 'no') })).rejects.toThrow('nothing was run')
  })

  it('refuses a run that is already recorded', async () => {
    const records = [execute(command, null, [])]
    await expect(deliberate(records, 1, { settings, fetchImpl: model(() => propose(0.1)) })).rejects.toThrow('nothing was run')
  })

  it('stops when the player stops it', async () => {
    const controller = new AbortController()
    controller.abort()
    const fetchImpl = vi.fn(async (_u: unknown, init?: RequestInit) => {
      if (init?.signal?.aborted) throw new Error('aborted')
      return new Response('{}')
    }) as unknown as typeof fetch
    await expect(deliberate([], 1, { settings, fetchImpl, signal: controller.signal })).rejects.toThrow('aborted')
  })

  it('shows the same recorded results to everyone and never a forecast', () => {
    const records = [execute(motionWith(0.77, 0.33), 0.11, [])]
    for (const text of [proposalPrompt(records), predictionPrompt(command, records)]) {
      expect(text).toContain(records[0].outcome.toFixed(2))
      expect(text).not.toMatch(/0\.77|0\.33|0\.11/)
    }
  })
})

describe('scoring', () => {
  const rounds = (n: number, council: (y: number, i: number) => number, neutral: (y: number, i: number) => number) => {
    let records: CouncilRecord[] = []
    for (let i = 0; i < n; i++) {
      const y = runCommand(command, seedFor(i + 1))
      records = appendRecord(records, execute(motionWith(council(y, i), neutral(y, i)), null, records))
    }
    return records
  }

  it('gives no verdict until there are enough rounds', () => {
    expect(score(rounds(9, (y) => y, () => 0)).verdict).toContain('Too early')
    expect(score([]).rounds).toBe(0)
  })

  it('tells better, worse and no difference apart', () => {
    const near = (y: number, i: number) => y + (i % 2 ? 0.02 : 0.04)
    const far = (y: number, i: number) => y + (i % 2 ? 0.2 : 0.1)
    expect(score(rounds(12, near, far)).verdict).toContain('better')
    expect(score(rounds(12, far, near)).verdict).toContain('worse')
    expect(score(rounds(12, near, near)).verdict).toContain('No clear difference')
  })

  it('needs a quorum and keeps models apart', () => {
    expect(pooled([0.1, 0.9, null, null, null])).toBeNull()
    expect(pooled([0.1, 0.9, 0.4, null, null])).toBe(0.4)
    const records = rounds(3, (y) => y, (y) => y)
    expect(score(records, 'other').rounds).toBe(0)
    expect(score([...records, execute(command, 0.5, records)]).rounds).toBe(3)
  })

  it('saves and restores records, dropping broken ones', () => {
    const records = rounds(2, (y) => y, () => 0.5)
    expect(restoreRecords(JSON.stringify(records))).toEqual(records)
    const broken = [{ ...records[0], outcome: 7 }, { ...records[0], seed: 1 }, { ...records[0], command: { experiment: 'x' } }, null, records[1]]
    expect(restoreRecords(JSON.stringify(broken))).toEqual([records[1]])
    expect(restoreRecords('{oops')).toEqual([])
    const motion = records[0].motion!
    for (const change of [{ votes: { 'O5-1': 0 } }, { votes: { 'O5-1': 4 } }, { selection: 'vote' }, { proposals: [null] }, { proposals: [] }, { predictions: { Stranger: 0.5 } }]) {
      expect(restoreRecords(JSON.stringify([{ ...records[0], motion: { ...motion, ...change } }])), JSON.stringify(change)).toEqual([])
    }
  })

  it('removes votes that the first version recorded without asking anyone', () => {
    const record = rounds(1, (y) => y, () => 0.5)[0]
    const { selection: _, ...motion } = record.motion!
    const old = { ...record, protocol: 'O5-v1', motion: { ...motion, drawn: false, votes: Object.fromEntries(MEMBERS.map((m) => [m.id, 0])) } }
    expect(restoreRecords(JSON.stringify([old]))).toEqual([{ ...record, protocol: 'O5-v1' }])
  })
})

it('can be reached on foot in the command room', () => {
  const map = createFacilityMap()
  const doors = cloneDoors(map.doors).map((d) => ({ ...d, open: true }))
  for (const tile of COUNCIL_TILES) {
    expect(roomAt(map, tile.x, tile.y)?.id).toBe('command')
    expect(isWalkableTile(map, doors, tile.x, tile.y)).toBe(true)
    expect(findPath(map, doors, map.playerSpawn, tile).length).toBeGreaterThan(0)
  }
})
