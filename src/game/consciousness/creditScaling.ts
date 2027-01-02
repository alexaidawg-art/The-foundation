import { deriveSeed, seededRandom } from './random.ts'

export const WIDTHS = [16, 64, 256, 1000] as const
export const CREDIT_ARMS = ['global', 'eligibility', 'local', 'interaction', 'frozen'] as const
export type CreditArm = typeof CREDIT_ARMS[number]
export const CREDIT_STEPS = 1800
export const CREDIT_EXAM = 128
export const CREDIT_INTERVAL = 180
const DELAY = 4
const RATE = 0.6
const SIGMA = 0.75
const DECAY = 0.9 ** DELAY

interface Example { x: number[]; target: number }
export interface CreditResult {
  seed: number; width: number; arm: CreditArm; curve: number[]; auc: number;
  final: number; threshold: number | null; trainingAccuracy: number;
  steps: number; learnedParameters: number; updateTerms: number;
  decisionTerms: number; perturbationTerms: number; creditTermsStored: number;
  featureAffineTerms: number;
}

/** Fresh continuous samples; parity depends on two signs, not magnitude/nuisance. */
export function makeCreditExamples(seed: number, count: number, exam: boolean): Example[] {
  const rng = seededRandom(deriveSeed(seed, exam ? 901 : 900))
  return Array.from({ length: count }, () => {
    const a = rng() < 0.5 ? -1 : 1, b = rng() < 0.5 ? -1 : 1
    return { x: [a * (0.75 + 0.5 * rng()), b * (0.75 + 0.5 * rng()),
      (2 * rng() - 1) * (exam ? 1.4 : 1), (2 * rng() - 1) * (exam ? 1.4 : 1)],
    target: Number(a === b) }
  })
}
function features(seed: number, width: number, rows: Example[]): Float64Array[] {
  const rng = seededRandom(deriveSeed(seed, 44))
  const ws = Array.from({ length: width }, () => Array.from({ length: 5 }, () => 2 * rng() - 1))
  const scale = 1 / Math.sqrt(width)
  return rows.map(({ x }) => Float64Array.from(ws, w => Math.tanh(w[4] + w[0]*x[0] + w[1]*x[1] + w[2]*x[2] + w[3]*x[3]) * scale))
}
function dot(w: Float64Array, x: Float64Array): number {
  let z = 0
  for (let i = 0; i < w.length; i++) z += w[i] * x[i]
  return z
}
function sigmoid(x: number): number { return 1 / (1 + Math.exp(-x)) }
function assess(w: Float64Array, xs: Float64Array[], rows: Example[]): number {
  let hit = 0
  for (let i = 0; i < rows.length; i++) {
    const z = dot(w, xs[i])
    hit += z === 0 ? 0.5 : Number(Number(z > 0) === rows[i].target)
  }
  return hit / rows.length
}

/** At trial end the only observed teaching feedback is scalar correctness.
 * Binary correctness plus the chosen action reconstructs the label exactly.
 * This is deliberately a single-decision delayed-feedback toy, not a full RL agent.
 */
function learn(seed: number, width: number, arm: CreditArm, train: Example[], exam: Example[],
  xTrain: Float64Array[], xExam: Float64Array[]): CreditResult {
  const prior = arm === 'interaction', n = prior ? 1 : width
  if (prior) {
    xTrain = train.map(e => Float64Array.of(e.x[0] * e.x[1]))
    xExam = exam.map(e => Float64Array.of(e.x[0] * e.x[1]))
  }
  const w = new Float64Array(n), delta = new Float64Array(n)
  const actionRng = seededRandom(deriveSeed(seed, 45))
  const perturb = seededRandom(deriveSeed(seed, 46))
  const curve = [assess(w, xExam, exam)]
  let successes = 0
  for (let t = 0; t < train.length; t++) {
    const x = xTrain[t]
    let z = dot(w, x)
    if (arm === 'global') {
      for (let i = 0; i < n; i++) {
        delta[i] = perturb() < 0.5 ? -1 : 1
        z += SIGMA * delta[i] * x[i]
      }
    }
    const p = sigmoid(z)
    const action = Number(actionRng() < p)
    const reward = Number(action === train[t].target)
    successes += reward
    // Feedback arrives after DELAY irrelevant ticks. No additional observation,
    // action or reward during delay. The perturbation signs or decision trace
    // persist until feedback. Local retains x and p, then infers the binary target.
    if (arm === 'global') {
      const step = RATE * (reward - 0.5) / Math.sqrt(n)
      for (let i = 0; i < n; i++) w[i] += step * delta[i]
    } else if (arm === 'eligibility') {
      const step = RATE * (2 * reward - 1) * (action - p) * DECAY
      for (let i = 0; i < n; i++) w[i] += step * x[i]
    } else if (arm !== 'frozen') {
      const inferred = reward === 1 ? action : 1-action
      const step = RATE * (inferred - p)
      for (let i = 0; i < n; i++) w[i] += step * x[i]
    }
    if ((t + 1) % CREDIT_INTERVAL === 0) curve.push(assess(w, xExam, exam))
  }
  const index = curve.findIndex(v => v >= 0.8)
  return { seed, width, arm, curve,
    auc: (curve.slice(1, -1).reduce((a, b) => a + b, 0) + (curve[0] + curve.at(-1)!) / 2) / (curve.length - 1),
    final: curve.at(-1)!, threshold: index < 0 ? null : index * CREDIT_INTERVAL,
    trainingAccuracy: successes / train.length, steps: train.length,
    learnedParameters: arm === 'frozen' ? 0 : n,
    updateTerms: arm === 'frozen' ? 0 : train.length * n,
    decisionTerms: train.length * n, perturbationTerms: arm === 'global' ? train.length * n : 0,
    creditTermsStored: arm === 'frozen' ? 0 : n,
    featureAffineTerms: prior ? 0 : train.length * width * 4
  }
}
export function runCredit(seed: number): CreditResult[] {
  const train = makeCreditExamples(seed, CREDIT_STEPS, false)
  const exam = makeCreditExamples(seed, CREDIT_EXAM, true)
  return WIDTHS.flatMap(width => {
    const xf = features(seed, width, train), xe = features(seed, width, exam)
    return CREDIT_ARMS.map(arm => learn(seed,width,arm,train,exam,xf,xe))
  })
}
