# Streak Match

Streak Match is a study-first Playforge mini game built around short retrieval loops. Pick a subject deck, jump into either a pair-matching rush or a multiple-choice streak mode, and chase personal bests while weak cards surface again until they stick.

## What's in the build

- Four reusable study decks that work across both modes
- `Match Rush` for clean term-to-definition pairing
- `Flash Streak` for fast four-choice recall
- First-run tutorial overlays for each mode
- Daily challenge rotation, score tracking, and local study streaks
- Item mastery tracking so missed cards come back sooner
- Runtime synth feedback and touch/mouse-friendly card layouts

## Controls

- `Mouse` or touch: select cards / answers
- `1-4`: answer flash cards from the keyboard
- `Esc`: return to the menu during a run

## Run locally

```bash
npm install
npm run dev
```

## Tech

- Phaser 3
- Vite
- Procedural UI and runtime synth audio
