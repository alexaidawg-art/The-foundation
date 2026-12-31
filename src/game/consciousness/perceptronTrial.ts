import type { Machine, Teaching } from './perceptron'

/** Summary of docs/data/hc18-perceptron.json: share of right answers. Tasks in the order of TASKS, sizes in the order of SIZES. */
export const RECORDED_PERCEPTRON: { machines: { machine: Machine; right: number[] }[]; loopsCut: number[]; teaching: Record<Teaching, number[]> } = {
  machines: [
    { machine: 'original', right: [0.988, 0.545, 0.483, 0.564, 0.993, 0.673] },
    { machine: 'originalLarge', right: [0.999, 0.864, 0.500, 0.811, 1.000, 1.000] },
    { machine: 'fixedMiddle', right: [1.000, 0.890, 0.501, 0.832, 1.000, 1.000] },
    { machine: 'layered', right: [1.000, 0.967, 0.497, 0.823, 1.000, 0.664] },
    { machine: 'looped', right: [0.999, 0.955, 0.532, 0.807, 1.000, 1.000] },
  ],
  loopsCut: [0.998, 0.728, 0.503, 0.670, 0.870, 0.496],
  teaching: {
    own: [0.812, 0.831, 0.819],
    random: [0.801, 0.784, 0.788],
    shared: [0.726, 0.730, 0.783],
    none: [0.627, 0.687, 0.794],
  },
}
