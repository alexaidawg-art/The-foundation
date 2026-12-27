import { useEffect, useRef, useState } from 'react'
import type { LlmSettings } from '../types'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import {
  ARM_LABELS, ARMS, createObserverState, DELAYS, EVENTS, playEpisode, runObserver, summarize,
  type Arm, type EpisodeResult, type ObserverState, type ObserverSummary,
} from './observer'
import { RECORDED_TRIAL } from './observerTrial'

const REQUESTS = 21 // model requests per episode: 15 thoughts and 6 answers

const percent = (v: number) => `${Math.round(v * 100)}%`
const points = (v: number) => `${v > 0 ? '+' : ''}${Math.round(v * 100)}`

function Summary({ summary }: { summary: ObserverSummary }) {
  return (
    <div className="mirror-result">
      <strong>{summary.model}, {summary.perDelay} episodes per delay, seed {summary.seed}</strong>
      <div className="hint">Right answers, by how many events ago the key last moved. Guessing gives about 25%.</div>
      <table>
        <thead><tr><th>Inner text</th>{DELAYS.map((d) => <th key={d}>{d}</th>)}</tr></thead>
        <tbody>
          {ARMS.map((arm) => (
            <tr key={arm}><td>{ARM_LABELS[arm]}</td>{summary.accuracy[arm].map((v, i) => <td key={DELAYS[i]}>{percent(v)}</td>)}</tr>
          ))}
        </tbody>
      </table>
      <table>
        <thead><tr><th>Own thought compared with (delays 1 to 4)</th><th>Points</th></tr></thead>
        <tbody>
          {ARMS.filter((arm) => arm !== 'own').map((arm) => {
            const { mean, margin } = summary.ownMinus[arm as Exclude<Arm, 'own'>]
            return <tr key={arm}><td>{ARM_LABELS[arm]}</td><td>{points(mean)} ± {Math.round(margin * 100)}</td></tr>
          })}
        </tbody>
      </table>
      <div className="hint">Thoughts repeated word for word: {percent(summary.repeats.own)} with its own thought, {percent(summary.repeats.silent)} with nothing.</div>
    </div>
  )
}

export function ObserverControls({ state, settings, openSettings, update, close }: {
  state: ObserverState
  settings: LlmSettings
  openSettings: () => void
  update: (next: ObserverState) => void
  close: () => void
}) {
  const [seed, setSeed] = useState('2026')
  const [perDelay, setPerDelay] = useState(4)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [result, setResult] = useState<{ summary: ObserverSummary; episodes: EpisodeResult[] } | null>(null)
  const session = useRef<AbortController | null>(null)
  useEffect(() => () => session.current?.abort(), [])

  async function work(label: string, job: (signal: AbortSignal) => Promise<void>): Promise<void> {
    const controller = new AbortController()
    session.current = controller
    setError('')
    setProgress(label)
    try {
      await job(controller.signal)
    } catch {
      if (!controller.signal.aborted) setError(`${settings.model} did not answer at ${settings.endpoint}. Nothing was recorded.`)
    } finally {
      if (session.current === controller) {
        session.current = null
        setProgress('')
      }
    }
  }

  const play = () => work('Playing one episode', async (signal) => {
    await playEpisode(Number(seed), state.arm, { settings, signal }, (next) => { if (!signal.aborted) update(next) })
    setSeed(String((Number(seed) + 1) >>> 0))
  })
  const experiment = () => work('Starting', async (signal) => {
    const episodes = await runObserver(Number(seed), perDelay, { settings, signal }, (done, total) => setProgress(`${Math.round((done / total) * 100)}% done`))
    if (!signal.aborted) setResult({ summary: summarize(episodes, settings.model, Number(seed), perDelay), episodes })
  })
  const ready = settings.enabled && isSeed(seed) && !progress

  return (
    <div className="mirror-controls chamber">
      <div className="hint">A language model sees one event at a time and keeps only one line of inner text. Here a &quot;thought&quot; means one sentence it writes. Question: does its own last thought help it more than another text would?</div>
      <label>Inner text
        <select value={state.arm} disabled={!!progress} onChange={(e) => update(createObserverState(e.target.value as Arm))}>
          {ARMS.map((arm) => <option key={arm} value={arm}>{ARM_LABELS[arm]}</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <div className="row">
        <button type="button" disabled={!ready} onClick={() => void play()}>Play one episode</button>
        <button type="button" disabled={!ready} onClick={() => void experiment()}>Run experiment</button>
        {progress && <button type="button" onClick={() => session.current?.abort()}>Stop</button>}
        {!progress && <button type="button" onClick={openSettings}>Local LLM settings</button>}
      </div>
      <label>Episodes per delay {perDelay} ({perDelay * DELAYS.length * REQUESTS} model requests)
        <input type="range" min={2} max={24} step={1} value={perDelay} disabled={!!progress} onChange={(e) => setPerDelay(Number(e.target.value))} />
      </label>
      {progress && <div className="mirror-readout" role="status">{progress}…</div>}
      {!settings.enabled && <div className="hint">Language model requests are turned off, so nothing can run here. The recorded trial is below.</div>}
      {error && <div className="mirror-readout" role="alert">{error}</div>}

      {state.episode && (
        <div className="mirror-result">
          <strong>Episode, seed {state.episode.seed}</strong>
          {state.episode.events.slice(0, state.step).map((event, i) => (
            <div key={i}>
              <div>{i + 1}. {event}</div>
              {state.thoughts[i] && <div className="hint">Model output: {state.thoughts[i]}</div>}
            </div>
          ))}
          {state.step === EVENTS && <div className="hint">Inner text at the question: {state.inner || 'none'}</div>}
          {state.result && <div>Model&apos;s answer: {state.result.reply || 'none'}. The key is in the {state.episode.answer} box.</div>}
        </div>
      )}

      {result && (
        <>
          <Summary summary={result.summary} />
          <button type="button" onClick={() => exportJson(`HC-09-seed-${result.summary.seed}.json`, result)}>Export</button>
        </>
      )}
      {RECORDED_TRIAL && <><h4>Recorded trial</h4><Summary summary={RECORDED_TRIAL} /></>}
      <div className="hint">Doing better with its own text would show that a feedback loop carries information. It would not show experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
