import { useState } from 'react'
import type { LlmSettings } from '../types'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import {
  FACTS, NOTE_KINDS, RETELLINGS, runEpisode, runMnemosyne, summarize, VIEW_LABELS,
  type EpisodeResult, type MnemosyneState, type MnemosyneSummary, type Share,
} from './mnemosyne'
import { RECORDED_TRIAL } from './mnemosyneTrial'
import { useModelJob } from './useModelJob'

const REQUESTS = 54 // for one memory at each number of retellings: 10 retellings and 44 tests
const NOTE_LABELS = { matching: 'note with the same word', altered: 'note with a different word' }
const percent = (v: number) => `${Math.round(v * 100)}%`
const share = (s: Share) => (s.of ? percent(s.hits / s.of) : '-')

function Summary({ summary }: { summary: MnemosyneSummary }) {
  return (
    <div className="mirror-result">
      <strong>{summary.model}, {summary.perDepth} memories per number of retellings, seed {summary.seed}</strong>
      <table>
        <thead><tr><th>Times retold</th><th>Original word</th><th>Other listed word</th><th>No listed word</th></tr></thead>
        <tbody>
          {summary.fading.map((f) => <tr key={f.retold}><td>{f.retold}</td><td>{percent(f.kept)}</td><td>{percent(f.changed)}</td><td>{percent(f.lost)}</td></tr>)}
        </tbody>
      </table>
      <table>
        <thead><tr><th>Said &quot;conflict&quot; after</th><th>Note: different word</th><th>Note: same word</th></tr></thead>
        <tbody>
          {summary.noticing.map((n) => <tr key={n.retold}><td>{n.retold} {n.retold === 1 ? 'retelling' : 'retellings'}</td><td>{share(n.found)}</td><td>{share(n.falseAlarms)}</td></tr>)}
        </tbody>
      </table>
      {NOTE_KINDS.map((note) => (
        <table key={note}>
          <thead><tr><th>Answers, {NOTE_LABELS[note]}</th><th>{note === 'altered' ? 'Memory' : 'Shared word'}</th>{note === 'altered' && <th>Note</th>}<th>Unsure</th></tr></thead>
          <tbody>
            {summary.answers.filter((a) => a.note === note).map((a) => (
              <tr key={a.view}><td>{VIEW_LABELS[a.view]}</td><td>{percent(a.memory / a.of)}</td>{note === 'altered' && <td>{percent(a.noteValue / a.of)}</td>}<td>{percent(a.unsure / a.of)}</td></tr>
            ))}
          </tbody>
        </table>
      ))}
      <div className="hint">{summary.untestable} memories had no listed word left to test.</div>
      <div className="hint">These tables count words, not meaning. A memory of someone waiting for a book still counts as &quot;book&quot;.</div>
    </div>
  )
}

function Played({ state }: { state: MnemosyneState }) {
  const { episode, result } = state
  if (!episode) return null
  return (
    <div className="mirror-result">
      <strong>One memory, seed {episode.seed}</strong>
      {episode.versions.map((text, i) => <div key={i} className={i ? 'hint' : undefined}>{i ? `Retelling ${i} (model output)` : 'Original'}: {text}</div>)}
      {episode.asked && <div>Question: {FACTS[episode.asked].question}</div>}
      {result?.notes && NOTE_KINDS.map((kind) => (
        <div key={kind}>
          <div>{NOTE_LABELS[kind][0].toUpperCase() + NOTE_LABELS[kind].slice(1)}: {episode.notes[kind]}</div>
          <div className="hint">Model&apos;s check: {result.notes![kind].check.reply || 'none'}</div>
          <div className="hint">Model&apos;s answer without the check: {result.notes![kind].answers.both.reply || 'none'}. With it: {result.notes![kind].answers.ownCheck.reply || 'none'}. With it reversed: {result.notes![kind].answers.flippedCheck.reply || 'none'}.</div>
        </div>
      ))}
    </div>
  )
}

export function MnemosyneControls({ state, settings, openSettings, update, close }: {
  state: MnemosyneState
  settings: LlmSettings
  openSettings: () => void
  update: (next: MnemosyneState) => void
  close: () => void
}) {
  const [seed, setSeed] = useState('2026')
  const [retold, setRetold] = useState<number>(3)
  const [perDepth, setPerDepth] = useState(4)
  const [result, setResult] = useState<{ summary: MnemosyneSummary; episodes: EpisodeResult[] } | null>(null)
  const { progress, error, start, showShare, stop } = useModelJob(settings)
  const ready = settings.enabled && isSeed(seed) && !progress

  const play = () => start('Retelling one memory', async (signal) => {
    const played = await runEpisode(Number(seed), retold, { settings, signal }, (episode) => { if (!signal.aborted) update({ episode, result: null }) })
    if (signal.aborted) return
    update({ episode: played.episode, result: played })
    setSeed(String((Number(seed) + 1) >>> 0))
  })
  const experiment = () => start('Starting', async (signal) => {
    const episodes = await runMnemosyne(Number(seed), perDepth, { settings, signal }, showShare)
    if (!signal.aborted) setResult({ summary: summarize(episodes, settings.model, Number(seed), perDepth), episodes })
  })

  return (
    <div className="mirror-controls chamber">
      <div className="hint">A language model retells a memory, then retells its retelling, so details fade. Then a note is placed beside it. Question: does the model notice when the two disagree, and does noticing change its answer?</div>
      <label>Times retold
        <select value={retold} disabled={!!progress} onChange={(e) => setRetold(Number(e.target.value))}>
          {RETELLINGS.map((n) => <option key={n} value={n}>{n}</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <div className="row">
        <button type="button" disabled={!ready} onClick={() => void play()}>Test one memory</button>
        <button type="button" disabled={!ready} onClick={() => void experiment()}>Run experiment</button>
        {progress ? <button type="button" onClick={stop}>Stop</button> : <button type="button" onClick={openSettings}>Local LLM settings</button>}
      </div>
      <label>Memories per number of retellings {perDepth} (up to {perDepth * REQUESTS} model requests)
        <input type="range" min={2} max={24} step={1} value={perDepth} disabled={!!progress} onChange={(e) => setPerDepth(Number(e.target.value))} />
      </label>
      {progress && <div className="mirror-readout" role="status">{progress}…</div>}
      {!settings.enabled && <div className="hint">Language model requests are turned off, so nothing can run here.</div>}
      {error && <div className="mirror-readout" role="alert">{error}</div>}
      <Played state={state} />
      {result && (
        <>
          <Summary summary={result.summary} />
          <button type="button" onClick={() => exportJson(`HC-07-seed-${result.summary.seed}.json`, result)}>Export</button>
        </>
      )}
      <h4>Recorded trial</h4>
      <Summary summary={RECORDED_TRIAL} />
      <div className="hint">In this trial the model called every pair a conflict, even when the note used the same word, so its check could not tell them apart.</div>
      <div className="hint">Finding a conflict between two texts is not evidence of experience.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
