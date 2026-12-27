import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import {
  act, blankExperiment, blankReport, CELLS, CHANNELS, createBlank, createLiveBlank, fire, likeness, look, makeBody, makeNet, meaningless,
  recall, recordDonor, RULES, runLife, scramble, stepBlank, STEPS, summarizeBlank, tickBlank, wiringByTurn, type BlankResult,
} from './blank'
import { RECORDED_LIVES } from './blankTrial'
import { seededRandom } from './random'

const recorded = JSON.parse(readFileSync('docs/data/hc15-lives.json', 'utf8')) as { trial: BlankResult[]; followUp: BlankResult[] }
const sum = (v: number[]) => v.reduce((a, b) => a + b, 0)

describe('HC-15 body and network', () => {
  it('starts with no connections, so nothing can move the body', () => {
    const net = makeNet(3)
    expect(sum(net.weights.flat())).toBe(0)
    const random = seededRandom(1)
    for (let i = 0; i < 100; i++) expect(act(fire(net, [1, 0, 0.5, 0], random), makeBody(3))).toBeNull()
  })

  it('shuffles which outputs work, with one for each direction', () => {
    const bodies = Array.from({ length: 40 }, (_, seed) => makeBody(seed))
    for (const body of bodies) {
      expect(body).toHaveLength(CHANNELS)
      expect(body.filter((d) => d !== null).sort()).toEqual([0, 1, 2, 3])
    }
    expect(new Set(bodies.map((b) => b.join())).size).toBeGreaterThan(30)
  })

  it('stays inside the walls and never earns progress by pushing against them', () => {
    const b = createBlank(1, 'neither')
    b.body.forEach((d, c) => { if (d === 0) for (let i = 0; i < CELLS; i++) b.net.weights[CELLS + c][i] = 2 })
    b.world = { at: [8, 4], food: [0, 0], meals: 0 }
    const before = look(b.world)
    for (let i = 0; i < 30; i++) stepBlank(b, false)
    expect(b.world.at).toEqual([8, 4])
    expect(likeness(look(b.world).map((v, s) => v - before[s]), [1, 0, 0, 0])).toBe(0)
  })

  it('finds food when wired by hand, and learning leaves that wiring intact', () => {
    const b = createBlank(2, 'full')
    b.body.forEach((d, c) => { if (d !== null) for (let i = d; i < CELLS; i += 4) b.net.weights[CELLS + c][i] = 1.2 })
    for (let i = 0; i < 500; i++) stepBlank(b)
    expect(b.world.meals).toBeGreaterThan(60)
    const turns = wiringByTurn(b)
    expect(turns[0] / sum(turns)).toBeGreaterThan(0.9)
  })
})

describe('HC-15 memories', () => {
  const memories = recordDonor(5)
  const view = [0.5, 0.25, 0, 0]
  it('hold views and changes only, not which output fired', () => {
    expect(memories).toHaveLength(200)
    for (const m of memories) expect(Object.keys(m).sort()).toEqual(['change', 'view'])
  })
  it('come from a donor that approaches food, or circles it when its body is turned', () => {
    expect(memories.every((m) => sum(m.change) < 0)).toBe(true)
    const turned = recordDonor(5, 200, 1)
    expect(turned.filter((m) => sum(m.change) < 0).length).toBeLessThan(150)
  })
  it('keep the same numbers when scrambled, and lose all direction when meaningless', () => {
    const flat = (m: typeof memories, f = (v: number) => v) => m.flatMap((x) => x.change).map((v) => f(v).toFixed(4)).sort()
    expect(flat(scramble(memories, 5))).toEqual(flat(memories))
    expect(flat(meaningless(memories, 5), Math.abs)).toEqual(flat(memories, Math.abs))
    expect(sum(recall(scramble(memories, 5), view))).toBeLessThan(0)
    const drift = (m: typeof memories) => Math.abs(sum(m.flatMap((x) => x.change))) / m.length
    expect(drift(meaningless(memories, 5))).toBeLessThan(drift(memories) / 4)
  })
  it('recall what follows from the most similar view', () => {
    const made = STEPS.map((_, s) => ({ view: STEPS.map((__, k) => (k === s ? 1 : 0)), change: STEPS.map((__, k) => (k === s ? -1 : 0)) }))
    const five = made.flatMap((m) => Array.from({ length: 5 }, () => m))
    expect(recall(five, [0.9, 0.1, 0, 0])).toEqual([-1, 0, 0, 0])
  })
})

describe('HC-15 experiment', () => {
  it('replays recorded lives exactly', () => {
    const same = (got: BlankResult, want: BlankResult) => expect({ ...got, wiring: got.wiring.map((v) => Number(v.toFixed(4))) }).toEqual(want)
    const { trial, followUp } = recorded
    const { result, pace } = runLife(1001, 'full')
    same(result, trial[0])
    same(runLife(1001, 'memoryOnly', pace).result, trial[1])
    same(runLife(1001, 'full', pace, 'memory').result, trial.find((r) => r.seed === 1001 && r.lesion === 'memory')!)
    same(runLife(2001, 'noise').result, followUp.find((r) => r.seed === 2001 && r.twin === 'noise')!)
  }, 20000)

  it('reports the summary that the raw data give', () => {
    expect(recorded.trial).toHaveLength(320)
    expect(recorded.followUp).toHaveLength(120)
    expect(summarizeBlank(recorded.trial)).toEqual(RECORDED_LIVES.trial)
    expect(summarizeBlank(recorded.followUp)).toEqual(RECORDED_LIVES.followUp)
  })

  it('runs every version once per seed, with rising progress', () => {
    const work = blankExperiment(7, 1)
    let last = -1
    let step = work.next()
    for (; !step.done; step = work.next()) {
      expect(step.value).toBeGreaterThanOrEqual(last)
      expect(step.value).toBeLessThanOrEqual(1)
      last = step.value
    }
    expect(step.value).toHaveLength(9)
    expect(new Set(step.value.map((r) => r.seed))).toEqual(new Set([7]))
  }, 30000)

  it('limits only the admission of new connections, not the strength they reach', () => {
    const b = createBlank(1001, 'full')
    let sent = 0
    let received = 0
    for (let i = 0; i < 5000; i++) {
      stepBlank(b)
      for (const row of b.net.weights) received = Math.max(received, sum(row))
      for (let c = 0; c < CELLS; c++) sent = Math.max(sent, b.net.weights.reduce((a, row) => a + row[c], 0))
    }
    expect(sent).toBeGreaterThan(RULES.outgoing * 2)
    expect(received).toBeGreaterThan(RULES.incoming * 2)
  }, 20000)

  it('gives twins without a drive the growth pace of the full version', () => {
    const b = createBlank(1, 'neither', new Array<number>(200).fill(0))
    for (let i = 0; i < 200; i++) stepBlank(b)
    expect(b.sprouted).toBe(0)
    expect(RULES.sprout).toBeGreaterThan(0)
  })
})

it('lives in the chamber at the chosen speed and is described in the third person', () => {
  const live = createLiveBlank(1, 'full', 100)
  expect(blankReport(live)).toContain('0 connections')
  for (let i = 0; i < 60; i++) tickBlank(live, 1 / 60)
  expect(live.net.moment).toBeGreaterThanOrEqual(99)
  expect(live.net.moment).toBeLessThanOrEqual(100)
  expect(blankReport(live)).not.toMatch(/\b(I|my|wants?|feels?|conscious|aware)\b/i)
})
