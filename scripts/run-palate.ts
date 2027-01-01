/** Run the locked protocol only; Node 24+ supports direct TS loading. */
import { writeFileSync } from 'node:fs'
import { PALATE_WORLDS, PALATE_LEARNERS, runPalateFamily, type PalateSummary } from '../src/game/consciousness/palate.ts'
const seeds = Array.from({ length: 100 }, (_, i) => 27001 + i)
const records = seeds.flatMap(seed => PALATE_WORLDS.flatMap(world => runPalateFamily(seed, world).map(r => r.summary)))
writeFileSync('docs/data/palate-v1.json', '[\n' + records.map(r => JSON.stringify(r)).join(',\n') + '\n]\n')
const mean = (x: number[]) => x.reduce((s, n) => s + n, 0) / x.length
const interval = (x: number[]) => {
  const m = mean(x), half = 1.96 * Math.sqrt(x.reduce((s, n) => s + (n - m) ** 2, 0) / (x.length - 1) / x.length)
  return { mean: m, low: m - half, high: m + half }
}
const rows = (world: PalateSummary['world'], learner: PalateSummary['learner']) =>
  records.filter(r => r.world === world && r.learner === learner)
const same = (r: PalateSummary) => {
  const a = Math.sign(r.familiar.referenceShare - .5), b = Math.sign(r.novel.referenceShare - .5)
  return a === 0 || b === 0 ? .5 : Number(a === b)
}
for (const world of PALATE_WORLDS) for (const learner of PALATE_LEARNERS) {
  const r = rows(world, learner)
  console.log(world, learner, JSON.stringify({
    pre: mean(r.map(x => x.pre.referenceShare)),
    familiar: mean(r.map(x => x.familiar.referenceShare)),
    novel: mean(r.map(x => x.novel.referenceShare)),
    after: mean(r.map(x => x.reversed.referenceShare)),
    novelAbs: mean(r.map(x => x.novel.absoluteSelectivity)),
    sameFamily: mean(r.map(same)),
    leftNovel: mean(r.map(x => x.novel.leftShare)),
    trainA: mean(r.map(x => x.trainA.meanReceived!)),
    trainB: mean(r.map(x => x.trainB.meanReceived!)),
  }))
}
const rev = rows('reversal','local'), eq = rows('equal','local'), station = rows('stationary','local')
const constant = rows('constant','local'), random = rows('reversal','random'), linear = rows('reversal','linear')
const frozen = rows('reversal','frozen'), eqRandom = rows('equal','random'), shuffle = rows('shuffled','local')
const diff = (name: string, x: number[]) => console.log(name, JSON.stringify(interval(x)))
diff('primary diff-in-diffs', rev.map((r,i) => (r.novel.referenceShare-r.pre.referenceShare)-(eq[i].novel.referenceShare-eq[i].pre.referenceShare)))
diff('local acquisition', rev.map(r => r.novel.referenceShare-r.pre.referenceShare))
diff('local vs random novel', rev.map((r,i) => r.novel.referenceShare-random[i].novel.referenceShare))
diff('local minus linear novel', rev.map((r,i) => r.novel.referenceShare-linear[i].novel.referenceShare))
diff('reversal vs sham change', rev.map((r,i) => (r.novel.referenceShare-r.reversed.referenceShare)-(station[i].novel.referenceShare-station[i].reversed.referenceShare)))
diff('frozen minus adaptive after', rev.map((r,i) => frozen[i].reversed.referenceShare-r.reversed.referenceShare))
diff('equal signed novel minus .5', eq.map(r => r.novel.referenceShare-.5))
diff('equal arbitrary selectivity minus random', eq.map((r,i) => r.novel.absoluteSelectivity-eqRandom[i].novel.absoluteSelectivity))
diff('shuffled signed novel minus .5', shuffle.map(r => r.novel.referenceShare-.5))
diff('constant minus random novel', constant.map((r,i)=>r.novel.referenceShare-random[i].novel.referenceShare))
diff('discrimination novel minus shuffled', rev.map(r => r.discrimination.novel-r.discrimination.shuffled))
console.log('discrimination', JSON.stringify({familiar:mean(rev.map(r=>r.discrimination.familiar)),novel:mean(rev.map(r=>r.discrimination.novel)),shuffled:mean(rev.map(r=>r.discrimination.shuffled))}))
