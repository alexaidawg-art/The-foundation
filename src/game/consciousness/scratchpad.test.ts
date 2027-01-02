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
