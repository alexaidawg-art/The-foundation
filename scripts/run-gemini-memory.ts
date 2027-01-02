import { writeFileSync } from 'node:fs'
import { BUDGET_SEEDS, CAPACITIES, PRACTICE_SEEDS, RETENTION_RULES, REVISION_RULES, REVISION_SEEDS, WORLDS, runBudget, runRevision } from '../src/game/consciousness/geminiMemory.ts'

const practice=process.argv.includes('--practice')
const a=(practice?PRACTICE_SEEDS:REVISION_SEEDS).flatMap(seed=>WORLDS.flatMap(w=>REVISION_RULES.map(r=>runRevision(seed,w,r))))
const b=(practice?PRACTICE_SEEDS:BUDGET_SEEDS).flatMap(seed=>CAPACITIES.flatMap(k=>RETENTION_RULES.map(r=>runBudget(seed,k,r))))
if(!practice) {
  writeFileSync('docs/data/gemini-memory-revision.json', JSON.stringify(a)+'\n')
  writeFileSync('docs/data/gemini-memory-budget.json', JSON.stringify(b)+'\n')
}
for(const w of WORLDS) for(const rule of REVISION_RULES) {
  const d=a.filter(x=>x.world===w&&x.rule===rule)
  console.log('revision',w,rule,d.reduce((n,x)=>n+x.postErrors,0)/d.length)
}
for(const cap of CAPACITIES) for(const rule of RETENTION_RULES) {
  const d=b.filter(x=>x.capacity===cap&&x.rule===rule)
  console.log('budget',cap,rule,d.reduce((n,x)=>n+x.live.hits,0)/d.reduce((n,x)=>n+x.live.trials,0))
}

