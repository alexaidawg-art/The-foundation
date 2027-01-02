/**
 * HC-28. `... scripts/run-sleeper.ts tune FIRST COUNT` prints the mean score of every setting on practice seeds.
 * `... scripts/run-sleeper.ts run FIRST COUNT` prints one JSON row per life with the fixed settings.
 */
import { ARMS, measure, runSleeper, SETTINGS, usesHold } from '../src/game/consciousness/sleeper.ts'
const [mode, first, count] = [process.argv[2], Number(process.argv[3]), Number(process.argv[4])]
const seeds = Array.from({ length: count }, (_, i) => first + i)
if (mode === 'tune') {
  for (const arm of ARMS) for (const rate of [0.001, 0.003, 0.01, 0.03, 0.1]) for (const hold of usesHold(arm) ? [0.1, 0.3, 1, 3, 10, 30, 100] : [0]) {
    const all = seeds.map((s) => measure(runSleeper(s, arm, { rate, hold })))
    const mean = (k: 'kept' | 'learned' | 'lost') => (all.reduce((a, b) => a + b[k], 0) / count).toFixed(3)
    console.log(arm, rate, hold, mean('kept'), mean('learned'), mean('lost'))
  }
} else {
  for (const s of seeds) for (const arm of ARMS) console.log(JSON.stringify(runSleeper(s, arm, SETTINGS[arm])))
}
