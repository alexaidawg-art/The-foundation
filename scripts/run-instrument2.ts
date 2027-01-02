/** HC-25 v2: `node --experimental-strip-types scripts/run-instrument2.ts FIRST COUNT STEP` prints one JSON row per network, storage and instrument. */
import { BATCHES, makeBrain, SIZES, train } from '../src/game/consciousness/instrument.ts'
import { examineWith, INSTRUMENTS, separate, store, STORAGES } from '../src/game/consciousness/instrument2.ts'
const [first, count, step] = process.argv.slice(2).map(Number)
for (let i = 0; i < count; i++) {
  const seed = first + i * step
  const size = SIZES[seed % SIZES.length]
  for (const [route, bets] of [['shared', 'own'], ['private', 'outside']] as const) {
    const brain = train(makeBrain(seed, route, bets, size), seed, BATCHES)
    const all = [...STORAGES.map((storage) => ({ storage: storage as string, subject: store(brain, storage, seed) })), ...(route === 'shared' ? [{ storage: 'separate', subject: separate(brain, seed) }] : [])]
    for (const { storage, subject } of all) for (const instrument of INSTRUMENTS) console.log(JSON.stringify({ seed, size, route, bets, storage, ...examineWith(subject, instrument, seed) }))
  }
}
