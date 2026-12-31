import { useState } from 'react'
import { isSeed, SeedInput } from './ChamberExperiments'
import { MODE_LABELS, MODES, PROCESS_LABELS, PROCESSES, type Mode } from './chorus'
import { createLiveChorus, LIFE_SPEEDS, switchProcess, type LiveChorus } from './chorusLive'
import { RECORDED_CHORUS } from './chorusTrial'

export function ChorusControls({ state, update, close }: { state: LiveChorus; update: (next: LiveChorus) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const { creature } = state.life
  const restart = (mode: Mode) => update(createLiveChorus(isSeed(seed) ? Number(seed) : 2026, mode, creature.on, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">A small creature looks for food and water and avoids a gust. Up to five processes report to it. Does something change when enough of them report at once? The buttons cut off reports only: without its own report, sight still feeds working memory. And what is left when the reports are cut off?</div>
      <div className="row">
        {PROCESSES.map((p, i) => (
          <button key={p} type="button" aria-pressed={creature.on[i]} onClick={() => { switchProcess(state, i); update({ ...state }) }}>
            {PROCESS_LABELS[p]}: {creature.on[i] ? 'on' : 'off'}
          </button>
        ))}
      </div>
      <label>Timing (starts a new life)
        <select value={creature.mode} onChange={(e) => restart(e.target.value as Mode)}>
          {MODES.map((m) => <option key={m} value={m}>{MODE_LABELS[m]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {LIFE_SPEEDS.map((v) => <option key={v} value={v}>{v.toLocaleString('en')} moments per second</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <button type="button" onClick={() => restart(creature.mode)}>Start over with this seed</button>
      <div className="mirror-result">
        <strong>Recorded trial, 40 seeds: how many kinds of report</strong>
        <table>
          <thead><tr><th>Reports</th>{RECORDED_CHORUS.number.map((_, n) => <th key={n}>{n}</th>)}</tr></thead>
          <tbody><tr><td>Score</td>{RECORDED_CHORUS.number.map((v, n) => <td key={n}>{v.toFixed(2)}</td>)}</tr></tbody>
        </table>
      </div>
      <div className="mirror-result">
        <strong>All five, timed differently</strong>
        <table><tbody>{MODES.map((m) => <tr key={m}><td>{MODE_LABELS[m]}</td><td>{RECORDED_CHORUS.modes[m].toFixed(2)}</td></tr>)}</tbody></table>
      </div>
      <div className="mirror-result">
        <strong>Reports cut off, habit only</strong>
        <table>
          <thead><tr><th>Practice</th><th>Practiced room</th><th>New room</th></tr></thead>
          <tbody>
            {RECORDED_CHORUS.habit.map((r) => <tr key={r.practice}><td>{r.practice.toLocaleString('en')} moments</td><td>{r.home.toFixed(2)}</td><td>{r.away.toFixed(2)}</td></tr>)}
            <tr><td>Nothing cut off</td><td>{RECORDED_CHORUS.whole[0].toFixed(2)}</td><td>{RECORDED_CHORUS.whole[1].toFixed(2)}</td></tr>
          </tbody>
        </table>
      </div>
      <div className="hint">Score: needs met, minus gusts, per 100 moments. A simple player who knows everything gets about 3.1. There was no jump at five: each added report brought less than the one before. Reporting one after another beat a common beat, and sharing did not help. Habit kept about 78% of the improvement at home, and about 5% in a new room.</div>
      <div className="hint">These are scores for finding food. They say nothing about presence or experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
