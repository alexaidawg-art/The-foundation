import { useEffect, useRef, useState } from 'react'
import type { ConsciousnessSnapshot } from '../types'
import { GROUP_COLORS } from '../render/renderer'
import { visionExperiment, type Estimate, type StatueState, type VisionResult } from './statue'
import { createLiveTree, repeatMaze, testLive, trainLive, TRAINING, type LiveTree, type MazeRates } from './tree'

const MAX_SEED = 0xffffffff
export const isSeed = (text: string) => /^\d+$/.test(text) && Number(text) <= MAX_SEED
const percent = (v: number) => `${(v * 100).toFixed(1)}%`

export function exportJson(name: string, data: unknown): void {
  const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function SeedInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  return (
    <label className="mirror-seed">Experiment seed
      <input type="number" min={0} max={MAX_SEED} step={1} value={value} onChange={(e) => onChange(e.target.value)} />
    </label>
  )
}

export function SeenGrid({ grid }: { grid: NonNullable<ConsciousnessSnapshot['grid']> }) {
  return (
    <svg className="seen" viewBox={`0 0 ${grid.size} ${grid.size}`} role="img" aria-label="What the statue sees, colored by the groups it found">
      {grid.light.map((v, i) => v > 0 && (
        <rect key={i} x={i % grid.size} y={Math.floor(i / grid.size)} width={0.92} height={0.92}
          fill={GROUP_COLORS[Math.max(0, grid.groups[i]) % GROUP_COLORS.length]} opacity={0.35 + 0.65 * Math.min(1, v)} />
      ))}
    </svg>
  )
}

const SERIES = [
  { key: 'rhythm', name: 'Rhythm', color: '#338ced', dash: undefined },
  { key: 'steady', name: 'Same wiring, steady signals', color: '#e76624', dash: undefined },
  { key: 'direct', name: 'Reading the light directly', color: '#00a888', dash: undefined },
  { key: 'scrambled', name: 'Scrambled timing', color: '#8b95a1', dash: '4 3' },
] as const

const at = (r: VisionResult, key: (typeof SERIES)[number]['key'], i: number): Estimate => {
  const v = r[key]
  return Array.isArray(v) ? v[i] : v
}

function VisionChart({ result }: { result: VisionResult }) {
  const [hover, setHover] = useState<number | null>(null)
  const w = 340
  const h = 170
  const low = 0.4
  const x = (i: number) => 34 + (i * (w - 48)) / (result.frequencies.length - 1)
  const y = (v: number) => 10 + ((1 - v) / (1 - low)) * (h - 42)
  const pick = (e: React.PointerEvent<SVGSVGElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    const i = Math.round((((e.clientX - box.left) / box.width) * w - 34) / ((w - 48) / (result.frequencies.length - 1)))
    setHover(Math.max(0, Math.min(result.frequencies.length - 1, i)))
  }
  return (
    <div>
      <div className="hint">Separating two overlapping shapes: 1.0 is perfect, 0.5 is guessing</div>
      <svg className="vision-chart" viewBox={`0 0 ${w} ${h}`} role="img" aria-label="Separation score by rhythm frequency, also listed in the table below"
        onPointerMove={pick} onPointerDown={pick} onPointerLeave={() => setHover(null)}>
        {[0.5, 0.75, 1].map((v) => (
          <g key={v}>
            <line x1={34} x2={w - 14} y1={y(v)} y2={y(v)} stroke="#2a333e" />
            <text x={28} y={y(v) + 4} textAnchor="end">{v.toFixed(2)}</text>
          </g>
        ))}
        {result.frequencies.map((f, i) => <text key={f} x={x(i)} y={h - 18} textAnchor="middle">{f}</text>)}
        <text x={(w + 20) / 2} y={h - 4} textAnchor="middle">Rhythm tested (Hz, spacing not to scale)</text>
        {hover !== null && <line x1={x(hover)} x2={x(hover)} y1={8} y2={h - 32} stroke="#5a6673" />}
        {SERIES.map((s) => (
          <polyline key={s.key} fill="none" stroke={s.color} strokeWidth={2} strokeDasharray={s.dash}
            points={result.frequencies.map((_, i) => `${x(i)},${y(at(result, s.key, i).mean)}`).join(' ')} />
        ))}
        {result.frequencies.map((f, i) => {
          const e = result.rhythm[i]
          return (
            <g key={f}>
              <line x1={x(i)} x2={x(i)} y1={y(e.mean + e.margin)} y2={y(e.mean - e.margin)} stroke="#338ced" />
              <circle cx={x(i)} cy={y(e.mean)} r={4} fill="#338ced" stroke="#0b0f14" strokeWidth={2} />
            </g>
          )
        })}
      </svg>
      <div className="legend">
        {SERIES.map((s) => <span key={s.key}><i style={{ borderTop: `2px ${s.dash ? 'dashed' : 'solid'} ${s.color}` }} />{s.name}{hover !== null && ` ${at(result, s.key, hover).mean.toFixed(2)}`}</span>)}
      </div>
      <details>
        <summary>Table</summary>
        <table>
          <thead><tr><th>Hz</th><th>Rhythm</th><th>Scrambled</th></tr></thead>
          <tbody>
            {result.frequencies.map((f, i) => (
              <tr key={f}><td>{f}</td><td>{result.rhythm[i].mean.toFixed(3)} ± {result.rhythm[i].margin.toFixed(3)}</td><td>{result.scrambled[i].mean.toFixed(3)}</td></tr>
            ))}
            <tr><td colSpan={2}>Same wiring, steady signals</td><td>{result.steady.mean.toFixed(3)}</td></tr>
            <tr><td colSpan={2}>Reading the light directly</td><td>{result.direct.mean.toFixed(3)}</td></tr>
          </tbody>
        </table>
      </details>
    </div>
  )
}

