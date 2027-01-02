/** HC-30: `node --experimental-strip-types scripts/run-borrowed.ts FIRST COUNT STEP` prints one JSON row per life. */
import { runBorrowed } from '../src/game/consciousness/borrowed.ts'
const [first, count, step] = process.argv.slice(2).map(Number)
for (let i = 0; i < count; i++) for (const row of runBorrowed(first + i * step)) console.log(JSON.stringify(row))
