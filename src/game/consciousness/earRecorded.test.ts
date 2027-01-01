import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { EarControls, RECORDED_SWITCH_NET } from './EarControls'
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { pairedDifference, runEarFamily, SELECTORS, WORLDS, type EarSummary } from './ear'

const data = JSON.parse(readFileSync('docs/data/hc21-ear.json', 'utf8')) as EarSummary[]
describe('HC-21 preregistered records', () => {
  it('contains all 100 paired seeds, 27 conditions, no duplicates', () => {
    expect(data).toHaveLength(2700)
    expect(new Set(data.map(r => `${r.seed}/${r.world}/${r.selector}`)).size).toBe(2700)
    for (let seed = 21001; seed <= 21100; seed++) for (const world of WORLDS) {
      expect(data.filter(r => r.seed === seed && r.world === world).map(r => r.selector)).toEqual(SELECTORS)
    }
  })
  it('replays the first held-out seed exactly in every world', () => {
    for (const world of WORLDS) {
      expect(runEarFamily(21001, world).map(r => r.summary)).toEqual(data.filter(r => r.seed === 21001 && r.world === world))
    }
  })
  it('renders the chamber console and displays rounded net returns from the archive', () => {
    const markup = renderToStaticMarkup(createElement(EarControls, { close: () => {} }))
    expect(markup).toContain('Run paired trial')
    expect(markup).toContain('Ordinary pair UCB')
    for (const selector of SELECTORS) {
      const selected = data.filter(r => r.world === 'switch' && r.selector === selector)
      const net = selected.reduce((sum, r) => sum + r.postNet, 0) / selected.length
      expect(RECORDED_SWITCH_NET[selector]).toBeCloseTo(net, 3)
      expect(markup).toContain(RECORDED_SWITCH_NET[selector].toFixed(3))
    }
  })
  it('recomputes the primary contrast and exposes stronger ordinary baselines', () => {
    const rows = data.filter(r => r.world === 'switch')
    const select = (name: EarSummary['selector']) => rows.filter(r => r.selector === name).sort((a, b) => a.seed - b.seed)
    const resource = select('resource')
    const yoked = select('blind-yoked')
    const net = (name: EarSummary['selector']) => select(name).reduce((sum, r) => sum + r.postNet, 0) / 100
    expect(yoked.map(r => r.postChanges)).toEqual(resource.map(r => r.postChanges))
    const primary = pairedDifference(resource.map((r, i) => r.postNet - yoked[i].postNet))
    expect(primary.mean).toBeCloseTo(.0738189350385438, 12)
    expect(primary.low).toBeGreaterThan(0)
    expect(net('pair-ucb')).toBeGreaterThan(net('resource'))
    expect(net('channel-ucb')).toBeGreaterThan(net('resource'))
    for (const name of SELECTORS) {
      const nulls = data.filter(r => r.world === 'uninformative' && r.selector === name)
      expect(nulls.reduce((sum, r) => sum + r.postAccuracy, 0) / 100).toBeCloseTo(.5, 2)
      expect(nulls.every(r => r.recoveryBlocks === null)).toBe(true)
    }
  })
})
