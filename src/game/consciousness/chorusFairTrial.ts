import type { Design, Task } from './chorusFair'

/** Summary of docs/data/hc19-fair.json, 32 seeds: worth per 100 moments, by processes really running and by design. */
export const RECORDED_FAIR: { number: Record<Task, number[]>; designs: Record<Design, Record<Task, number>> } = {
  number: { choosy: [-0.294, -0.077, 0.194, 0.598, 1.183, 1.935], simple: [0.167, 0.530, 0.966, 1.453, 2.012, 2.660] },
  designs: {
    shared: { choosy: 1.935, simple: 2.660 }, fusion: { choosy: 1.810, simple: 2.536 }, votes: { choosy: 1.167, simple: 2.508 },
    beat: { choosy: 0.892, simple: 1.882 }, turns: { choosy: 1.099, simple: 2.303 },
  },
}
