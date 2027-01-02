import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { CREDIT_ARMS, CREDIT_EXAM, CREDIT_INTERVAL, CREDIT_STEPS, WIDTHS, makeCreditExamples, runCredit } from './creditScaling'
import type { CreditResult } from './creditScaling'

describe('credit-scaling protocol', () => {
  it('generates fresh continuous exam examples, with labels determined only by the first two signs', () => {
    const train = makeCreditExamples(42001, CREDIT_STEPS,false)
    const exam = makeCreditExamples(42001, CREDIT_EXAM,true)
    const seen = new Set(train.map(e=>e.x.join(',')))
    expect(exam.every(e=>!seen.has(e.x.join(',')))).toBe(true)
    for (const e of [...train,...exam]) expect(e.target).toBe(Number(Math.sign(e.x[0])===Math.sign(e.x[1])))
  })
  it('preserves neutral starts and matches trials/parameter update counts', () => {
    const rows = runCredit(42001)
    expect(rows).toHaveLength(WIDTHS.length*CREDIT_ARMS.length)
    for (const r of rows) {
      expect(r.curve).toHaveLength(1+CREDIT_STEPS/CREDIT_INTERVAL)
      expect(r.curve[0]).toBe(.5)
      expect(r.steps).toBe(CREDIT_STEPS)
      expect(r.updateTerms).toBe(r.arm==='frozen'?0:CREDIT_STEPS*(r.arm==='interaction'?1:r.width))
      expect(r.curve.every(n=>n>=0&&n<=1)).toBe(true)
      if(r.arm==='frozen') expect(r.curve.every(n=>n===.5)).toBe(true)
    }
  })
  it('archives every registered seed-width-arm and exactly replays the first seed', () => {
    const rows:CreditResult[] = JSON.parse(readFileSync('docs/data/credit-scaling-v1.json','utf8'))
    expect(rows).toHaveLength(480)
    expect(new Set(rows.map(r=>[r.seed,r.width,r.arm].join(':'))).size).toBe(480)
    for(let s=43001;s<=43024;s++) for(const w of WIDTHS) for(const a of CREDIT_ARMS)
      expect(rows.some(r=>r.seed===s&&r.width===w&&r.arm===a)).toBe(true)
    expect(rows.filter(r=>r.seed===43001)).toEqual(runCredit(43001))
  })
})
