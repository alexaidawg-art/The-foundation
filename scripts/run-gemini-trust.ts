/** Run once only after the public plan/implementation commit. Node 24+. */
import { writeFileSync } from 'node:fs'
import { abstainTrial, reportTrial, hunchTrial, TRUST_SEEDS, REPORT_WORLDS, ABSTAIN_POLICIES,
  REPORT_POLICIES, HUNCH_POLICIES, pairedInterval } from '../src/game/consciousness/geminiTrust.ts'

const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
const A = TRUST_SEEDS.flatMap(abstainTrial)
const R = TRUST_SEEDS.flatMap(seed => REPORT_WORLDS.flatMap(kind => reportTrial(seed, kind)))
const H = TRUST_SEEDS.flatMap(hunchTrial)
const store = (name: string, rows: unknown[]) =>
  writeFileSync('docs/data/gemini-' + name + '.json', '[\n' + rows.map(r => JSON.stringify(r)).join(',\n') + '\n]\n')
store('abstention', A)
store('dynamic-trust', R)
store('hunch-gate', H)
const lossA = (seed: number, policy: typeof ABSTAIN_POLICIES[number]) =>
  mean(A.find(r => r.seed === seed && r.policy === policy)!.costs.map(r => r.loss))
const lossH = (seed: number, policy: typeof HUNCH_POLICIES[number]) =>
  mean(H.find(r => r.seed === seed && r.policy === policy)!.rows.map(r => r.loss))
console.log('Abstention primary: fixed minus learned', pairedInterval(TRUST_SEEDS.map(seed => lossA(seed, 'fixed') - lossA(seed, 'learned'))))
for (const policy of ABSTAIN_POLICIES) {
  const rr = A.filter(r => r.policy === policy)
  console.log('abstention', policy, JSON.stringify({
    loss: mean(rr.map(r => mean(r.costs.map(c => c.loss)))),
    expectedLoss: mean(rr.map(r => mean(r.costs.map(c => c.expectedLoss)))),
    brier: mean(rr.map(r => r.confidenceBrier)), calibrationMse: mean(rr.map(r => r.calibrationMse)),
    costs: rr[0].costs.map((c, i) => ({ c: c.c, loss: mean(rr.map(r => r.costs[i].loss)),
      audits: mean(rr.map(r => r.costs[i].audits)), boundaryMismatch: mean(rr.map(r => r.costs[i].boundaryDisagree)) })),
  }))
}
const brierR = (seed: number, policy: typeof REPORT_POLICIES[number]) =>
  R.find(r => r.kind === 'reverse' && r.seed === seed && r.policy === policy)!.after.brier
console.log('Dynamic trust primary: cumulative minus EMA post-change Brier', pairedInterval(TRUST_SEEDS.map(s => brierR(s, 'cumulative') - brierR(s, 'ema'))))
for (const kind of REPORT_WORLDS) for (const policy of REPORT_POLICIES) {
  const rr = R.filter(r => r.kind === kind && r.policy === policy)
  console.log('trust', kind, policy, JSON.stringify({
    brier: mean(rr.map(r => r.after.brier)), sourceBrier: mean(rr.map(r => r.after.sourceBrier)),
    reliabilityMse: mean(rr.map(r => r.after.reliabilityMse)), accuracy: mean(rr.map(r => r.after.accuracy)),
    earlySign: mean(rr.map(r => r.early.signAccuracy)), lateSign: mean(rr.map(r => r.late.signAccuracy)),
    priorSign: mean(rr.map(r => r.before.signAccuracy)), recoveryRate: mean(rr.map(r => Number(r.recovered))),
    recoveryDelay: mean(rr.map(r => r.recoveryDelay)), resetsBefore: mean(rr.map(r => r.resetsBefore)),
    resetsAfter: mean(rr.map(r => r.resetsAfter)),
  }))
}
console.log('Hunch primary: fixed minus learned', pairedInterval(TRUST_SEEDS.map(seed => lossH(seed, 'fixed') - lossH(seed, 'learned'))))
for (const policy of HUNCH_POLICIES) {
  const rr = H.filter(r => r.policy === policy)
  console.log('hunch', policy, JSON.stringify({
    loss: mean(rr.map(r => mean(r.rows.map(x => x.loss)))),
    expectedLoss: mean(rr.map(r => mean(r.rows.map(x => x.expectedLoss)))),
    brier: mean(rr.map(r => r.calibrationBrier)),
    rows: rr[0].rows.map((r, i) => ({ reliability: r.reliability, loss: mean(rr.map(x => x.rows[i].loss)),
      switches: mean(rr.map(x => x.rows[i].switches)), errors: mean(rr.map(x => x.rows[i].wrong)),
      avoidable: mean(rr.map(x => x.rows[i].avoidableSwitches)) })),
  }))
}
