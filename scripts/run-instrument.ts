/** HC-25: `node --experimental-strip-types scripts/run-instrument.ts FIRST COUNT STEP` prints one JSON row per network. */
import { BETS, examineOne, ROUTES } from '../src/game/consciousness/instrument.ts'
const [first, count, step] = process.argv.slice(2).map(Number)
for (let i = 0; i < count; i++) {
  const seed = first + i * step
  for (const route of ROUTES) for (const bets of BETS) console.log(JSON.stringify(examineOne(seed, route, bets)))
  console.log(JSON.stringify(examineOne(seed, 'shared', 'own', false)))
}
