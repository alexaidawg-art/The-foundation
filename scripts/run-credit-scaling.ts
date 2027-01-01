import { writeFileSync } from 'node:fs'
import { runCredit } from '../src/game/consciousness/creditScaling.ts'
const seeds = Array.from({length: 24}, (_, i) => 43001 + i)
const rows = seeds.flatMap(runCredit)
writeFileSync('docs/data/credit-scaling-v1.json', JSON.stringify(rows) + '\n')
console.log('Archived', rows.length, 'seed-width-arm rows')
