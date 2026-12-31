import { useState } from 'react'
import {
  blankExperiment, createLiveBlank, LEARNED, LIFE, SPEEDS, summarizeBlank, TEST, TWIN_LABELS, wiringByTurn,
  type BlankResult, type BlankRow, type LiveBlank, type Twin,
} from './blank'
import { ARM_LABELS } from './blankSignal'
import { HIDDEN_LABELS } from './blankHidden'
import { LESION_LABELS as RECALL_LESIONS, RECALL_LABELS, type RecallLesion } from './blankRecall'
import { RECORDED_LESIONS, RECORDED_RECALL, RECORDED_SCALE, RECORDED_HIDDEN, RECORDED_LIVES, RECORDED_SIGNAL } from './blankTrial'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import { useSlicedWork } from './useSlicedWork'

const LESION_LABELS = { none: '', memory: ', memory removed halfway', drive: ', drive removed halfway' }
const TURNS = ['the right way', 'a quarter turn off', 'backwards', 'three quarter turns off', 'nowhere (dead output)']

const named = (rows: BlankRow[]) => rows.map((r) => ({ ...r, name: TWIN_LABELS[r.twin] + LESION_LABELS[r.lesion] }))

function Lives({ title, rows }: { title: string; rows: { name: string; learned: number; lives: number; meals: number }[] }) {
  return (
    <div className="mirror-result">
      <strong>{title}</strong>
      <table>
        <thead><tr><th>Version</th><th>Learned</th><th>Meals</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.name}><td>{r.name}</td><td>{r.learned} of {r.lives}</td><td>{r.meals.toFixed(1)}</td></tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function BlankControls({ state, update, close }: { state: LiveBlank; update: (next: LiveBlank) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const [seeds, setSeeds] = useState(3)
  const { progress, result, start } = useSlicedWork<BlankResult[]>()
  const wiring = wiringByTurn(state.net)
  const restart = (twin: Twin) => update(createLiveBlank(isSeed(seed) ? Number(seed) : 2026, twin, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">This network can sense where food is, but nothing connects it to its body. Connections sprout at random. Question: can hunger, and memories recorded from another network, decide which ones last?</div>
      <label>Living in the chamber
        <select value={state.net.twin} onChange={(e) => restart(e.target.value as Twin)}>
          {(Object.keys(TWIN_LABELS) as Twin[]).map((t) => <option key={t} value={t}>{TWIN_LABELS[t]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {SPEEDS.map((v) => <option key={v} value={v}>{v} moments per second</option>)}
        </select>
      </label>
      <table>
        <thead><tr><th>Output wiring moves the body</th><th>Strength</th></tr></thead>
        <tbody>{TURNS.map((name, i) => <tr key={name}><td>{name}</td><td>{wiring[i].toFixed(1)}</td></tr>)}</tbody>
      </table>
      <SeedInput value={seed} onChange={setSeed} />
      <label>Networks per version {seeds}
        <input type="range" min={1} max={20} step={1} value={seeds} disabled={progress !== null} onChange={(e) => setSeeds(Number(e.target.value))} />
      </label>
      <div className="row">
        <button type="button" onClick={() => restart(state.net.twin)}>Start over with this seed</button>
        <button type="button" disabled={!isSeed(seed) || progress !== null} onClick={() => start(blankExperiment(Number(seed), seeds))}>
          {progress === null ? 'Run experiment' : `Running ${Math.round(progress * 100)}%`}
        </button>
        {result && <button type="button" onClick={() => exportJson(`HC-15-seed-${result[0].seed}.json`, result)}>Export</button>}
      </div>
      {result && <Lives title={`This run, from seed ${result[0].seed}`} rows={named(summarizeBlank(result))} />}
      <div className="mirror-result">
        <strong>Fifth trial: holding a cue while standing still, by network size</strong>
        <table>
          <thead><tr><th>Cells</th><th>After 2 dark moments</th><th>After 20</th><th>Links cut</th><th>Never dark</th></tr></thead>
          <tbody>
            {RECORDED_SCALE.map((r) => <tr key={r.cells}><td>{r.cells.toLocaleString('en')}</td><td>{r.delays[1].toFixed(2)}</td><td>{r.delays[4].toFixed(2)}</td><td>{r.cut.toFixed(2)}</td><td>{r.lit.toFixed(2)}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="hint">In the fifth trial the body could not move until the wait was over. The cue survived, just as weakly after 20 dark moments as after 2. Larger networks did worse, also when nothing was hidden, so under these growth rules more cells did not help. Shown a second cue, 24-cell networks followed the first one slightly more often.</div>
      <div className="mirror-result">
        <strong>Fourth trial, seeds 6001 to 6100: growing its own memory</strong>
        <table>
          <thead><tr><th>Version</th><th>Held a direction</th><th>Score</th></tr></thead>
          <tbody>
            {RECORDED_RECALL.map((r) => <tr key={r.arm}><td>{RECALL_LABELS[r.arm]}</td><td>{r.held} of {r.lives}</td><td>{Math.max(0, r.score).toFixed(2)}</td></tr>)}
            {(Object.keys(RECALL_LESIONS) as RecallLesion[]).filter((l) => l !== 'none').map((l) => <tr key={l}><td>Finished networks: {RECALL_LESIONS[l].toLowerCase()}</td><td /><td>{RECORDED_LESIONS[l].toFixed(2)}</td></tr>)}
          </tbody>
        </table>
      </div>
      <div className="hint">In the fourth trial nothing stored a memory. A cue showed which corridor had food, then it went dark. In 28 of 100 networks, links that had grown between their own cells kept the cue going until they arrived. Without those links none managed it. No network held more than two of the four directions, and drive made no detected difference. A score of 1 is perfect and always walking the same way gives 0.</div>
      <Lives title="Third trial, seeds 5001 to 5200: hidden food and its own records" rows={RECORDED_HIDDEN.map((r) => ({ ...r, name: HIDDEN_LABELS[r.arm] }))} />
      <div className="hint">In the third trial, food could be sensed for only 3 moments in every 20. Networks that could recall the last glimpse, and move that picture on with notes their own body had made, found hidden food. Networks given a wrong picture, a frozen one or none almost never did. How to use the notes was built in, not learned.</div>
      <Lives title="Recorded trial, seeds 1001 to 1040" rows={named(RECORDED_LIVES.trial)} />
      <Lives title="Recorded follow-up, seeds 2001 to 2040" rows={named(RECORDED_LIVES.followUp)} />
      <Lives title="Second trial, seeds 3001 to 3200: memories or just a signal?" rows={RECORDED_SIGNAL.filter((r) => r.setting === 'base').map((r) => ({ ...r, name: ARM_LABELS[r.arm] }))} />
      <div className="hint">In the second trial a plain &quot;that was closer&quot; signal, with no memories, did better than recorded memories. Hunger mattered a lot either way. It was tested in five new rooms, where moving at random eats about 2 meals.</div>
      <div className="hint">Each life has {LIFE.toLocaleString('en')} moments. &quot;Learned&quot; means at least {LEARNED} meals in {TEST} more moments with the wiring frozen; a network wired by hand gets about 80. The first two trials tested in the same room.</div>
      <div className="hint">Hunger here is a number and memory is a training signal. Learning to move is not evidence of will or experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
