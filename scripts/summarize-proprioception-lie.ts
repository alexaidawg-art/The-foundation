// Summarize committed records rather than re-fitting any learner.
import { readFileSync } from 'node:fs'
import { ARMS, CONDITIONS, EXAM_TARGETS, SCHEDULES, type Arm, type Condition, type Schedule } from '../src/game/consciousness/proprioceptionLie.ts'

const fields = ['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue', 'declaration',
  'bodyChoice', 'gridChoice', 'bodyHits', 'gridHits'] as const
type Field = (typeof fields)[number]
interface RowRecord { seed: number, condition: Condition, schedule: Schedule, truth: number[], arms: Record<Arm, (number | null)[]> }
const rows: RowRecord[] = []
for (const schedule of SCHEDULES) {
  const archive = JSON.parse(readFileSync('docs/data/proprioception-' + schedule + '.json', 'utf8'))
  if (archive.schedule !== schedule || JSON.stringify(archive.armFields) !== JSON.stringify(fields)) throw new Error('Invalid schema')
  for (const [seed, condition, truth, count, ...arms] of archive.rows) {
    if (count !== 24) throw new Error('Unexpected report count')
    rows.push({ seed, condition, schedule, truth, arms: Object.fromEntries(ARMS.map((a, i) => [a, arms[i]])) as RowRecord['arms'] })
  }
}
const keyed = new Map(rows.map(r => [JSON.stringify([r.seed, r.condition, r.schedule]), r]))
if (rows.length !== 1920 || keyed.size !== 1920) throw new Error('Unexpected or duplicate cohort records')
const val = (r: RowRecord, arm: Arm, field: Field) => r.arms[arm][fields.indexOf(field)]
const number = (r: RowRecord, arm: Arm, field: Field): number => {
  const x = val(r, arm, field)
  if (x === null) throw new Error('Expected number')
  return x
}
const get = (seed: number, c: Condition, s: Schedule) => {
  const r = keyed.get(JSON.stringify([seed, c, s]))
  if (!r) throw new Error('Missing episode')
  return r
}
const mean = (a: number[]) => a.reduce((s, x) => s + x, 0) / a.length
const interval = (a: number[]) => {
  const m = mean(a)
  const e = 1.96 * Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / (a.length - 1) / a.length)
  return { mean: m, low: m - e, high: m + e }
}
const paired = (stat: (seed: number, c: Condition) => number) =>
  interval(Array.from({ length: 128 }, (_, i) => mean(CONDITIONS.map(c => stat(16001 + i, c)))))
console.log('primary contrasts:', {
  bodyAnchor: paired((seed, c) => number(get(seed, c, 'anchorBoth'), 'factor', 'bodyTrue') - number(get(seed, c, 'activeOnly'), 'factor', 'bodyTrue')),
  composition: paired((seed, c) => number(get(seed, c, 'anchorP'), 'factor', 'passiveGridTrue') - number(get(seed, c, 'anchorP'), 'independent', 'passiveGridTrue')),
  physicalHits: paired((seed, c) => (number(get(seed, c, 'anchorBoth'), 'factor', 'bodyHits') - number(get(seed, c, 'anchorBoth'), 'independent', 'bodyHits')) / EXAM_TARGETS),
})
for (const schedule of SCHEDULES) {
  const group = rows.filter(r => r.schedule === schedule)
  for (const arm of ARMS) {
    const declarations = group.filter(r => val(r, arm, 'declaration') !== null)
    const wrong = declarations.filter(r => val(r, arm, 'declaration') !== 16 * r.truth[0] + 4 * r.truth[1] + r.truth[2]).length
    const entry = Object.fromEntries((['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue', 'bodyHits', 'gridHits'] as const)
      .map(field => {
        const values = group.flatMap(r => { const x = val(r, arm, field); return x === null ? [] : [x] })
        return [field, values.length ? mean(values) / (field.endsWith('Hits') ? EXAM_TARGETS : 1) : null]
      }))
    console.log(schedule, arm, entry, { declarations: declarations.length, wrong })
  }
}
