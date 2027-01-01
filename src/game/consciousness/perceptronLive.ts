// HC-18 in the chamber: one machine at school, one picture at a time. Every picture is answered before it is taught.
import { build, CELLS, EYE, FRAMES, MACHINE_LABELS, makeExample, runMachine, TASK_LABELS, type Example, type Learner, type Machine, type MachineResult, type Task } from './perceptron'
import { deriveSeed, seededRandom } from './random'

export const RECENT = 200
export const LESSON_SPEEDS = [2, 20, 200]

export interface LivePerceptron {
  seed: number
  task: Task
  machine: Machine
  speed: number
  learner: Learner
  random: () => number
  now: Example
  reply: number
  lessons: number
  recent: boolean[]
  owed: number
}

export function createLivePerceptron(seed = 2026, machine: Machine = 'layered', task: Task = 'connected', speed = LESSON_SPEEDS[0]): LivePerceptron {
  const random = seededRandom(deriveSeed(seed, 52))
  const learner = build(machine, seededRandom(deriveSeed(seed, 51)))
  const now = makeExample(task, random)
  return { seed, task, machine, speed, learner, random, now, reply: learner.reply(now), lessons: 0, recent: [], owed: 0 }
}

/** Teaches the picture on show, then shows and answers the next one, in place. */
export function tickPerceptron(live: LivePerceptron, dt: number): void {
  live.owed += dt * live.speed
  for (; live.owed >= 1; live.owed--) {
    live.recent.push(live.reply * live.now.answer > 0)
    if (live.recent.length > RECENT) live.recent.shift()
    live.learner.teach(live.now)
    live.lessons++
    live.now = makeExample(live.task, live.random)
    live.reply = live.learner.reply(live.now)
  }
}

/** The part of the picture on show, as rows of brightness. A moving dot is shown frame by frame. */
export const onShow = (live: LivePerceptron): ArrayLike<number> =>
  live.task === 'motion' || live.task === 'wrap' ? live.now.frames[Math.min(FRAMES - 1, Math.floor(live.owed * FRAMES))] : live.now.trace

export const rightLately = (live: LivePerceptron) => (live.recent.length ? live.recent.filter(Boolean).length / live.recent.length : 0)

export function perceptronReport(live: LivePerceptron): string {
  const score = live.recent.length ? `${Math.round(rightLately(live) * 100)}% of the last ${live.recent.length} pictures answered correctly before being taught` : 'nothing answered yet'
  return `${MACHINE_LABELS[live.machine]}, an eye of ${EYE} by ${EYE}, ${CELLS[live.machine].toLocaleString('en')} middle cells. Task: ${TASK_LABELS[live.task]} After ${live.lessons.toLocaleString('en')} lessons: ${score}. Guessing gives 50%.`
}

export function* perceptronExperiment(first: number, seeds: number, tasks: Task[], machines: Machine[], lessons: number): Generator<number, MachineResult[]> {
  const results: MachineResult[] = []
  for (let i = 0; i < seeds; i++) for (const task of tasks) for (const machine of machines) {
    results.push(runMachine((first + i) >>> 0, task, machine, lessons))
    yield results.length / (seeds * tasks.length * machines.length)
  }
  return results
}
