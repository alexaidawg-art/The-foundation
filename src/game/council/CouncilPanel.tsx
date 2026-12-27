import { useEffect, useRef, useState } from 'react'
import type { LlmSettings } from '../types'
import {
  appendRecord, COUNCIL_PROTOCOL, deliberate, execute, MEMBERS, nextRun, NO_PROPOSAL, playerScore, pooled, restoreRecords, score, seedFor,
  type CouncilRecord, type Motion, type Selection,
} from './council'
import { describeCommand, EXPERIMENT_IDS, EXPERIMENTS, type Command, type ExperimentId } from './experiments'

const RECORDS_KEY = 'foundation-council-v1'
const UNUSED_KEY = 'foundation-council-unused'
/** Sessions that ended without a recorded run, kept so that failures are not hidden. */
interface Unused { noProposal: number; stopped: number; discarded: number }

function loadUnused(): Unused {
  const count = (v: unknown) => (Number.isInteger(v) && (v as number) >= 0 ? (v as number) : 0)
  try {
    const raw = JSON.parse(localStorage.getItem(UNUSED_KEY) ?? '{}') as Partial<Unused> | null
    return { noProposal: count(raw?.noProposal), stopped: count(raw?.stopped), discarded: count(raw?.discarded) }
  } catch {
    return { noProposal: 0, stopped: 0, discarded: 0 }
  }
}

const HOW_CHOSEN: Record<Selection, string> = {
  vote: 'Chosen by vote.',
  'tied vote': 'The vote was tied and settled by a seeded draw.',
  'only proposal': 'It was the only valid proposal, so no vote was held.',
  'no valid votes': 'No member gave a valid vote, so it was picked by a seeded draw.',
}
const show = (value: number | null) => (value === null ? 'none' : value.toFixed(2))

function firstCommand(id: ExperimentId): Command {
  const settings = Object.fromEntries(EXPERIMENTS[id].settings.map((s) => [s.key, s.min]))
  return { experiment: id, settings }
}

