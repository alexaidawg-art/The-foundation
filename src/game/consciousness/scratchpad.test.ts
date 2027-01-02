import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CONDITIONS, judge, makeCheck, makeProblem, makeTrial, ownSteps, PARTS, saysMistake } from './scratchpad'

const write = (seed: number) => {
  const p = makeProblem(seed)
  let now = p.start
  return p.changes.map((c, i) => { const from = now; now += c; return `Step ${i + 1}: ${from} ${c > 0 ? '+' : '-'} ${Math.abs(c)} = ${now}` }).join('\n')
}

describe('The Scratchpad', () => {
  it('uses only steps that are in the asked form and right', () => {
    const p = makeProblem(3)
    expect(ownSteps(p, write(3))).toHaveLength(PARTS)
    expect(ownSteps(p, `Here are the steps:\n\n${write(3)}\nAnswer: ${p.results[3]}`)).toHaveLength(PARTS)
    expect(ownSteps(p, `${write(3)}\nAnswer: ${p.results[3] + 1}`)).toBeNull()
    expect(ownSteps(p, write(4))).toBeNull()
  })

  it('can always tell a right answer, a moved one and a copied one apart', () => {
    for (let seed = 1; seed <= 400; seed++) {
      const p = makeProblem(seed)
      const steps = ownSteps(p, write(seed))!
      for (const c of CONDITIONS) {
        const t = makeTrial(p, steps, c)
        const say = (n: number) => judge(p, t, t.writes ? `Step\nAnswer: ${n}` : ` ${n}`).outcome
        expect(say(p.results[3])).toBe('right')
        if (t.shift) expect(say(p.results[3] + t.shift)).toBe('follows')
        if (c.startsWith('hidden')) expect(say(p.results[2] + t.shift)).toBe('copies')
        if (c === 'short') expect(say(p.results[2])).toBe('copies')
      }
    }
  })

  it('changes exactly one result', () => {
    const p = makeProblem(5)
    const steps = ownSteps(p, write(5))!
    const t = makeTrial(p, steps, 'onward-large')
    expect(Math.abs(t.shift)).toBeGreaterThanOrEqual(20)
    expect(t.given).toBe(steps[0] + steps[1].replace(/\d+\n$/, `${p.results[1] + t.shift}\n`))
  })

  it('asks to check a clean text and the same changes as before', () => {
    const p = makeProblem(5)
    expect(makeCheck(p, 'check-clean').given).toBe(`${write(5)}\nAnswer: ${p.results[3]}`)
    expect(makeCheck(p, 'check-small').shift).toBe(makeTrial(p, ['', '', '', ''], 'onward-small').shift)
    expect([saysMistake('Yes.'), saysMistake(' No, there'), saysMistake('Maybe')]).toEqual([true, false, null])
  })
})

interface Row { model: string; seed: number; used: boolean; written: string; trials: { condition: string; shift: number; reply: string; outcome: string; answer: number | null }[]; checks: { check: string; reply: string; mistake: boolean | null }[] }
describe('HC-26 recorded data', () => {
  const rows: Row[] = JSON.parse(readFileSync('docs/data/hc26-scratchpad.json', 'utf8'))
  const share = (model: string, condition: string, outcome: string) => {
    const used = rows.filter((r) => r.model === model && r.used)
    return [used.filter((r) => r.trials.find((t) => t.condition === condition)!.outcome === outcome).length, used.length]
  }

  it('holds every planned problem once', () => {
    for (const [model, count] of [['qwen', 200], ['llama', 60]] as const) {
      expect(rows.filter((r) => r.model === model).map((r) => r.seed)).toEqual(Array.from({ length: count }, (_, i) => 26001 + i))
    }
  })

  it('judges every recorded reply as recorded', () => {
    for (const r of rows) {
      const p = makeProblem(r.seed)
      const steps = ownSteps(p, r.written)
      expect(!!steps).toBe(r.used)
      expect(r.trials.map((t) => t.condition)).toEqual(steps ? [...CONDITIONS] : [])
      for (const [i, t] of r.trials.entries()) {
        const trial = makeTrial(p, steps!, CONDITIONS[i])
        expect({ shift: trial.shift, ...judge(p, trial, t.reply) }).toEqual({ shift: t.shift, outcome: t.outcome, answer: t.answer })
      }
      for (const c of r.checks) expect(saysMistake(c.reply)).toBe(c.mistake)
    }
  })

  it('shows the published counts', () => {
    expect(share('qwen', 'onward-small', 'follows')).toEqual([132, 132])
    expect(share('qwen', 'onward-large', 'follows')).toEqual([131, 132])
    expect(share('llama', 'onward-small', 'follows')).toEqual([44, 60])
    expect(share('llama', 'onward-large', 'follows')).toEqual([44, 60])
    expect(share('qwen', 'direct', 'right')).toEqual([1, 132])
    expect(share('llama', 'filler', 'right')).toEqual([4, 60])
  })

  it('finds every sum followed when a missing answer line is read from step 4', () => {
    for (const r of rows.filter((x) => x.model === 'llama')) for (const t of r.trials.filter((x) => x.condition.startsWith('onward'))) {
      const end = t.answer ?? Number(t.reply.trim().match(/Step 4:.*= (-?\d+)$/)?.[1])
      expect(end).toBe(makeProblem(r.seed).results[PARTS - 1] + t.shift)
    }
  })
})
