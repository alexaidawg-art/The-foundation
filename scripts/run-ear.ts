/** Run only after the protocol commit. Node 24+ supports TypeScript stripping. */
import { writeFileSync } from 'node:fs'
import { runEarFamily, WORLDS, SELECTORS, pairedDifference } from '../src/game/consciousness/ear.ts'
const seeds = Array.from({ length: 100 }, (_, i) => 21001 + i)
const records = seeds.flatMap(seed => WORLDS.flatMap(world => runEarFamily(seed, world).map(run => run.summary)))
writeFileSync('docs/data/hc21-ear.json', JSON.stringify(records, null, 2) + '\n')
const mean = (x: number[]) => x.reduce((a, b) => a + b, 0) / x.length
for (const world of WORLDS) {
  console.log(world)
  for (const selector of SELECTORS) {
    const rows = records.filter(r => r.world === world && r.selector === selector)
    console.log(selector, JSON.stringify({
      preAccuracy: mean(rows.map(r => r.preAccuracy)),
      postAccuracy: mean(rows.map(r => r.postAccuracy)),
      postNet: mean(rows.map(r => r.postNet)),
      postOccupancy: mean(rows.map(r => r.postOccupancy)),
      postChanges: mean(rows.map(r => r.postChanges)),
      recoveryRate: mean(rows.map(r => Number(r.recoveryBlocks !== null))),
    }))
  }
}
const switched = records.filter(r => r.world === 'switch')
for (const comparator of SELECTORS.filter(s => s !== 'resource')) {
  console.log('switch resource minus', comparator, JSON.stringify(pairedDifference(seeds.map(seed =>
    switched.find(r => r.seed === seed && r.selector === 'resource')!.postNet -
    switched.find(r => r.seed === seed && r.selector === comparator)!.postNet))))
}
