import type { Hunch } from './hunch'

/** Summary of docs/data/hc20-hunch.json, 80 seeds. `wait`: moments to the first find in a new room. `views`: new squares per 100 moments in which nothing is known. */
export const RECORDED_HUNCH: { hunch: Hunch; wait: number; views: number; worth: number }[] = [
  { hunch: 'none', wait: 21.910, views: 47.71, worth: 2.6686 },
  { hunch: 'presence', wait: 22.301, views: 46.04, worth: 2.6611 },
  { hunch: 'restless', wait: 20.424, views: 73.73, worth: 2.6955 },
  { hunch: 'wander', wait: 15.841, views: 76.91, worth: 2.7219 },
  { hunch: 'steady', wait: 13.633, views: 160.36, worth: 2.7727 },
  { hunch: 'search', wait: 11.463, views: 215.60, worth: 2.8154 },
]

/** Summary of docs/data/hc20-hunch-follow-up.json, 80 other seeds. */
export const RECORDED_FOLLOW_UP: typeof RECORDED_HUNCH = [
  { hunch: 'wander', wait: 16.019, views: 76.53, worth: 2.7323 },
  { hunch: 'steady', wait: 12.902, views: 168.07, worth: 2.7950 },
  { hunch: 'search', wait: 11.630, views: 205.37, worth: 2.7947 },
  { hunch: 'late', wait: 11.491, views: 174.64, worth: 2.7839 },
  { hunch: 'survey', wait: 10.692, views: 261.61, worth: 2.8030 },
]
