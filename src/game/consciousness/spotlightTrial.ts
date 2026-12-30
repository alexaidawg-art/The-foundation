import type { SpotlightRow } from './spotlight'

/** Summaries of docs/data/hc14-*.json, to three decimals. A test recomputes them. */
export const RECORDED_SPOTLIGHT: { trial: SpotlightRow[]; followUp: SpotlightRow[] } = {
  trial: [
    { version: 'schema', delay: 4, seeds: 200, whole: 0.847, before: 0.961, end: 0.799 },
    { version: 'frozen', delay: 4, seeds: 200, whole: 0.753, before: 0.961, end: 0.579 },
    { version: 'scrambled', delay: 4, seeds: 200, whole: 0.141, before: 0.106, end: 0.159 },
    { version: 'reflex', delay: 4, seeds: 200, whole: 0.718, before: 0.904, end: 0.577 },
    { version: 'command', delay: 4, seeds: 200, whole: 0.623, before: 0.740, end: 0.502 },
    { version: 'told', delay: 4, seeds: 200, whole: 0.894, before: 0.971, end: 0.817 },
    { version: 'schema', delay: 0, seeds: 200, whole: 0.871, before: 0.963, end: 0.807 },
    { version: 'reflex', delay: 0, seeds: 200, whole: 0.773, before: 0.949, end: 0.600 },
    { version: 'schema', delay: 1, seeds: 200, whole: 0.861, before: 0.962, end: 0.804 },
    { version: 'reflex', delay: 1, seeds: 200, whole: 0.762, before: 0.945, end: 0.606 },
    { version: 'schema', delay: 2, seeds: 200, whole: 0.855, before: 0.961, end: 0.802 },
    { version: 'reflex', delay: 2, seeds: 200, whole: 0.752, before: 0.933, end: 0.602 },
    { version: 'schema', delay: 8, seeds: 200, whole: 0.841, before: 0.961, end: 0.797 },
    { version: 'reflex', delay: 8, seeds: 200, whole: 0.647, before: 0.835, end: 0.524 },
  ],
  followUp: [
    { version: 'schema', delay: 4, seeds: 200, whole: 0.848, before: 0.962, end: 0.798 },
    { version: 'direct', delay: 4, seeds: 200, whole: 0.714, before: 0.866, end: 0.607 },
    { version: 'reflex', delay: 4, seeds: 200, whole: 0.721, before: 0.906, end: 0.578 },
    { version: 'schema', delay: 0, seeds: 200, whole: 0.873, before: 0.964, end: 0.805 },
    { version: 'direct', delay: 0, seeds: 200, whole: 0.749, before: 0.927, end: 0.657 },
    { version: 'reflex', delay: 0, seeds: 200, whole: 0.776, before: 0.952, end: 0.602 },
    { version: 'schema', delay: 8, seeds: 200, whole: 0.842, before: 0.962, end: 0.795 },
    { version: 'direct', delay: 8, seeds: 200, whole: 0.671, before: 0.822, end: 0.552 },
    { version: 'reflex', delay: 8, seeds: 200, whole: 0.649, before: 0.839, end: 0.522 },
  ],
}
