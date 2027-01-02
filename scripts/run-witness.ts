/** HC-24: `node --experimental-strip-types scripts/run-witness.ts FIRST COUNT STEP` prints one JSON row per line. */
import { runWitness } from '../src/game/consciousness/witness.ts'
const [first, count, step] = process.argv.slice(2).map(Number)
for (let i = 0; i < count; i++) for (const row of runWitness(first + i * step)) console.log(JSON.stringify(row))
