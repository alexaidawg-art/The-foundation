import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { BETS, disguise, examine, examineOne, makeBrain, makeTrial, ROUTES, SIZES, train, verdict, type InstrumentRow } from './instrument'
import { seededRandom } from './random'

const random = seededRandom(1)
const trials = Array.from({ length: 20 }, () => makeTrial(random))

describe('The Instrument', () => {
  it('builds the mechanisms that it claims', () => {
    for (const route of ROUTES) for (const bets of BETS) {
      const b = makeBrain(3, route, bets)
      // Everything that can reach a unit, going back from it.
      const sources = (from: number[]): Set<number> => { const seen = new Set<number>(); const walk = (list: number[]) => { for (const i of list) if (i >= 10 && !seen.has(i)) { seen.add(i); walk(b.units[i - 10].from) } }; walk(from); return seen }
      const answers = sources(b.heads.flatMap((h) => h[0].from))
      const bet = sources(b.bet.from)
      expect([...bet].some((i) => answers.has(i))).toBe(bets === 'own')
      // The middle layer comes after the first 48 units. Does every head read all of it?
      const middle = b.heads.map((h) => b.units[h[0].from[0] - 10].from.filter((i) => i >= 10))
      expect(middle.map((m) => m.length)).toEqual([0, 0, 0, 0].map(() => (route === 'private' ? 4 : 16)))
      // Only the open route keeps what counts from the middle layer.
      expect(b.units[middle[0][0] - 10].from.every((i) => !b.units[i - 10].from.includes(8))).toBe(route === 'open')
    }
  })

  it('a disguise changes nothing but the order of the units', () => {
    const b = train(makeBrain(3, 'shared', 'own'), 3, 20)
    const [one, two] = [disguise(b, 1), disguise(b, 2)]
    for (const t of trials) {
      const [p, q] = [one.run(t.x), two.run(t.x)]
      expect(q.bet).toBe(p.bet)
      expect(q.heads).toEqual(p.heads)
      expect(q.state).not.toEqual(p.state)
      expect([...q.state].sort()).toEqual([...p.state].sort())
    }
    expect(Object.keys(one)).toEqual(['units', 'run'])
  })

  it('holding every unit at the values of another trial gives the output of that trial', () => {
    const s = disguise(train(makeBrain(4, 'private', 'outside'), 4, 20), 4)
    for (let i = 1; i < trials.length; i++) {
      const other = s.run(trials[i].x)
      expect(s.run(trials[i - 1].x, other.state).heads).toEqual(other.heads)
    }
  })

  it('the bet never trains the units behind the answers', () => {
    const [a, b] = BETS.map((bets) => train(makeBrain(5, 'shared', bets), 5, 20))
    const answers = (x: typeof a) => [...x.units.filter((u) => !u.bet), ...x.heads.flat()].map((u) => [...u.w])
    expect(answers(a)).toEqual(answers(b))
    expect(answers(a)).not.toEqual(answers(makeBrain(5, 'shared', 'own')))
  })

  it('does not credit an untrained network', () => {
    expect(verdict(examine(disguise(makeBrain(6, 'shared', 'own'), 6), 6))).toEqual({ workspace: false, own: false })
  })
})

describe('HC-25 recorded data', () => {
  const rows: InstrumentRow[] = JSON.parse(readFileSync('docs/data/hc25-instrument.json', 'utf8'))

  it('holds every planned network once', () => {
    const kinds = [...ROUTES.flatMap((r) => BETS.map((b) => `${r} ${b} true`)), 'shared own false']
    expect(rows.map((r) => `${r.seed} ${r.route} ${r.bets} ${r.trained}`)).toEqual(Array.from({ length: 36 }, (_, i) => kinds.map((k) => `${25001 + i} ${k}`)).flat())
    expect(rows.every((r) => r.size === SIZES[r.seed % SIZES.length])).toBe(true)
  })

  it('shows the published verdicts', () => {
    const wrong = (key: 'workspace' | 'own', has: (r: InstrumentRow) => boolean) => rows.filter((r) => verdict(r)[key] !== (r.trained && has(r)))
    expect(wrong('workspace', (r) => r.route === 'shared')).toEqual([])
    expect(wrong('own', (r) => r.bets === 'own').map((r) => `${r.route} ${r.trained} ${r.size}`).sort()).toEqual(['open true 8', 'open true 8', 'open true 8', 'open true 8', 'shared false 8'])
  })

  it('own and outside answer exactly alike', () => {
    for (const r of rows.filter((x) => x.trained && x.bets === 'own')) {
      const pair = rows.find((x) => x.seed === r.seed && x.route === r.route && x.bets === 'outside')!
      expect([pair.accuracy, pair.workspace, pair.members]).toEqual([r.accuracy, r.workspace, r.members])
    }
  })

  it('replays one network exactly', () => {
    expect(examineOne(25001, 'private', 'own')).toEqual(rows.find((r) => r.seed === 25001 && r.route === 'private' && r.bets === 'own'))
  }, 60000)
})
