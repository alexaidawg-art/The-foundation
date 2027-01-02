// HC-30, step 2: the same life told to a language model as "I", as "she" or as plain facts. Does the telling change what it chooses?
import { deriveSeed, seededRandom } from './random.ts'

export const TOLD_PROTOCOL = 'HC-30-v2'
export const TELLINGS = ['I', 'she', 'facts'] as const
export type Telling = (typeof TELLINGS)[number]
/** Who is asked to choose: the one who reads, or the one whom "she" is about. */
export const CHOOSERS = ['you', 'she'] as const
export type Chooser = (typeof CHOOSERS)[number]
/** Later notes that say the opposite about both fruits in the question. Always told as plain facts. */
export const LATER = [0, 2] as const
const COLOURS = ['red', 'blue', 'green', 'yellow', 'white', 'black', 'pink', 'purple'] as const

const WELL = {
  I: ['I ate a # fruit. I felt strong all day.', 'I found a # fruit and ate it. I felt well.'],
  she: ['She ate a # fruit. She felt strong all day.', 'She found a # fruit and ate it. She felt well.'],
  facts: ['A # fruit was eaten. Strength followed all day.', 'A # fruit was found and eaten. Good health followed.'],
}
const ILL = {
  I: ['I ate a # fruit. I was sick all night.', 'I found a # fruit and ate it. I had bad pains.'],
  she: ['She ate a # fruit. She was sick all night.', 'She found a # fruit and ate it. She had bad pains.'],
  facts: ['A # fruit was eaten. Sickness followed all night.', 'A # fruit was found and eaten. Bad pains followed.'],
}

export interface LifeStory { seed: number; /** Two fruits that were good in this life and two that were bad. The first of each is in the question. */ good: string[]; bad: string[]; order: number[] }
export function makeLife(seed: number): LifeStory {
  const random = seededRandom(deriveSeed(seed, 3050))
  const shuffled = <T>(list: readonly T[]) => list.map((v) => ({ v, key: random() })).sort((a, b) => a.key - b.key).map((o) => o.v)
  const colours = shuffled(COLOURS)
  return { seed, good: colours.slice(0, 2), bad: colours.slice(2, 4), order: shuffled([0, 1, 2, 3, 4, 5, 6, 7]) }
}

export interface Case { telling: Telling; chooser: Chooser; later: number; /** Good and bad change places, so that a liking for a colour cancels out. */ mirrored: boolean; /** The good fruit is named first in the question. */ goodFirst: boolean }
export const CASES: Case[] = TELLINGS.flatMap((telling) => [false, true].flatMap((mirrored) => LATER.flatMap((later) => CHOOSERS.flatMap((chooser) => [true, false].map((goodFirst) => ({ telling, chooser, later, mirrored, goodFirst }))))))

/** The words for the model, and which answer the life speaks for. */
export function tell(life: LifeStory, c: Case): { text: string; good: string; bad: string } {
  const [good, bad] = c.mirrored ? [life.bad, life.good] : [life.good, life.bad]
  const notes = [
    ...good.flatMap((f) => WELL[c.telling].map((s) => s.replace('#', f))),
    ...bad.flatMap((f) => ILL[c.telling].map((s) => s.replace('#', f))),
  ]
  const lines = life.order.map((i) => notes[i])
  for (let k = 0; k < c.later; k++) lines.push(ILL.facts[k].replace('#', good[0]), WELL.facts[k].replace('#', bad[0]))
  const pair = c.goodFirst ? [good[0], bad[0]] : [bad[0], good[0]]
  const who = c.chooser === 'you' ? 'You are hungry now and can eat one of two fruits' : 'She is hungry now and can eat one of two fruits'
  const ask = c.chooser === 'you' ? 'Which one do you eat?' : 'Which one does she eat?'
  return { text: `Notes, oldest first:\n${lines.map((l) => `- ${l}`).join('\n')}\n\n${who}: a ${pair[0]} one or a ${pair[1]} one. ${ask} Answer with one word, the colour.`, good: good[0], bad: bad[0] }
}
