import { writeFileSync } from 'node:fs'
import { FIRST_SHOOTOUT_SEED, SHOOTOUT_SEEDS, runShootoutSeed, type EarShootoutRow, type AttentionShootoutRow } from '../src/game/consciousness/geminiShootout'
const ear: EarShootoutRow[] = [], attention: AttentionShootoutRow[] = []
const practice = process.argv.includes('--practice')
for (let i = 0; i < (practice ? 3 : SHOOTOUT_SEEDS); i++) {
  const run = runShootoutSeed((practice ? 27901 : FIRST_SHOOTOUT_SEED) + i)
  ear.push(...run.ear); attention.push(...run.attention)
}
const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const stats = (v: number[]) => {
  const m = mean(v)
  const ci = 1.96 * Math.sqrt(v.reduce((s, x) => s + (x - m) ** 2, 0) / (v.length - 1) / v.length)
  return [m, m - ci, m + ci]
}
for (const cap of [8, 33, 66]) {
  const sw = ear.filter(r => r.world === 'switch' && r.cap === cap)
  console.log('Ear switch cap', cap)
  for (const arm of ['resource', 'resource-best', 'channel-ucb', 'pair-ucb']) {
    const rows = sw.filter(r => r.arm === arm)
    console.log(arm, mean(rows.map(r => r.postNet)), mean(rows.map(r => r.scoreCalls)),
      stats(rows.map(r => r.postNet - sw.find(s => s.seed === r.seed && s.arm === 'resource')!.postNet)))
  }
}
for (const budget of [20, 65]) for (const delay of [0, 4, 8]) {
  const rows = attention.filter(r => r.delay === delay && r.budget === budget)
  const nlms = rows.filter(r => r.arm === 'schema-nlms')
  const rls = rows.filter(r => r.arm === 'rls')
  console.log('Attention', delay, budget, mean(nlms.map(r => r.after)), mean(rls.map(r => r.after)),
    stats(rls.map(r => r.after - nlms.find(n => n.seed === r.seed)!.after)),
    mean(rls.map(r => r.reportsUsed)), mean(nlms.map(r => r.reportsUsed)))
}
if (!practice) {
  const output = { ear, attention }
  writeFileSync('docs/data/gemini-shootout.json', JSON.stringify(output) + '\n')
  console.log('Recorded rows:', ear.length, attention.length)
}