export function CouncilPanel({ settings, openSettings, close }: { settings: LlmSettings; openSettings: () => void; close: () => void }) {
  const [records, setRecords] = useState<CouncilRecord[]>(() => {
    try {
      return restoreRecords(localStorage.getItem(RECORDS_KEY))
    } catch {
      return []
    }
  })
  const [unused, setUnused] = useState(loadUnused)
  const [progress, setProgress] = useState('')
  const [error, setError] = useState('')
  const [motion, setMotion] = useState<Motion | null>(null)
  const [command, setCommand] = useState<Command>(() => firstCommand('mirror'))
  const [guess, setGuess] = useState(0.5)
  const [last, setLast] = useState<CouncilRecord | null>(null)
  const session = useRef<AbortController | null>(null)

  useEffect(() => () => session.current?.abort(), [])

  function countUnused(kind: keyof Unused): void {
    const next = { ...unused, [kind]: unused[kind] + 1 }
    setUnused(next)
    try {
      localStorage.setItem(UNUSED_KEY, JSON.stringify(next))
    } catch {
      // The count stays correct until the page closes.
    }
  }

  async function convene(): Promise<void> {
    const controller = new AbortController()
    session.current = controller
    setError('')
    setLast(null)
    setProgress('Calling the council')
    try {
      const sealed = await deliberate(records, seedFor(nextRun(records)), { settings, signal: controller.signal }, setProgress)
      if (!controller.signal.aborted) setMotion(sealed)
    } catch (e) {
      if (controller.signal.aborted) countUnused('stopped')
      else if (e instanceof Error && e.message === NO_PROPOSAL) countUnused('noProposal')
      if (!controller.signal.aborted) setError(e instanceof Error && e.message === NO_PROPOSAL ? `${NO_PROPOSAL} Try again, or use a larger model.`
        : `The council is not in session: ${settings.model} did not answer at ${settings.endpoint}. Nothing was run or recorded.`)
    } finally {
      if (session.current === controller) {
        session.current = null
        setProgress('')
      }
    }
  }

  function run(order: Motion | Command): void {
    const record = execute(order, guess, records)
    const next = appendRecord(records, record)
    setRecords(next)
    setLast(record)
    setMotion(null)
    try {
      localStorage.setItem(RECORDS_KEY, JSON.stringify(next))
    } catch {
      setError('This device could not save the record. Export it to keep it.')
    }
  }

  function exportRecords(): void {
    const url = URL.createObjectURL(new Blob([JSON.stringify({ protocol: COUNCIL_PROTOCOL, unusedSessions: unused, records }, null, 2)], { type: 'application/json' }))
    const link = document.createElement('a')
    link.href = url
    link.download = 'O5-council-records.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const board = score(records, settings.model)
  const mine = playerScore(records)
  const guessSlider = (
    <label>
      Your prediction: {guess.toFixed(2)}
      <input type="range" min={0} max={1} step={0.01} value={guess} onChange={(e) => setGuess(Number(e.target.value))} />
    </label>
  )

  return (
    <div className="console council">
      <h3>O5 COUNCIL</h3>
      <div className="hint">Five roles played by one language model ({settings.model}). They propose, vote and predict. The simulation runs the experiment and keeps the record.</div>

      {progress ? (
        <>
          <div className="mirror-readout" role="status">{progress}…</div>
          <div className="row"><button type="button" onClick={() => session.current?.abort()}>Stop</button></div>
        </>
      ) : motion ? (
        <>
          <h4>Motion: {describeCommand(motion.command)}</h4>
          <div className="hint">{EXPERIMENTS[motion.command.experiment].about}</div>
          <div className="hint">Result to predict: {EXPERIMENTS[motion.command.experiment].outcome}.</div>
          <div className="hint">The council's predictions are sealed until the run. {HOW_CHOSEN[motion.selection]}</div>
          {guessSlider}
          <div className="row">
            <button type="button" onClick={() => run(motion)}>Run experiment</button>
            <button type="button" onClick={() => { countUnused('discarded'); setMotion(null) }}>Discard</button>
          </div>
        </>
      ) : (
        <>
          <div className="row">
            <button type="button" disabled={!settings.enabled} onClick={() => void convene()}>Convene council</button>
            <button type="button" onClick={openSettings}>Local LLM settings</button>
          </div>
          {!settings.enabled && <div className="hint">Not in session: language model requests are turned off.</div>}
        </>
      )}
      {error && <div className="mirror-readout" role="alert">{error}</div>}

      {last && <Result record={last} />}

      {!progress && !motion && (
        <>
          <h4>Run one yourself</h4>
          <select aria-label="Experiment" value={command.experiment} onChange={(e) => setCommand(firstCommand(e.target.value as ExperimentId))}>
            {EXPERIMENT_IDS.map((id) => <option key={id} value={id}>{EXPERIMENTS[id].title}</option>)}
          </select>
          <div className="hint">{EXPERIMENTS[command.experiment].about}</div>
          {EXPERIMENTS[command.experiment].settings.map((s) => (
            <label key={s.key}>
              {s.key} {command.settings[s.key]}: {s.label}
              <input type="range" min={s.min} max={s.max} step={s.step} value={command.settings[s.key]}
                onChange={(e) => setCommand({ ...command, settings: { ...command.settings, [s.key]: Number(e.target.value) } })} />
            </label>
          ))}
          <div className="hint">Result to predict: {EXPERIMENTS[command.experiment].outcome}.</div>
          {guessSlider}
          <div className="row"><button type="button" onClick={() => run(command)}>Run my experiment</button></div>
        </>
      )}

      <h4>Average prediction error (lower is better)</h4>
      <table>
        <tbody>
          <tr><td>Council, median of five roles</td><td>{board.rounds ? board.council.toFixed(3) : '-'}</td></tr>
          <tr><td>Same model five times, no roles</td><td>{board.rounds ? board.neutral.toFixed(3) : '-'}</td></tr>
          <tr><td>One no-roles answer, on average</td><td>{board.rounds ? board.solo.toFixed(3) : '-'}</td></tr>
          <tr><td>Average of earlier results</td><td>{board.rounds ? board.history.toFixed(3) : '-'}</td></tr>
          <tr><td>Random guess</td><td>{board.rounds ? board.random.toFixed(3) : '-'}</td></tr>
          <tr><td>You, over {mine.rounds} {mine.rounds === 1 ? 'run' : 'runs'}</td><td>{mine.rounds ? mine.error.toFixed(3) : '-'}</td></tr>
        </tbody>
      </table>
      <div className="hint">{board.verdict}{board.difference && ` Difference ${board.difference.mean.toFixed(3)}, approximate 95% interval ${board.difference.low.toFixed(3)} to ${board.difference.high.toFixed(3)}.`}</div>
      <div className="hint">Sessions without a recorded run: {unused.noProposal} without a valid proposal, {unused.stopped} stopped, {unused.discarded} discarded.</div>
      <div className="row">
        <button type="button" disabled={!records.length} onClick={exportRecords}>Export {records.length} {records.length === 1 ? 'record' : 'records'}</button>
        <button type="button" onClick={close}>Close</button>
      </div>
      <div className="hint">Prediction accuracy is not a measure of subjective experience.</div>
    </div>
  )
}

function Result({ record }: { record: CouncilRecord }) {
  const { motion } = record
  return (
    <>
      <h4>Recorded result: {record.outcome.toFixed(2)}</h4>
      <div className="hint">Run {record.run}, {describeCommand(record.command)}, seed {record.seed}. You predicted {show(record.player)}.{motion && ` ${HOW_CHOSEN[motion.selection]}`}</div>
      {motion && (
        <>
          <table>
            <thead><tr><th>Member</th><th>Voted for</th><th>Predicted</th></tr></thead>
            <tbody>
              {MEMBERS.map((m) => {
                const vote = motion.votes[m.id]
                return (
                  <tr key={m.id}>
                    <td>{m.id} {m.role}</td>
                    <td>{vote === undefined ? 'not asked' : vote === null ? 'no valid vote' : describeCommand(motion.proposals[vote].command)}</td>
                    <td>{show(motion.predictions[m.id] ?? null)}</td>
                  </tr>
                )
              })}
              <tr><td>Council median</td><td /><td>{show(pooled(Object.values(motion.predictions)))}</td></tr>
              <tr><td>No-roles median</td><td /><td>{show(pooled(motion.neutral))}</td></tr>
            </tbody>
          </table>
          <h4>Hypotheses (model output, not findings)</h4>
          {motion.proposals.map((p) => (
            <div className="hint" key={describeCommand(p.command)}>{p.by.join(', ')}, {describeCommand(p.command)}: {p.hypothesis || 'none given'}</div>
          ))}
        </>
      )}
    </>
  )
}
