/** Summary of docs/data/hc20-filter.json, 40 seeds. Scores for 0, 5, 10 and 20 extra processes; without extra ones the kind makes no difference. */
export const RECORDED_FILTER: { scores: { label: string; worth: (number | null)[] }[]; followed: { label: string; share: number }[] } = {
  scores: [
    { label: 'Truthful, filter open', worth: [1.962, 2.389, 2.462, 2.501] },
    { label: 'Truthful, trust', worth: [2.309, 2.486, 2.528, 2.513] },
    { label: 'Phantoms, filter open', worth: [1.962, 1.586, 1.249, 0.978] },
    { label: 'Phantoms, trust', worth: [2.309, 2.513, 2.482, 2.486] },
    { label: 'Phantoms, trust swapped', worth: [null, 1.106, 1.145, 1.076] },
    { label: 'Static, filter open', worth: [1.962, 1.638, 1.314, 1.023] },
    { label: 'Static, trust', worth: [2.309, 2.427, 2.480, 2.410] },
  ],
  followed: [
    { label: 'With its filter', share: 0.858 },
    { label: 'The same creature, filter taken away', share: 0.659 },
    { label: 'Raised without a filter', share: 0.628 },
  ],
}
