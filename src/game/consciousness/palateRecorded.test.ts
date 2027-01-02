import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { PalateControls, RECORDED_PALATE } from './PalateControls'
import { PALATE_LEARNERS, PALATE_WORLDS, runPalateFamily, type PalateSummary } from './palate'

const data = JSON.parse(readFileSync('docs/data/palate-v1.json', 'utf8')) as PalateSummary[]
const rows = (world: PalateSummary['world'], learner: PalateSummary['learner']) =>
  data.filter(r => r.world === world && r.learner === learner).sort((a,b) => a.seed-b.seed)
const mean = (values: number[]) => values.reduce((a,b)=>a+b,0)/values.length
describe('Palate pre-published protocol records', () => {
  it('retains all 2,000 unique records and replays every condition for the first seed', () => {
    expect(data).toHaveLength(2000)
    expect(new Set(data.map(r => `${r.seed}/${r.world}/${r.learner}`)).size).toBe(2000)
    for (let seed=27001; seed<=27100; seed++) for (const world of PALATE_WORLDS) {
      expect(data.filter(r => r.seed===seed && r.world===world).map(r=>r.learner)).toEqual(PALATE_LEARNERS)
    }
    for (const world of PALATE_WORLDS) {
      expect(runPalateFamily(27001, world).map(r=>r.summary)).toEqual(data.filter(r=>r.seed===27001 && r.world===world))
    }
  })
  it('recomputes planned differences, strong baseline parity, and equal-utility arbitrary selection', () => {
    const r=rows('reversal','local'), eq=rows('equal','local'), lin=rows('reversal','linear')
    const frozen=rows('reversal','frozen'), random=rows('equal','random')
    expect(mean(r.map((x,i)=>(x.novel.referenceShare-x.pre.referenceShare)-(eq[i].novel.referenceShare-eq[i].pre.referenceShare)))).toBeCloseTo(.44515625, 10)
    expect(mean(r.map((x,i)=>x.novel.referenceShare-lin[i].novel.referenceShare))).toBeCloseTo(-.00015625,10)
    expect(mean(r.map((x,i)=>frozen[i].reversed.referenceShare-x.reversed.referenceShare))).toBeCloseTo(.994375,10)
    expect(mean(eq.map((x,i)=>x.novel.absoluteSelectivity-random[i].novel.absoluteSelectivity))).toBeCloseTo(.30390625,10)
    for (const learner of PALATE_LEARNERS) {
      const constant=rows('constant',learner)
      expect(constant.map(x=>[x.pre,x.familiar,x.novel,x.reversed])).toEqual(rows('constant','random').map(x=>[x.pre,x.familiar,x.novel,x.reversed]))
      expect(rows('equal',learner).map(x=>[x.trainA.meanReceived,x.trainB.meanReceived])).toEqual(random.map(x=>[x.trainA.meanReceived,x.trainB.meanReceived]))
    }
    expect(mean(r.map(x=>x.discrimination.novel-x.discrimination.shuffled))).toBeCloseTo(.46609375,10)
  })
  it('renders the game console and ties every displayed recorded measure to the archive', () => {
    const markup=renderToStaticMarkup(createElement(PalateControls,{close:()=>{}}))
    expect(markup).toContain('Run paired trial')
    expect(markup).toContain('Both give equal, varying outcomes')
    for (const world of PALATE_WORLDS) {
      const r=rows(world,'local')
      const means=[
        mean(r.map(x=>x.novel.referenceShare)), mean(r.map(x=>x.reversed.referenceShare)),
        mean(r.map(x=>x.novel.absoluteSelectivity)), mean(r.map(x=>{
          const a=Math.sign(x.familiar.referenceShare-.5), b=Math.sign(x.novel.referenceShare-.5)
          return a===0||b===0?.5:Number(a===b)
        })),
      ]
      RECORDED_PALATE[world].forEach((value,i)=>expect(Math.abs(value-means[i])).toBeLessThanOrEqual(.000501))
    }
  })
})
