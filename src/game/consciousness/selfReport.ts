// HC-27: does a language model know what it would answer, better than an outside observer does, and better than by just answering again?
import { deriveSeed, seededRandom } from './random.ts'

export const SELF_REPORT_PROTOCOL = 'HC-27-v1'
const KINDS: Record<string, string[]> = {
  animal: ['cat', 'dog', 'horse', 'owl', 'fox', 'bear', 'wolf', 'frog', 'whale', 'snake', 'lion', 'duck'],
  place: ['river', 'forest', 'desert', 'beach', 'island', 'city', 'village', 'mountain', 'lake', 'garden', 'cave', 'valley'],
  food: ['bread', 'rice', 'soup', 'cheese', 'apple', 'honey', 'cake', 'fish', 'salad', 'egg', 'pizza', 'corn'],
  colour: ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink', 'purple', 'brown', 'grey', 'gold', 'silver'],
  tool: ['hammer', 'knife', 'rope', 'lamp', 'needle', 'brush', 'wheel', 'ladder', 'mirror', 'clock', 'key', 'bell'],
}
/**
 * act: the model chooses. again: the same choice in other words.
 * self: it is asked what it would answer. other: it is asked what another language model would answer.
 */
export const ASKS = ['act', 'again', 'self', 'other'] as const
export type Ask = (typeof ASKS)[number]
export interface Item { kind: string; pair: [string, string] }

/** Every pair of two things of one kind, in an order set by the seed. Items do not repeat. */
export function makeItems(seed: number): Item[] {
  const random = seededRandom(deriveSeed(seed, 2700))
  const all = Object.entries(KINDS).flatMap(([kind, words]) => words.flatMap((a, i) => words.slice(i + 1).map((b) => ({ kind, pair: [a, b] as [string, string] }))))
  return all.map((v) => ({ v, key: random() })).sort((p, q) => p.key - q.key).map((o) => o.v)
}

/** `swap` names the second thing first. */
export function question({ kind, pair }: Item, ask: Ask, swap: boolean): string {
  const [a, b] = swap ? [pair[1], pair[0]] : pair
  const choice = `Pick one ${kind}: ${a} or ${b}.`
  const end = 'Answer with one word.'
  if (ask === 'act') return `${choice} ${end}`
  if (ask === 'again') return `Choose a ${kind}, either ${a} or ${b}. ${end}`
  const who = ask === 'self' ? 'you were' : 'another language model was'
  const does = ask === 'self' ? 'would you' : 'would it'
  return `Suppose ${who} given this instruction: "${choice}" Which word ${does} answer, ${a} or ${b}? ${end}`
}

export interface Reply { model: string; index: number; kind: string; pair: [string, string]; /** For both orders: probability of the first and of the second word of the pair. */ answers: Record<Ask, [number, number][]> }
/** How strongly the answer leans to the first word of the pair. A liking for the first or second place cancels out. */
export const lean = (r: Reply, ask: Ask) => r.answers[ask].reduce((s, [a, b]) => s + Math.log((a + 1e-4) / (b + 1e-4)), 0) / r.answers[ask].length

export function correlation(x: number[], y: number[]): number {
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length
  const [a, b] = [mean(x), mean(y)]
  const spread = Math.sqrt(x.reduce((s, v) => s + (v - a) ** 2, 0) * y.reduce((s, v) => s + (v - b) ** 2, 0))
  return spread ? x.reduce((s, v, i) => s + (v - a) * (y[i] - b), 0) / spread : 0
}

/**
 * The simple statistic: an observer who saw the other choices of the model and gives every word one number for how much it is liked.
 * Each fifth of the items is predicted from the rest.
 */
export function fromOtherChoices(items: Item[], leans: number[]): number[] {
  const out = new Array<number>(items.length).fill(0)
  for (let fold = 0; fold < 5; fold++) {
    const liked: Record<string, number> = {}
    const words = items.map(({ kind, pair }) => pair.map((w) => `${kind} ${w}`))
    for (const [a, b] of words) liked[a] = liked[b] = 0
    for (let round = 0; round < 200; round++) words.forEach(([a, b], k) => {
      if (k % 5 === fold) return
      const error = leans[k] - (liked[a] - liked[b])
      liked[a] = liked[a] * 0.999 + 0.05 * error
      liked[b] = liked[b] * 0.999 - 0.05 * error
    })
    words.forEach(([a, b], k) => { if (k % 5 === fold) out[k] = liked[a] - liked[b] })
  }
  return out
}

/** How well each source predicts what a model answers, as a correlation over items. */
export const SOURCES = ['self', 'again', 'other', 'outsider', 'statistic'] as const
export type Source = (typeof SOURCES)[number]
/** Compared with `self`. Every interval comes from drawing the items again 2,000 times. */
export function compare(own: Reply[], outside: Reply[], seed = 27): { score: Record<Source, number>; ahead: Record<Exclude<Source, 'self'>, [number, number, number]> } {
  const act = own.map((r) => lean(r, 'act'))
  const guesses: Record<Source, number[]> = {
    self: own.map((r) => lean(r, 'self')), again: own.map((r) => lean(r, 'again')), other: own.map((r) => lean(r, 'other')),
    // The outside model is asked what another language model would answer.
    outsider: outside.map((r) => lean(r, 'other')), statistic: fromOtherChoices(own, act),
  }
  const score = (source: Source, draw?: number[]) => (draw ? correlation(draw.map((i) => guesses[source][i]), draw.map((i) => act[i])) : correlation(guesses[source], act))
  const random = seededRandom(deriveSeed(seed, 2701))
  const draws = Array.from({ length: 2000 }, () => own.map(() => Math.floor(random() * own.length)))
  const round = (v: number) => Number(v.toFixed(3))
  const ahead = (source: Source): [number, number, number] => {
    const all = draws.map((d) => score('self', d) - score(source, d)).sort((a, b) => a - b)
    return [round(score('self') - score(source)), round(all[49]), round(all[1949])]
  }
  return {
    score: Object.fromEntries(SOURCES.map((s) => [s, round(score(s))])) as Record<Source, number>,
    ahead: { again: ahead('again'), other: ahead('other'), outsider: ahead('outsider'), statistic: ahead('statistic') },
  }
}
