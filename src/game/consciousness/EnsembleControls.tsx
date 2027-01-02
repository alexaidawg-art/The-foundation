import { useState } from 'react'
import { isSeed, SeedInput } from './ChamberExperiments'
import { PART_LABELS, PARTS, SURROUNDINGS, type Build, type Surroundings } from './ensemble'
import { createLiveEnsemble, type LiveEnsemble } from './ensembleLive'
import { RECORDED_ENSEMBLE } from './ensembleTrial'
import { PACES } from './filterLive'

const AROUND: Record<Surroundings, string> = { quiet: 'Quiet: only its own reports', noisy: 'Noisy: twenty phantoms as well' }
const named = (build: Build) => PARTS.filter((_, i) => build[i] === '1').map((p) => PART_LABELS[p]).join(' + ') || 'No parts'

export function EnsembleControls({ state, update, close }: { state: LiveEnsemble; update: (next: LiveEnsemble) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const { build } = state.self
  const restart = (next: Build, around: Surroundings) => update(createLiveEnsemble(isSeed(seed) ? Number(seed) : 2026, next, around, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">Three parts that did well in their own chambers, in one creature. The filter learns which reports to trust. The hunch picks a made-up destination while nothing is trusted. In the meeting place the processes come together. Every change starts a new life.</div>
      {PARTS.map((p, i) => (
        <label key={p}>{PART_LABELS[p]}
          <select value={build[i]} onChange={(e) => restart([...build].map((c, j) => (j === i ? e.target.value : c)).join('') as Build, state.around)}>
            <option value="1">With</option>
            <option value="0">Without</option>
          </select>
        </label>
      ))}
      <label>Surroundings
        <select value={state.around} onChange={(e) => restart(build, e.target.value as Surroundings)}>
          {SURROUNDINGS.map((s) => <option key={s} value={s}>{AROUND[s]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {PACES.map((v) => <option key={v} value={v}>{v.toLocaleString('en')} moments per second</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <button type="button" onClick={() => restart(build, state.around)}>Start over with this seed</button>
      <div className="mirror-result">
        <strong>Recorded trial, 48 seeds: score of grown creatures</strong>
        <table>
          <thead><tr><th>Parts</th><th>Quiet</th><th>Noisy</th></tr></thead>
          <tbody>{RECORDED_ENSEMBLE.map((r) => <tr key={r.build}><td>{named(r.build)}</td><td>{r.worth.quiet.toFixed(2)}</td><td>{r.worth.noisy.toFixed(2)}</td></tr>)}</tbody>
        </table>
      </div>
      <div className="hint">Among phantoms, the three together gained more than their single gains added up. In quiet no excess over the sum was detected. The meeting place helped little while made-up reports came through, and much more behind a filter. Part of this is built in: without a filter, somebody always sounds sure, so the hunch never speaks among phantoms.</div>
      <div className="hint">The parts were chosen and connected by hand. Scores for finding food say nothing about awareness or experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
