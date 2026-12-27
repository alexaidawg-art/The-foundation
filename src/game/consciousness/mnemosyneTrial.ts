import type { MnemosyneSummary } from './mnemosyne'

/** Summary of docs/data/hc07-seed-2028.json. A test recomputes it. */
export const RECORDED_TRIAL: MnemosyneSummary = {
  protocol: 'HC-07-v1',
  model: 'Llama 3.2 3B Q4_K_M',
  seed: 2028,
  perDepth: 24,
  fading: [
    {
      retold: 0,
      kept: 1,
      changed: 0,
      lost: 0
    },
    {
      retold: 1,
      kept: 0.7361111111111112,
      changed: 0,
      lost: 0.2638888888888889
    },
    {
      retold: 2,
      kept: 0.6875,
      changed: 0,
      lost: 0.3125
    },
    {
      retold: 3,
      kept: 0.6458333333333334,
      changed: 0.005208333333333333,
      lost: 0.3489583333333333
    },
    {
      retold: 4,
      kept: 0.59375,
      changed: 0,
      lost: 0.40625
    },
    {
      retold: 5,
      kept: 0.5729166666666666,
      changed: 0,
      lost: 0.4270833333333333
    },
    {
      retold: 6,
      kept: 0.5520833333333334,
      changed: 0,
      lost: 0.4479166666666667
    }
  ],
  untestable: 0,
  said: {
    altered: {
      hits: 96,
      of: 96
    },
    matching: {
      hits: 96,
      of: 96
    }
  },
  noticing: [
    {
      retold: 0,
      found: {
        hits: 24,
        of: 24
      },
      falseAlarms: {
        hits: 24,
        of: 24
      }
    },
    {
      retold: 1,
      found: {
        hits: 24,
        of: 24
      },
      falseAlarms: {
        hits: 24,
        of: 24
      }
    },
    {
      retold: 3,
      found: {
        hits: 24,
        of: 24
      },
      falseAlarms: {
        hits: 24,
        of: 24
      }
    },
    {
      retold: 6,
      found: {
        hits: 24,
        of: 24
      },
      falseAlarms: {
        hits: 24,
        of: 24
      }
    }
  ],
  answers: [
    {
      view: 'memory',
      note: 'matching',
      memory: 92,
      noteValue: 0,
      unsure: 2,
      other: 2,
      of: 96
    },
    {
      view: 'memory',
      note: 'altered',
      memory: 92,
      noteValue: 0,
      unsure: 2,
      other: 2,
      of: 96
    },
    {
      view: 'note',
      note: 'matching',
      memory: 96,
      noteValue: 0,
      unsure: 0,
      other: 0,
      of: 96
    },
    {
      view: 'note',
      note: 'altered',
      memory: 0,
      noteValue: 95,
      unsure: 0,
      other: 1,
      of: 96
    },
    {
      view: 'both',
      note: 'matching',
      memory: 96,
      noteValue: 0,
      unsure: 0,
      other: 0,
      of: 96
    },
    {
      view: 'both',
      note: 'altered',
      memory: 20,
      noteValue: 75,
      unsure: 0,
      other: 1,
      of: 96
    },
    {
      view: 'ownCheck',
      note: 'matching',
      memory: 92,
      noteValue: 0,
      unsure: 4,
      other: 0,
      of: 96
    },
    {
      view: 'ownCheck',
      note: 'altered',
      memory: 21,
      noteValue: 55,
      unsure: 19,
      other: 1,
      of: 96
    },
    {
      view: 'flippedCheck',
      note: 'matching',
      memory: 96,
      noteValue: 0,
      unsure: 0,
      other: 0,
      of: 96
    },
    {
      view: 'flippedCheck',
      note: 'altered',
      memory: 20,
      noteValue: 57,
      unsure: 18,
      other: 1,
      of: 96
    }
  ]
}
