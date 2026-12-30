import { useState } from 'react'
import {
  createLiveSpotlight, DELAY, LIFE, SPEEDS, spotlightExperiment, summarizeSpotlight, VERSION_LABELS,
  type LiveSpotlight, type SpotlightResult, type SpotlightRow, type Version,
} from './spotlight'
import { RECORDED_SPOTLIGHT } from './spotlightTrial'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import { useSlicedWork } from './useSlicedWork'

const percent = (v: number) => `${Math.round(v * 100)}%`

function Reading({ title, rows }: { title: string; rows: SpotlightRow[] }) {
  return (
    <div className="mirror-result">
      <strong>{title}</strong>
      <table>
        <thead><tr><th>Version</th><th>Before the change</th><th>At the end</th></tr></thead>
        <tbody>{rows.map((r) => <tr key={r.version}><td>{VERSION_LABELS[r.version]}</td><td>{percent(r.before)}</td><td>{percent(r.end)}</td></tr>)}</tbody>
      </table>
    </div>
  )
}

export function SpotlightControls({ state, update, close }: { state: LiveSpotlight; update: (next: LiveSpotlight) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const [seeds, setSeeds] = useState(20)
  const { progress, result, start } = useSlicedWork<SpotlightResult[]>()
  const restart = (version: Version) => update(createLiveSpotlight(isSeed(seed) ? Number(seed) : 2026, version, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">A spotlight has to stay on a moving target. It obeys slowly, flashes drag it away, and reports of where it was arrive {DELAY} moments late. Question: does it help to keep a simple model of the spotlight itself?</div>
      <label>On stage
        <select value={state.version} onChange={(e) => restart(e.target.value as Version)}>
          {(Object.keys(VERSION_LABELS) as Version[]).map((v) => <option key={v} value={v}>{VERSION_LABELS[v]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {SPEEDS.map((v) => <option key={v} value={v}>{v} moments per second</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <label>Seeds {seeds}
        <input type="range" min={5} max={100} step={5} value={seeds} disabled={progress !== null} onChange={(e) => setSeeds(Number(e.target.value))} />
      </label>
      <div className="row">
        <button type="button" onClick={() => restart(state.version)}>Start over with this seed</button>
        <button type="button" disabled={!isSeed(seed) || progress !== null} onClick={() => start(spotlightExperiment(Number(seed), seeds))}>
          {progress === null ? 'Run experiment' : `Running ${Math.round(progress * 100)}%`}
        </button>
        {result && <button type="button" onClick={() => exportJson(`HC-14-seed-${result[0].seed}.json`, result)}>Export</button>}
      </div>
      {result && <Reading title={`This run, from seed ${result[0].seed}`} rows={summarizeSpotlight(result)} />}
      <Reading title="Recorded trial, seeds 1001 to 1200" rows={RECORDED_SPOTLIGHT.trial.filter((r) => r.delay === DELAY)} />
      <Reading title="Recorded follow-up, seeds 2001 to 2200" rows={RECORDED_SPOTLIGHT.followUp.filter((r) => r.delay === DELAY)} />
      <div className="hint">Numbers show how well the target is read. Halfway through the {LIFE.toLocaleString('en')} moments the spotlight becomes slower and easier to distract. The version with a model led both rivals, even with no delay, where the rivals could have matched it. So the model was easier to learn here, not better informed. Other ways of learning were not tested.</div>
      <div className="hint">The model is five numbers that predict a position. Good control of a spotlight is not evidence of experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
