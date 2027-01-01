import { useState } from 'react'
import { exportJson, isSeed, SeedInput } from './ChamberExperiments'
import { MACHINE_LABELS, MACHINES, TASK_LABELS, TASKS, TEACHING_LABELS, TEACHINGS, type Machine, type MachineResult, type Task } from './perceptron'
import { createLivePerceptron, LESSON_SPEEDS, perceptronExperiment, type LivePerceptron } from './perceptronLive'
import { RECORDED_PERCEPTRON } from './perceptronTrial'
import { useSlicedWork } from './useSlicedWork'

const percent = (v: number) => `${Math.round(v * 100)}%`
const SHORT = 5000

export function PerceptronControls({ state, update, close }: { state: LivePerceptron; update: (next: LivePerceptron) => void; close: () => void }) {
  const [seed, setSeed] = useState('2026')
  const { progress, result, start } = useSlicedWork<MachineResult[]>()
  const restart = (machine: Machine, task: Task) => update(createLivePerceptron(isSeed(seed) ? Number(seed) : 2026, machine, task, state.speed))
  return (
    <div className="mirror-controls chamber">
      <div className="hint">A simplified model of Frank Rosenblatt&apos;s machine of 1958 next to versions with the parts it lacked: a middle layer that learns, and loops. Each looks at small pictures, answers yes or no, and is then told the right answer.</div>
      <label>Machine
        <select value={state.machine} onChange={(e) => restart(e.target.value as Machine, state.task)}>
          {MACHINES.map((m) => <option key={m} value={m}>{MACHINE_LABELS[m]}</option>)}
        </select>
      </label>
      <label>Task
        <select value={state.task} onChange={(e) => restart(state.machine, e.target.value as Task)}>
          {TASKS.map((t) => <option key={t} value={t}>{TASK_LABELS[t]}</option>)}
        </select>
      </label>
      <label>Speed
        <select value={state.speed} onChange={(e) => update({ ...state, speed: Number(e.target.value) })}>
          {LESSON_SPEEDS.map((v) => <option key={v} value={v}>{v} lessons per second</option>)}
        </select>
      </label>
      <SeedInput value={seed} onChange={setSeed} />
      <div className="row">
        <button type="button" onClick={() => restart(state.machine, state.task)}>Start over with this seed</button>
        <button type="button" disabled={!isSeed(seed) || progress !== null} onClick={() => start(perceptronExperiment(Number(seed), 3, [state.task], [...MACHINES], SHORT))}>
          {progress === null ? 'Compare on this task' : `Running ${Math.round(progress * 100)}%`}
        </button>
        {result && <button type="button" onClick={() => exportJson(`HC-18-seed-${result[0].seed}.json`, result)}>Export</button>}
      </div>
      {result && (
        <div className="mirror-result">
          <strong>This run: {TASK_LABELS[result[0].task]}</strong>
          <table>
            <thead><tr><th>Machine</th><th>Right</th></tr></thead>
            <tbody>
              {MACHINES.map((m) => {
                const rows = result.filter((r) => r.machine === m)
                return <tr key={m}><td>{MACHINE_LABELS[m]}</td><td>{percent(rows.reduce((sum, r) => sum + r.right, 0) / rows.length)}</td></tr>
              })}
            </tbody>
          </table>
          <div className="hint">3 seeds and {SHORT.toLocaleString('en')} lessons each. The recorded trial used 30 seeds and 20,000 lessons.</div>
        </div>
      )}
      <div className="mirror-result">
        <strong>Recorded trial, 30 seeds per number</strong>
        <table>
          <thead><tr><th>Machine</th><th>Side</th><th>Odd, 4</th><th>Odd, 9</th><th>One piece</th><th>Moving</th><th>Moving, on a loop</th></tr></thead>
          <tbody>{RECORDED_PERCEPTRON.machines.map((r) => <tr key={r.machine}><td>{MACHINE_LABELS[r.machine]}</td>{r.right.map((v, i) => <td key={TASKS[i]}>{percent(v)}</td>)}</tr>)}
            <tr><td>Same, loops silenced after school</td>{RECORDED_PERCEPTRON.loopsCut.map((v, i) => <td key={TASKS[i]}>{percent(v)}</td>)}</tr>
          </tbody>
        </table>
      </div>
      <div className="mirror-result">
        <strong>How the middle layer is taught (one piece or two)</strong>
        <table>
          <thead><tr><th>Teaching</th><th>24 cells</th><th>100</th><th>1,000</th></tr></thead>
          <tbody>{TEACHINGS.map((t) => <tr key={t}><td>{TEACHING_LABELS[t]}</td>{RECORDED_PERCEPTRON.teaching[t].map((v, i) => <td key={i}>{percent(v)}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <div className="hint">With 48 cells, a middle layer that learns did far better at telling one piece from two. But the 1958 style machine, made large enough, came close to it, and beat it at the dot on a loop. No machine learned odd or even with 9 places. Loops carry memory: without them the dot on a loop is a coin toss. (The plain moving dot can be solved from its last place alone, so it does not test memory.) The dot tasks have so few possible pictures that all of them came up in the lessons, so those scores do not show transfer to new pictures.</div>
      <div className="hint">In 1958 the press repeated the hope that such a machine would be conscious one day. Nothing here tests that. These are scores for sorting small pictures.</div>
      <button type="button" onClick={close}>Close</button>
    </div>
  )
}
