import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { mealGap } from './blankHidden'
import { build, CELLS, EXAM, EYE, exam, figure, FRAMES, INPUTS, layered, LESSONS, looped, MACHINES, makeExample, original, pieces, runMachine, runTeaching, school, SIZES, TASKS, TEACHINGS, touching, type MachineResult, type Task, type TeachingResult } from './perceptron'
import { createLivePerceptron, perceptronExperiment, tickPerceptron } from './perceptronLive'
import { RECORDED_PERCEPTRON } from './perceptronTrial'
import { deriveSeed, seededRandom } from './random'

const data = JSON.parse(readFileSync('docs/data/hc18-perceptron.json', 'utf8')) as { machines: MachineResult[]; teaching: TeachingResult[] }
const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length

describe('HC-18 tasks', () => {
  it('ask both answers about equally often and are the same for the same seed', () => {
    for (const task of TASKS) {
      const [a, b] = [seededRandom(3), seededRandom(3)]
      const answers = Array.from({ length: 2000 }, () => {
        const e = makeExample(task, a)
        expect(makeExample(task, b)).toEqual(e)
        expect(e.frames).toHaveLength(FRAMES)
        return e.answer
      })
      expect(Math.abs(mean(answers))).toBeLessThan(0.08)
    }
  })

  it('label figures by their pieces, and counting cells or touching pairs does not help', () => {
    const random = seededRandom(4)
    const count = [new Map<string, number>(), new Map<string, number>()]
    for (let i = 0; i < 4000; i++) {
      const whole = i % 2 === 0
      const cells = figure(random, whole)
      expect(pieces(cells)).toBe(whole ? 1 : 2)
      const key = `${cells.size},${touching(cells)}`
      count[Number(whole)].set(key, (count[Number(whole)].get(key) ?? 0) + 1)
    }
    const keys = new Set([...count[0].keys(), ...count[1].keys()])
    const best = [...keys].reduce((sum, k) => sum + Math.max(count[0].get(k) ?? 0, count[1].get(k) ?? 0), 0) / 4000
    expect(best).toBeLessThan(0.54)
  })

  it('repeat exam pictures from the lessons where few are possible, which is why those scores show no transfer', () => {
    const overlap = (task: Task) => {
      const [lessons, questions] = [52, 53].map((n) => seededRandom(deriveSeed(9001, n)))
      const key = (random: () => number) => makeExample(task, random).frames.map((f) => f.join('')).join('|')
      const seen = new Set(Array.from({ length: LESSONS }, () => key(lessons)))
      return Array.from({ length: EXAM }, () => key(questions)).filter((k) => seen.has(k)).length / EXAM
    }
    expect(overlap('motion')).toBe(1)
    expect(overlap('wrap')).toBe(1)
    expect(overlap('connected')).toBeLessThan(0.15)
  }, 20000)

  it('give the plain moving dot away by its last place, but not the dot on a loop', () => {
    const last = (task: 'motion' | 'wrap') => {
      const random = seededRandom(5)
      let right = 0
      for (let i = 0; i < 3000; i++) {
        const e = makeExample(task, random)
        right += Number((e.frames[FRAMES - 1].indexOf(1) % EYE >= EYE / 2) === e.answer > 0)
      }
      return right / 3000
    }
    expect(last('motion')).toBe(1)
    expect(Math.abs(last('wrap') - 0.5)).toBeLessThan(0.04)
  })
})

