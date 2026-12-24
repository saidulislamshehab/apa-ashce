# APA ASHCE! | আপা আসছে!

A humorous, lightweight, Bangladesh-themed 2D browser arcade game built purely for entertainment.

The story follows a fictional cartoon character named **Apa** trying to cross an imaginary border checkpoint while players complete five simple, funny, nonviolent arcade missions. Designed to run directly from a URL on low-end mobile phones, tablets, and desktop browsers with no installation or registration.

## Complete Game Flow

```text
Main Menu
  → Opening Cinematic (IntroScene, skippable)
    → মিশন ১: আপা আসছে! (Binocular Observation)
      → মিশন ২: সীমান্তে দৌড় (Side-Scrolling Runner)
        → মিশন ৩: কাগজ দেখান! (Colour + Symbol Card Match)
          → মিশন ৪: গেটের গণ্ডগোল (Colour/Symbol Arcade Buttons)
            → মিশন ৫: কামব্যাক ঠেকাও! (Rapid Tap Meter)
              → Ending Cinematic (EndingScene)
                → Victory Screen (Score, Best Score, Share, Replay)
```

## Technology Stack

- **React 18** — Thin UI overlay shell (menu, HUD, modals, pause, victory)
- **Vite 6** — Fast dev server & optimized production build with split `phaser` and `react` chunks
- **Phaser 3** — 2D HTML5 game engine (WebGL with automatic Canvas fallback)
- **JavaScript (ES Modules)** & **CSS**
- **Web Audio API** — Zero-download synthesized retro cartoon SFX
- **SVG** — Crisp, lightweight original 2D cartoon characters & props
- **LocalStorage** — Client-side persistence for high scores, mission progress, and mute state

## Local Development

### Prerequisites

- Node.js 18+ (tested with v22.16.0)
- npm 9+

### Setup & Run

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (default: `http://localhost:5173`).

### Optional Scene Testing Query Params

You can jump directly to any scene during QA using `?scene=`:

- `?scene=MENU`
- `?scene=INTRO`
- `?scene=MISSION_1`
- `?scene=MISSION_2`
- `?scene=MISSION_3`
- `?scene=MISSION_4`
- `?scene=MISSION_5`
- `?scene=ENDING`
- `?scene=VICTORY`

### Production Build

```bash
npm run build
npm run preview
```

## Project Architecture

```text
.
├── index.html                  # Title, SEO/Open Graph meta, favicon, Bangla font links
├── vercel.json                 # Vercel SPA rewrites, security headers, asset caching
├── package.json                # Minimal dependencies: phaser, react, react-dom, vite
├── vite.config.js              # Vite config with chunk splitting
├── public/
│   ├── og-preview.svg          # Social sharing preview image (1200x630)
│   └── assets/
│       ├── characters/         # apa-character, guard-mama, player-character, npc-villager
│       └── sprites/            # checkpoint booth, rickshaw, apa-vehicle, binoculars, 4 obstacles
└── src/
    ├── main.jsx                # React root (StrictMode enabled)
    ├── index.css               # Full-viewport mobile-safe CSS reset
    ├── App.jsx                 # Scene overlay router, run tracking, pause & victory flow
    ├── App.css                 # Canvas container & touch-action rules
    ├── components/
    │   ├── GameCanvas.jsx      # Phaser lifecycle owner + tab visibility auto-pause
    │   ├── MainMenuOverlay.*   # Retro cartoon main menu & how-to-play modal
    │   ├── IntroOverlay.*      # Breaking news overlay, skip & ready prompt
    │   ├── MissionHudOverlay.* # Shared HUD (timer, score, pips/lives, pause, win/fail)
    │   └── VictoryOverlay.*    # Final stats, replay, menu, Web Share API + clipboard fallback
    ├── game/
    │   ├── config.js           # Phaser config (AUTO renderer, RESIZE scale, touch/mouse)
    │   ├── createGame.js       # Singleton-guarded factory & safe destroyGame()
    │   ├── EventBus.js         # Decoupled React <-> Phaser event emitter
    │   ├── sceneKeys.js        # Centralized scene key constants
    │   ├── entities/
    │   │   └── CharacterAnimator.js # Reusable tween animation controller (8+ states)
    │   ├── missions/           # Centralized mission configs (mission1–mission5)
    │   └── scenes/             # BaseScene, BootScene, SceneManager, Menu, Intro, M1–M5, Ending, Sandbox
    └── utils/
        ├── audio.js            # Lightweight Web Audio arcade sound synthesizer
        └── storage.js          # Versioned, fail-safe LocalStorage utility
```

## Deploying to Vercel

### Option A: Vercel Dashboard (Recommended)

1. Push this repository to GitHub, GitLab, or Bitbucket.
2. Go to [vercel.com/new](https://vercel.com/new) and import the repository.
3. Vercel automatically detects `vercel.json` (`framework: vite`, `buildCommand: npm run build`, `outputDirectory: dist`).
4. Click **Deploy**.

### Option B: Vercel CLI

```bash
npm i -g vercel
vercel
# For production:
vercel --prod
```

## Disclaimer

This is a purely fictional, nonviolent, satire-based browser game created strictly for entertainment. All characters, dialogues, vehicles, and checkpoints are fictional.
