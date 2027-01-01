import { useState } from 'react'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import { BLOCK, BLOCKS, PAIRS, runEarFamily, type EarRun, type Selector, type WorldKind } from './ear'

const LABEL: Record<Selector, string> = {
  resource: 'Resource competition', fixed: 'Fixed wiring', blind: 'Random pair',
  'blind-yoked': 'Random, matched changes', 'pair-ucb': 'Ordinary pair UCB',
  'channel-ucb': 'Ordinary channel UCB', shuffled: 'Shuffled credit', frozen: 'Frozen selection',
  oracle: 'Privileged oracle',
}
export const RECORDED_SWITCH_NET: Record<Selector, number> = { resource: .533, 'blind-yoked': .460, fixed: .484, 'pair-ucb': .674, 'channel-ucb': .655, shuffled: .458, frozen: .484, blind: .454, oracle: .907 }
const WORLDS: Record<WorldKind, string> = {
  switch: 'Hidden signal change', stationary: 'Stationary / sham change', uninformative: 'No informative pair',
}
const pct = (n: number) => `${(100 * n).toFixed(1)}%`

function EarChart({ runs }: { runs: EarRun[] }) {
  const chosen = ['resource', 'blind-yoked', 'pair-ucb', 'channel-ucb'] as const
  const colors = ['#d9a542', '#8b95a1', '#338ced', '#00a888']
  const x = (block: number) => 25 + block / (BLOCKS - 1) * 285
  const y = (value: number) => 120 - 110 * value
  return (
    <div>
      <svg viewBox="0 0 330 135" className="vision-chart" role="img" aria-label="Block hit rates for competing sensory selectors; shaded line marks hidden boundary">
        {[0, .5, 1].map(n => <g key={n}>
          <line x1="25" x2="310" y1={y(n)} y2={y(n)} stroke="#43515d" />
          <text x="0" y={y(n) + 4} fill="currentColor" fontSize="9">{pct(n)}</text>
        </g>)}
        <line x1={x(runs[0].summary.boundary)} x2={x(runs[0].summary.boundary)} y1="8" y2="120" stroke="#aab7c2" strokeDasharray="3 3" />
        {chosen.map((selector, i) => {
          const blocks = runs.find(r => r.summary.selector === selector)!.blocks
          const points = blocks.filter((_, block) => block % 5 === 4).map((r) =>
            `${x(r.block)},${y(blocks.slice(r.block - 4, r.block + 1).reduce((n, b) => n + b.hits, 0) / (5 * BLOCK))}`)
          return <polyline key={selector} points={points.join(' ')} fill="none" stroke={colors[i]} strokeWidth="1.5" />
        })}
      </svg>
      <div className="legend">{chosen.map((selector, i) => <span key={selector}><i style={{ borderTop: `2px solid ${colors[i]}` }} />{LABEL[selector]}</span>)}</div>
      <div className="hint">Five-block mean accuracy. Dashed line marks the hidden boundary (not told to active policies).</div>
    </div>
  )
}

export function EarControls({ close }: { close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const [world, setWorld] = useState<WorldKind>('switch')
  const [runs, setRuns] = useState<EarRun[] | null>(null)
  const result = runs?.[0].summary
  return (
    <div className="mirror-controls chamber">
      <div className="hint">Two of twelve channels jointly predict a binary answer. The controller can read only two per trial. Each acquisition lasts 64 trials; changing pairs costs reward. Can the controller find useful signals and recover when they change?</div>
      <label>World
        <select value={world} onChange={e => { setWorld(e.target.value as WorldKind); setRuns(null) }}>
          {Object.entries(WORLDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={value => { setSeed(value); setRuns(null) }} />
      <div className="row">
        <button type="button" disabled={!isSeed(seed)} onClick={() => setRuns(runEarFamily(Number(seed), world))}>Run paired trial</button>
        {runs && <button type="button" onClick={() => exportJson(`HC-21-${result!.world}-${result!.seed}.json`, { protocol: 'HC-21-v1', runs })}>Export trial</button>}
      </div>
      {runs && result && <div className="mirror-result" role="status">
        <strong>Fresh paired trial: seed {result.seed}; {WORLDS[result.world]}</strong>
        <div className="hint">Boundary block {result.boundary}. {result.world === 'uninformative' ? 'No informative channels.' :
          `Useful pair ${PAIRS[result.before].map(n => n + 1).join(' + ')}${result.world === 'switch' ? ` → ${PAIRS[result.after].map(n => n + 1).join(' + ')}` : ' (unchanged)'}.`}</div>
        <EarChart runs={runs} />
        <table>
          <thead><tr><th>Selector</th><th>Accuracy before/after</th><th>Net after</th><th>Useful pair after</th></tr></thead>
          <tbody>{runs.map(({ summary: s }) => <tr key={s.selector}><td>{LABEL[s.selector]}</td>
            <td>{pct(s.preAccuracy)} / {pct(s.postAccuracy)}</td><td>{s.postNet.toFixed(3)}</td><td>{pct(s.postOccupancy)}</td></tr>)}</tbody>
        </table>
      </div>}
      <div className="mirror-result">
        <strong>Recorded trial: 100 held-out seeds, switch world, net reward per trial after change</strong>
        <table><tbody>{(Object.keys(RECORDED_SWITCH_NET) as Selector[]).map(selector =>
          <tr key={selector}><td>{LABEL[selector]}</td><td>{RECORDED_SWITCH_NET[selector].toFixed(3)}</td></tr>)}</tbody></table>
        <div className="hint">Resource competition beat blind random changes at exactly matched cost, but ordinary selectors did substantially better. All uninformative conditions guessed at chance. This is adaptive selection of a fixed menu of channels, not a new physical sense.</div>
      </div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
