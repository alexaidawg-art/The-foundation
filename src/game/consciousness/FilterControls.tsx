import { useState } from 'react'
import { isSeed, SeedInput } from './ChamberExperiments'
import { EXTRAS, GATES, KINDS, type Gate, type Kind } from './filter'
import { createLiveFilter, PACES, setGate, type LiveFilter } from './filterLive'
import { RECORDED_FILTER } from './filterTrial'
import { COMPANIES, COMPANY_LABELS, KEEPER_LABELS, KEEPERS } from './gatekeeper'
import { RECORDED_GATE } from './gatekeeperTrial'
import { HUNCH_LABELS } from './hunch'
import { RECORDED_FOLLOW_UP, RECORDED_HUNCH } from './hunchTrial'

/** The table leaves out the neutral company, to fit a phone. */
const SHOWN = COMPANIES.filter((c) => c !== 'neutral')
const KIND_LABELS: Record<Kind, string> = { truthful: 'Truthful', phantom: 'Phantoms: stick to a made-up place', static: 'Static: a new made-up place every moment' }
const GATE_LABELS: Record<Gate, string> = { open: 'Open: all count the same', trust: 'Trust: counts by past success', swapped: 'Swapped: trust given to the wrong ones', genuine: 'Made-up reports left out by hand' }

export function FilterControls({ state, update, close }: { state: LiveFilter; update: (next: LiveFilter) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const { mind } = state
  const restart = (extra: number, kind: Kind) => update(createLiveFilter(isSeed(seed) ? Number(seed) : 2026, extra, kind, mind.gate, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">The creature of HC-19, in company. Extra processes also tell it where food and water are. Some report what is there, others make it up. Is a crowd harmful in itself, or only without a filter?</div>
      <label>Filter (changes at once)
        <select value={mind.gate} onChange={(e) => update(setGate(state, e.target.value as Gate))}>
          {GATES.map((g) => <option key={g} value={g}>{GATE_LABELS[g]}</option>)}
        </select>
      </label>
      <label>Extra processes (starts a new life)
        <select value={mind.extra} onChange={(e) => restart(Number(e.target.value), mind.kind)}>
          {EXTRAS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <label>What they report (starts a new life)
        <select value={mind.kind} onChange={(e) => restart(mind.extra, e.target.value as Kind)}>
          {KINDS.map((k) => <option key={k} value={k}>{KIND_LABELS[k]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {PACES.map((v) => <option key={v} value={v}>{v.toLocaleString('en')} moments per second</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <button type="button" onClick={() => restart(mind.extra, mind.kind)}>Start over with this seed</button>
      <div className="mirror-result">
        <strong>Recorded trial, 40 seeds: score by extra processes</strong>
        <table>
          <thead><tr><th>Company and filter</th>{EXTRAS.map((n) => <th key={n}>{n}</th>)}</tr></thead>
          <tbody>{RECORDED_FILTER.scores.map((r) => <tr key={r.label}><td>{r.label}</td>{r.worth.map((v, i) => <td key={i}>{v === null ? '' : v.toFixed(2)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="mirror-result">
        <strong>Best-valued move points to something truly there, 20 phantoms</strong>
        <table><tbody>{RECORDED_FILTER.followed.map((r) => <tr key={r.label}><td>{r.label}</td><td>{Math.round(r.share * 100)}%</td></tr>)}</tbody></table>
      </div>
      <div className="hint">The crowd was not the problem: truthful company raised the score. Made-up reports halved it, and trust earned by checking brought all of it back. Trust given to the wrong processes did not. When a trained creature lost its filter, its score fell by more than half and its choices pointed to real things less often.</div>
      <div className="mirror-result">
        <strong>Second trial, 40 seeds: a filter that can say it does not know, and a learned one</strong>
        <table>
          <thead><tr><th>Filter</th>{SHOWN.map((c) => <th key={c}>{COMPANY_LABELS[c]}</th>)}</tr></thead>
          <tbody>{KEEPERS.map((k) => <tr key={k}><td>{KEEPER_LABELS[k]}</td>{SHOWN.map((c) => <td key={c}>{RECORDED_GATE[k][c]?.toFixed(2) ?? ''}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="hint">Twenty extra processes. Matched ones make things up, but only when a truthful one would report. The choir agrees on one made-up place. Saying "I don't know" helped alone and in truthful company, and did harm among phantoms and the choir. Why phantoms helped the first filter a little is open. A filter learned only from what the body found repaired most of the damage, and the choir did not fool it. The creature in this chamber is the one from the first trial.</div>
      <div className="mirror-result">
        <strong>Third trial, 80 seeds: a hunch while nothing is known</strong>
        {[RECORDED_HUNCH, RECORDED_FOLLOW_UP].map((rows, n) => <table key={n}>
          <thead><tr><th>{n ? 'Follow-up, 80 other seeds' : 'Hunch'}</th><th>Moments to first find</th><th>Score</th></tr></thead>
          <tbody>{rows.map((r) => <tr key={r.hunch}><td>{HUNCH_LABELS[r.hunch]}</td><td>{r.wait.toFixed(1)}</td><td>{r.worth.toFixed(2)}</td></tr>)}</tbody>
        </table>)}
      </div>
      <div className="hint">Here the creature forgets its finds in a new room. Heading for one made-up place found something sooner than having no hunch, and sooner than random moves. It took a direction, and keeping to it. Heading for what it had not seen yet was better still, most of all with an up-to-date record. In the follow-up, a hunch worked best when it was kept for moments in which neither food nor water was known. Whether this is why phantoms helped is open.</div>
      <div className="hint">A toy, not a model of any drug or illness. Scores for finding food say nothing about presence or experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
