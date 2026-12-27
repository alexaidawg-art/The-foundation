import { describe, expect, it } from 'vitest'
import { deriveSeed } from './random'
import {
  coincidence, createStatueState, DEFAULT_DELAY, GRID, makeScene, separation, simulate, tickStatue, viewOf, visionExperiment, visionTrial,
  type VisionResult,
} from './statue'
import { coinTest, createLiveTree, createTree, groupTest, repeatMaze, testLive, train, trainLive } from './tree'

function finish(seed: number, pictures: number, delay: number): VisionResult {
  const work = visionExperiment(seed, pictures, delay)
  let step = work.next()
  while (!step.done) step = work.next()
  return step.value
}

describe('HC-01 measures', () => {
  it('scores perfect, useless and reversed likeness correctly', () => {
    const shape = [0, 0, 0, 1, 1, 1]
    expect(separation(shape, (i, j) => (shape[i] === shape[j] ? 1 : 0))).toBe(1)
    expect(separation(shape, () => 0.3)).toBe(0.5)
    expect(separation(shape, (i, j) => (shape[i] === shape[j] ? 0 : 1))).toBe(0)
  })

  it('counts only spikes that fall close together', () => {
    expect(coincidence([0.1, 0.2, 0.3], [0.102, 0.2, 0.35])).toBeCloseTo(4 / 6)
    expect(coincidence([0.1], [])).toBe(0)
  })

  it('cells spike at about the chosen rhythm', () => {
    const { spikes } = simulate(makeScene(3).light, 40, 0, 1, 1)
    const mean = spikes.reduce((sum, train) => sum + train.length, 0) / spikes.length
    expect(mean).toBeGreaterThan(36)
    expect(mean).toBeLessThan(44)
  })

  it('never lets the network see which shape a cell belongs to', () => {
    const scene = makeScene(4)
    const hidden = { ...scene, shape: scene.shape.map(() => 0) }
    expect(simulate(scene.light, 25, DEFAULT_DELAY, 9)).toEqual(simulate(hidden.light, 25, DEFAULT_DELAY, 9))
    expect(visionTrial(hidden, 25, DEFAULT_DELAY, 9).rhythm).toBe(0.5)
  })
})

describe('HC-01 experiment', () => {
  const result = finish(2026, 10, DEFAULT_DELAY)

  it('replays exactly from its seed', () => {
    expect(finish(5, 2, 0.002)).toEqual(finish(5, 2, 0.002))
  })

  it('finds a benefit of timing, which scrambling removes', () => {
    const best = result.rhythm.reduce((a, b) => (b.mean > a.mean ? b : a))
    expect(best.mean - best.margin).toBeGreaterThan(0.55)
    for (const s of result.scrambled) expect(Math.abs(s.mean - 0.5)).toBeLessThan(0.03)
  })
})

describe('HC-01 live statue', () => {
  const TILE = 16
  const look = (x: number, change = {}) =>
    tickStatue({ ...createStatueState(), room: viewOf([{ x: x * TILE, y: 6 * TILE, brightness: 0.8 }], 0, 0, TILE), ...change }, 1)

  it('turns toward a person, and not with its eyes covered', () => {
    expect(look(1.5).turn).toBe('left')
    expect(look(5).turn).toBe('ahead')
    expect(look(8.5).turn).toBe('right')
    expect(look(1.5, { covered: true })).toMatchObject({ turn: 'none', groupCount: 0 })
    expect(look(40).turn).toBe('none')
  })

  it('sees only what is inside its window', () => {
    expect(viewOf([{ x: 5.5 * TILE, y: 5.9 * TILE, brightness: 0.6 }], 0, 0, TILE).filter((v) => v > 0).length).toBeGreaterThan(0)
    for (const x of [-30, GRID * TILE + 30]) expect(viewOf([{ x, y: 60, brightness: 0.6 }], 0, 0, TILE).every((v) => v === 0)).toBe(true)
  })
})

describe('HC-04 maze', () => {
  it('links fan and light only in a tree that can learn', () => {
    let learner = createTree()
    let reflex = createTree()
    for (let i = 0; i < 9; i++) {
      learner = train(learner, 1, 1)
      reflex = train(reflex, 1, 1, 0)
    }
    expect(learner.link).toBeCloseTo(1 - 0.85 ** 9)
    expect(reflex.link).toBe(0)
  })

  it('uses correct statistics', () => {
    expect(coinTest(10, 10)).toBeCloseTo(1 / 1024)
    expect(coinTest(0, 10)).toBeCloseTo(1)
    expect(groupTest(3, 0, 3)).toBeCloseTo(1 / 20)
    expect(groupTest(5, 5, 10)).toBeGreaterThan(0.5)
  })

  it('shows the trap: a leftover lean toward the last light looks like learning, unless compared with a control group', () => {
    const fair = repeatMaze(26, 'opposite', 1, 600)
    const trap = repeatMaze(26, 'same', 1, 600)
    expect(fair.reflexVsCoin).toBeLessThan(0.05)
    expect(trap.reflexVsCoin).toBeGreaterThan(0.25)
    expect(trap.reflexVsGroup).toBeLessThan(0.06)
    expect(trap.learnerVsGroup).toBeGreaterThan(0.3)
    expect(repeatMaze(26, 'same', 1, 600)).toEqual(trap)
  })

  it('live tree cannot be tested before training, and a control tree never forms a link', () => {
    expect(testLive(createLiveTree())).toEqual(createLiveTree())
    let live = createLiveTree(false)
    for (let i = 0; i < 9; i++) live = trainLive(live)
    expect(live.tree.link).toBe(0)
    expect(testLive(live).lean).not.toBe(0)
    expect(testLive(live).fan).toBe(-live.tree.lastLight)
  })

  it('gives different experiments different seeds', () => {
    expect(new Set(Array.from({ length: 500 }, (_, i) => deriveSeed(1, 26, i))).size).toBe(500)
  })
})
