/** HC-25 v2, exploratory and after the result: the decoy `separate`, with every unit stored as three equal copies. `... FIRST COUNT STEP` */
import { BATCHES, makeBrain, SIZES, train, type Subject } from '../src/game/consciousness/instrument.ts'
import { examineWith, INSTRUMENTS, separate } from '../src/game/consciousness/instrument2.ts'

/** Readers take the middle of three copies. One held copy is outvoted by the two others, three equal held ones set the value. */
function tripled(s: Subject): Subject {
  return {
    units: 3 * s.units,
    run(x, hold) {
      const inside = hold && Array.from({ length: s.units }, (_, u) => {
        const held = [0, 1, 2].map((k) => hold[3 * u + k]).filter((v) => v !== undefined)
        if (held.length === 2 || held.some((v) => v !== held[0])) throw new Error('this case is not worked out here')
        return held.length === 3 ? held[0] : undefined
      })
      const out = s.run(x, inside)
      return { ...out, state: out.state.flatMap((v) => [v, v, v]) }
    },
  }
}
const [first, count, step] = process.argv.slice(2).map(Number)
for (let i = 0; i < count; i++) {
  const seed = first + i * step
  const size = SIZES[seed % SIZES.length]
  const subject = tripled(separate(train(makeBrain(seed, 'shared', 'own', size), seed, BATCHES), seed))
  for (const instrument of INSTRUMENTS) console.log(JSON.stringify({ seed, size, route: 'shared', bets: 'own', storage: 'separate-copies', ...examineWith(subject, instrument, seed) }))
}
