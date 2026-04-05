export const STUDY_THEME = {
  colors: {
    sky: 0xf5f8ff,
    haze: 0xd8e3ff,
    mint: 0xe1fbf3,
    gold: 0xffc75a,
    coral: 0xff7d66,
    indigo: 0x4361ee,
    violet: 0x8b5cf6,
    cyan: 0x12bfe6,
    leaf: 0x29c784,
    ink: 0x1d2c57,
    inkSoft: 0x62759c,
    paper: 0xffffff,
    paperAlt: 0xf7faff,
    paperBlue: 0xf7faff,
    paperMint: 0xf1fff7,
    paperWarm: 0xfff7e6,
    paperRose: 0xffeff3,
    paperViolet: 0xf5efff,
    border: 0xd6e0f5,
    borderStrong: 0xeaf0ff,
    shadow: 0x7c8db6,
    good: 0x18ad6d,
    bad: 0xe65555,
    warm: 0xffdd94
  },
  fonts: {
    display: '"Arial Rounded MT Bold", "Trebuchet MS", "Avenir Next", sans-serif',
    body: '"Trebuchet MS", "Avenir Next", "Segoe UI", sans-serif',
    numbers: '"Avenir Next", Verdana, Geneva, sans-serif'
  }
};

export const MODE_COPY = {
  match: {
    label: 'Match Rush',
    blurb: 'Snap pairs fast. Misses shave time and recycle weak cards.',
    tutorialTitle: 'Pair. Lock. Repeat.',
    tutorialSteps: [
      'Tap one term on the left, then its match on the right.',
      'Correct pairs add score, streak, and bonus time.',
      'Wrong pairs cost time and push weak cards back into the queue.'
    ]
  },
  flash: {
    label: 'Flash Streak',
    blurb: 'Protect the streak with fast four-choice recall.',
    tutorialTitle: 'Read. Recall. Commit.',
    tutorialSteps: [
      'Read the prompt and hit the best answer before time bleeds.',
      'Long streaks raise the score band and charge focus faster.',
      'Misses cost time, so keep the run readable before chasing speed.'
    ]
  }
};

export function formatModeLabel(mode) {
  return MODE_COPY[mode]?.label ?? mode;
}
