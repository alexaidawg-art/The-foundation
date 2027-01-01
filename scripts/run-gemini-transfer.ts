/** Run only after published protocol lock. Fixed cohort, exact deterministic full archive. */
import { writeFileSync } from 'node:fs'
import { runHabitSeed, runTransferSeed } from '../src/game/consciousness/geminiTransfer.ts'
const transfer = Array.from({ length: 100 }, (_, i) => runTransferSeed(37001 + i))
const habit = Array.from({ length: 100 }, (_, i) => runHabitSeed(39001 + i)).flat()
const training = new Set(transfer.flatMap(r => r.trainBits))
const evalBits = [...new Set(transfer.flatMap(r => r.rows.map(s => s.bits)))]
if (evalBits.some(b => training.has(b))) throw new Error('train/eval layout overlap; cannot call this zero-shot')
writeFileSync('docs/data/gemini-transfer.json', JSON.stringify(transfer))
writeFileSync('docs/data/gemini-habit.json', JSON.stringify(habit))
console.log({ transferSeeds: transfer.length, transferRows: transfer.flatMap(x => x.rows).length, habitRows: habit.length, trainingDistinct: training.size, examDistinct: evalBits.length })