describe('HC-18 machines', () => {
  it('changes the machine of 1958 only after a mistake', () => {
    const learner = original(48, seededRandom(1))
    const random = seededRandom(2)
    for (let i = 0; i < 300; i++) {
      const e = makeExample('side', random)
      const before = learner.reply(e)
      learner.teach(e)
      if (before * e.answer > 0) expect(learner.reply(e)).toBe(before)
      else expect(learner.reply(e) * e.answer).toBeGreaterThan(before * e.answer)
    }
  })

  it('teaches both learning kinds along the true slope of the error', () => {
    // A tiny lesson has to lower the error by rate times the squared slope, which only holds if every slope is right.
    const e = makeExample('wrap', seededRandom(6))
    const loss = (out: number) => Math.log(1 + Math.exp(-e.answer * out))
    for (const make of [layered, looped]) {
      const drop = [1e-5, 2e-5].map((rate) => {
        const learner = make(10, rate, seededRandom(7))
        const before = loss(learner.reply(e))
        learner.teach(e)
        return (before - loss(learner.reply(e))) / rate
      })
      expect(drop[0]).toBeGreaterThan(0)
      expect(drop[1] / drop[0]).toBeCloseTo(1, 3)
    }
  })

  it('gives the last three machines about the same number of weights that learn', () => {
    const trained = (['originalLarge', 'fixedMiddle', 'layered', 'looped'] as const).map((m) => build(m, seededRandom(1)).trained)
    expect(trained).toEqual([1825, 1825, 1825, 1849])
    expect(CELLS.layered * (INPUTS + 2) + 1).toBe(1825)
  })

  it('leaves an untaught middle layer alone', () => {
    const quick = (teaching: 'own' | 'none') => exam(school(layered(24, 0.03, seededRandom(1), teaching), 'parity', 1, 8000), 'parity', 1)
    expect(quick('own')).toBeGreaterThan(0.9)
    expect(quick('none')).toBeLessThan(0.75)
  })
})

describe('HC-18 records', () => {
  it('replay exactly', () => {
    for (const [seed, task, machine] of [[8001, 'parity', 'layered'], [9001, 'wrap', 'looped'], [10001, 'connected', 'layered']] as const) {
      expect(runMachine(seed, task, machine)).toEqual(data.machines.find((r) => r.seed === seed && r.task === task && r.machine === machine))
    }
    expect(runTeaching(10001, 'shared', 0)).toEqual(data.teaching.find((r) => r.seed === 10001 && r.teaching === 'shared' && r.cells === 24))
  }, 40000)

  it('give the numbers on the console', () => {
    const all = data.machines
    expect(all).toHaveLength(MACHINES.length * TASKS.length * 30)
    expect(data.teaching).toHaveLength(TEACHINGS.length * SIZES.length * 30)
    for (const row of RECORDED_PERCEPTRON.machines) TASKS.forEach((t, i) => expect(mean(all.filter((r) => r.machine === row.machine && r.task === t).map((r) => r.right))).toBeCloseTo(row.right[i], 2))
    TASKS.forEach((t, i) => expect(mean(all.filter((r) => r.machine === 'looped' && r.task === t).map((r) => r.cut!))).toBeCloseTo(RECORDED_PERCEPTRON.loopsCut[i], 2))
    const taught = (w: string, c: number) => data.teaching.filter((r) => r.teaching === w && r.cells === c).map((r) => r.right)
    for (const w of TEACHINGS) SIZES.forEach((c, i) => expect(mean(taught(w, c))).toBeCloseTo(RECORDED_PERCEPTRON.teaching[w][i], 2))
    const score = (m: string) => data.machines.filter((r) => r.task === 'connected' && r.machine === m).map((r) => r.right)
    expect(mealGap(score('layered').map((v, i) => [v, score('original')[i]])).low).toBeGreaterThan(0.05)
    const gain = (c: number) => taught('shared', c).map((v, i) => v - taught('none', c)[i])
    expect(mealGap(gain(24).map((v, i) => [v, gain(1000)[i]])).low).toBeGreaterThan(0)
  })
})

describe('HC-18 chamber', () => {
  it('goes to the same school as the experiment and learns at every speed', () => {
    const live = createLivePerceptron(2, 'layered', 'parity', 200)
    for (let i = 0; i < 60 * 40; i++) tickPerceptron(live, 1 / 60)
    expect(live.lessons).toBeGreaterThan(7900)
    expect(exam(live.learner, 'parity', 2)).toBe(runMachine(2, 'parity', 'layered', live.lessons).right)
  }, 20000)

  it('runs the comparison in small steps', () => {
    const steps = [...perceptronExperiment(1, 2, ['side'], ['original', 'layered'], 50)]
    expect(steps).toEqual([0.25, 0.5, 0.75, 1])
  })
})
