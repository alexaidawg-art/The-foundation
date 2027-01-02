import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { runTransferSeed, runHabitSeed } from './geminiTransfer'
const transferRaw = readFileSync('docs/data/gemini-transfer.json', 'utf8')
const habitRaw = readFileSync('docs/data/gemini-habit.json', 'utf8')
type TransferArchive = ReturnType<typeof runTransferSeed>
type HabitRow = ReturnType<typeof runHabitSeed>[number]
const transfer: TransferArchive[] = JSON.parse(transferRaw)
const habit: HabitRow[] = JSON.parse(habitRaw)
describe('Gemini navigation archive verification', () => {
  it('replays all 1,600 transfer and 600 habit outcomes exactly', () => {
    expect(JSON.stringify(Array.from({ length: 100 }, (_, i) => runTransferSeed(37001 + i)))).toBe(transferRaw)
    expect(JSON.stringify(Array.from({ length: 100 }, (_, i) => runHabitSeed(39001 + i)).flat())).toBe(habitRaw)
  }, 60000)
  it('contains all unique paired lives and no train/exam layout overlap', () => {
    const rows = transfer.flatMap(t => t.rows)
    expect(rows).toHaveLength(1600)
    expect(habit).toHaveLength(600)
    expect(new Set(rows.map(x => [x.seed,x.family,x.arm].join('/'))).size).toBe(1600)
    expect(new Set(habit.map(x => [x.seed,x.disrupted,x.arm].join('/'))).size).toBe(600)
    const train = new Set(transfer.flatMap(t => t.trainBits))
    const hashes = new Set(transfer.flatMap(t => t.trainHashes))
    expect(train.size).toBe(4800)
    expect(new Set(rows.map(x => x.bits)).size).toBe(400)
    expect(rows.every(x => !train.has(x.bits) && !hashes.has(x.hash))).toBe(true)
  })
  it('checks the reported primary and benchmark contrasts (not accepting/rejecting a hypothesis)', () => {
    const rows = transfer.flatMap(t => t.rows)
    const n = (family: string, arm: string) => rows.filter(x => x.family === family && x.arm === arm && x.success).length
    expect(n('open','trained')).toBe(79)
    expect(n('maze','trained')).toBe(17)
    expect(n('loop','trained')).toBe(43)
    expect(n('moving','trained')).toBe(81)
    const blocked = habit.filter(r => r.disrupted)
    expect(blocked.filter(x => x.arm === 'habit' && x.success)).toHaveLength(0)
    expect(blocked.filter(x => x.arm === 'hybrid' && x.success)).toHaveLength(100)
    expect(blocked.filter(x => x.arm === 'replan' && x.success)).toHaveLength(100)
    expect(blocked.filter(x => x.arm === 'hybrid').every(x => x.firstReplan === x.firstFailure! + 3 && x.failed === 3)).toBe(true)
  })
})
