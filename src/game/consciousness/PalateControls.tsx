import { useState } from 'react'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import { runPalateFamily, type PalateRun, type PalateWorld, type PalateLearner } from './palate'

const WORLD: Record<PalateWorld, string> = {
  reversal: 'Outcome association reverses', stationary: 'Outcome stays / sham change',
  equal: 'Both give equal, varying outcomes', constant: 'Both always give 0.5',
  shuffled: 'Outcome unrelated to chemical family',
}
const LEARNER: Record<PalateLearner, string> = {
  local: 'Local outcome memory', linear: 'Ordinary linear learner', frozen: 'Frozen selection estimates', random: 'Random / fixed neutral',
}
const pct = (n: number) => `${(n * 100).toFixed(1)}%`

// Rounded values from the 100-seed held-out archive, checked by ear-style replay tests.
export const RECORDED_PALATE: Record<PalateWorld, readonly [number, number, number, number]> = {
  reversal: [.996, .003, .496, 1], stationary: [.996, .998, .496, 1],
  equal: [.551, .525, .353, .935], constant: [.506, .505, .049, .485],
  shuffled: [.547, .494, .370, .970],
}

export function PalateControls({ close }: { close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const [world, setWorld] = useState<PalateWorld>('reversal')
  const [runs, setRuns] = useState<PalateRun[] | null>(null)
  return (
    <div className="mirror-controls chamber">
      <div className="hint">Two identical-looking virtual objects provide anonymous chemical samples. Every controller begins with neutral value estimates. No likes or dislikes are programmed; obtaining one object during training simply yields a bounded resource number.</div>
      <label>World
        <select value={world} onChange={e => { setWorld(e.target.value as PalateWorld); setRuns(null) }}>
          {Object.entries(WORLD).map(([id, title]) => <option key={id} value={id}>{title}</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={value => { setSeed(value); setRuns(null) }} />
      <div className="row">
        <button type="button" disabled={!isSeed(seed)} onClick={() => setRuns(runPalateFamily(Number(seed), world))}>Run paired trial</button>
        {runs && <button type="button" onClick={() => exportJson(`Palate-${runs[0].summary.world}-${seed}.json`, { protocol: 'palate-v1', runs })}>Export trial</button>}
      </div>
      {runs && <div className="mirror-result" role="status">
        <strong>Fresh paired trial: seed {runs[0].summary.seed}</strong>
        <div className="hint">Sensor-only matching: familiar mixtures {pct(runs[0].summary.discrimination.familiar)}; new mixtures {pct(runs[0].summary.discrimination.novel)}; shuffled matching labels {pct(runs[0].summary.discrimination.shuffled)}. Matching is measured separately, not taught to the controllers.</div>
        <div className="hint">A is the arbitrarily designated reference family, initially richer only in differential-outcome worlds. Shows share choosing A in independent no-feedback tests, not resource gain or liking.</div>
        <table><thead><tr><th>Controller</th><th>Before</th><th>Familiar</th><th>Novel</th><th>After B</th></tr></thead>
          <tbody>{runs.map(({ summary: s }) => <tr key={s.learner}><td>{LEARNER[s.learner]}</td><td>{pct(s.pre.referenceShare)}</td><td>{pct(s.familiar.referenceShare)}</td><td>{pct(s.novel.referenceShare)}</td><td>{pct(s.reversed.referenceShare)}</td></tr>)}</tbody>
        </table>
        <table><thead><tr><th>Controller</th><th>Novel absolute selectivity</th><th>Novel left side</th><th>Training mean A / B</th></tr></thead>
          <tbody>{runs.map(({ summary: s }) => <tr key={s.learner}><td>{LEARNER[s.learner]}</td><td>{pct(s.novel.absoluteSelectivity)}</td><td>{pct(s.novel.leftShare)}</td><td>{s.trainA.meanReceived!.toFixed(3)} / {s.trainB.meanReceived!.toFixed(3)}</td></tr>)}</tbody>
        </table>
        <div className="hint">Zero absolute selectivity means equal family choices, 50% means all choices of either family. Every exam gives no outcome and does not update estimates. Side order is balanced.</div>
      </div>}
      <div className="mirror-result">
        <strong>Recorded trial: 100 paired held-out seeds, local outcome memory</strong>
        <table><thead><tr><th>World</th><th>A novel</th><th>A after B</th><th>Absolute novel</th><th>Same family</th></tr></thead>
          <tbody>{(Object.keys(RECORDED_PALATE) as PalateWorld[]).map(id => <tr key={id}><td>{WORLD[id]}</td>{RECORDED_PALATE[id].map((n, i) => <td key={i}>{pct(n)}</td>)}</tr>)}</tbody>
        </table>
        <div className="hint">With differing resource outcomes, choices tracked the useful family and reversed; ordinary linear regression performed equally well. In the equal-variable world, there was substantial arbitrary selectivity and agreement between familiar and novel tests although neither choice helped. Average reference alignment had no detected difference from chance but did not meet the planned ±10-point equivalence bound. Exact constant-resource feedback is neutral by construction. These are patterns of learned choice, not evidence of subjective taste or pleasure.</div>
      </div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
