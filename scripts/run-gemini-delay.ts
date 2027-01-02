import { writeFileSync } from 'node:fs'
import { runDelayExperiment } from '../src/game/consciousness/geminiDelay.ts'
const rows = runDelayExperiment()
writeFileSync('docs/data/gemini-delay.json', JSON.stringify(rows))
console.log(`Recorded ${rows.length} delayed-attribution episodes.`)
