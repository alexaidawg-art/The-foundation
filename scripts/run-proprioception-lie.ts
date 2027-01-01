// Run from repository root: node --experimental-strip-types scripts/run-proprioception-lie.ts
// This writes the committed experiment's deterministic raw per-episode records.
// Do not aim at new seeds without a separate plan.
import { writeFileSync } from 'node:fs'
import { ARMS, CONDITIONS, SCHEDULES, runProprioceptionEpisode } from '../src/game/consciousness/proprioceptionLie.ts'

for (const schedule of SCHEDULES) {
  const fields = ['bodyTrue', 'gridTrue', 'passiveGridTrue', 'jointTrue', 'declaration',
    'bodyChoice', 'gridChoice', 'bodyHits', 'gridHits'] as const
  const rows = []
  for (let seed = 16001; seed <= 16128; seed++) {
    for (const condition of CONDITIONS) {
      const episode = runProprioceptionEpisode(seed, condition, schedule)
      rows.push([seed, condition, episode.truth, episode.reportCount,
        ...ARMS.map(arm => fields.map(field => episode.arms[arm][field]))])
    }
  }
  const data = {
    protocol: 'proprioception-lie-v1',
    schedule,
    rowFields: ['seed', 'condition', 'truth_BPW', 'reportCount', ...ARMS],
    armFields: fields,
    rows,
  }
  writeFileSync('docs/data/proprioception-' + schedule + '.json',
    JSON.stringify(data).replaceAll('],[160', '],\n[160').replaceAll('],[161', '],\n[161') + '\n')
}