export function StatueControls({ state, grid, update, close }: {
  state: StatueState
  grid: NonNullable<ConsciousnessSnapshot['grid']>
  update: (change: Partial<StatueState>) => void
  close: () => void
}) {
  const [seed, setSeed] = useState('2026')
  const [progress, setProgress] = useState<number | null>(null)
  const [result, setResult] = useState<VisionResult | null>(null)
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])

  function start(): void {
    const work = visionExperiment(Number(seed), 20, state.delay)
    setResult(null)
    setProgress(0)
    const slice = () => {
      const until = performance.now() + 12
      let step = work.next()
      while (!step.done && performance.now() < until) step = work.next()
      if (step.done) {
        setResult(step.value)
        setProgress(null)
      } else {
        setProgress(step.value)
        timer.current = window.setTimeout(slice, 0)
      }
    }
    slice()
  }

  return (
    <div className="mirror-controls chamber">
      <SeenGrid grid={grid} />
      <div className="row">
        <button type="button" onClick={() => update({ card: !state.card })}>{state.card ? 'Look at the room' : 'Show test picture'}</button>
        <button type="button" onClick={() => update({ covered: !state.covered })}>{state.covered ? 'Uncover eyes' : 'Cover eyes'}</button>
      </div>
      <label>Rhythm {state.frequency} Hz
        <input type="range" min={4} max={80} step={1} value={state.frequency} onChange={(e) => update({ frequency: Number(e.target.value) })} />
      </label>
      <label>Wiring delay {Math.round(state.delay * 1000)} ms
        <input type="range" min={0} max={12} step={1} value={Math.round(state.delay * 1000)} disabled={progress !== null}
          onChange={(e) => update({ delay: Number(e.target.value) / 1000 })} />
      </label>
      <div className="hint">Question: does any rhythm help separate two shapes, and is one frequency special? Change the delay and run again to see whether the best frequency moves.</div>
      <SeedInput value={seed} onChange={setSeed} />
      <div className="row">
        <button type="button" disabled={!isSeed(seed) || progress !== null} onClick={start}>
          {progress === null ? 'Run vision experiment' : `Running ${Math.round(progress * 100)}%`}
        </button>
        {result && <button type="button" onClick={() => exportJson(`HC-01-seed-${result.seed}.json`, result)}>Export</button>}
      </div>
      {result && (
        <div className="mirror-result" role="status">
          <strong>{result.pictures} pictures, delay {Math.round(result.delay * 1000)} ms, seed {result.seed}</strong>
          <VisionChart result={result} />
        </div>
      )}
      <div className="hint">Seeing better or worse is not a measure of subjective experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}

export function TreeControls({ state, update, close }: { state: LiveTree; update: (next: LiveTree) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const [trees, setTrees] = useState(26)
  const [fanSide, setFanSide] = useState<'opposite' | 'same'>('opposite')
  const [result, setResult] = useState<MazeRates | null>(null)
  return (
    <div className="mirror-controls chamber">
      <div className="hint">A fan shows where light will appear. After about {TRAINING} trainings, run the fan alone: does the tree grow toward it?</div>
      <div className="row">
        <button type="button" onClick={() => update(trainLive(state))}>Train once</button>
        <button type="button" disabled={!state.tree.session} onClick={() => update(testLive(state))}>Fan-only test</button>
        <button type="button" onClick={() => update(createLiveTree(!state.canLearn))}>{state.canLearn ? 'Swap for a tree that cannot learn' : 'Swap for a tree that can learn'}</button>
      </div>
      <div className="hint">Question: can this experiment tell a tree that learns from one that does not? Each repeat grows new groups of trees.</div>
      <label>Trees per group {trees}
        <input type="range" min={10} max={100} step={2} value={trees} onChange={(e) => setTrees(Number(e.target.value))} />
      </label>
      <label>Test fan position
        <select value={fanSide} onChange={(e) => setFanSide(e.target.value as 'opposite' | 'same')}>
          <option value="opposite">Opposite the last light</option>
          <option value="same">Same side as the last light</option>
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <div className="row">
        <button type="button" disabled={!isSeed(seed)} onClick={() => setResult(repeatMaze(trees, fanSide, Number(seed)))}>Repeat experiment 1,000 times</button>
        {result && <button type="button" onClick={() => exportJson(`HC-04-seed-${result.seed}.json`, result)}>Export</button>}
      </div>
      {result && (
        <div className="mirror-result" role="status">
          <strong>How often &quot;it learned&quot; was announced (p &lt; 0.05)</strong>
          <div className="hint">{result.trees} trees per group, test fan {result.fanSide === 'same' ? 'on the same side as' : 'opposite'} the last light, seed {result.seed}</div>
          <table>
            <thead><tr><th>Compared with</th><th>Can learn</th><th>Cannot learn (false alarm)</th></tr></thead>
            <tbody>
              <tr><td>A coin flip</td><td>{percent(result.learnerVsCoin)}</td><td>{percent(result.reflexVsCoin)}</td></tr>
              <tr><td>Trees trained with a random fan</td><td>{percent(result.learnerVsGroup)}</td><td>{percent(result.reflexVsGroup)}</td></tr>
            </tbody>
          </table>
        </div>
      )}
      <div className="hint">These are simulated trees with chosen settings. The result is about the test, not about real peas or experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
