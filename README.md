# APA ASHCE? — The Great Escape (আপা আসছে?)

A satirical, fast-paced, humorous 3D browser-based arcade car-chase game set in a stylized fictional version of Bangladesh. Built with **React**, **TypeScript**, **Vite**, **Three.js**, **Rapier3D**, **Zustand**, **Howler.js**, **Node.js/Express**, and **MongoDB**.

> **Disclaimer:** Purely fictional satire created strictly for entertainment. No real persons or physical injuries are depicted.

---

## Features

- **Real-time 3D arcade driving** with elevated third-person chase camera, dynamic FOV, drift slip angles, speed-breaker hops, mud grip loss on heavy vehicles, nitro bursts, and impact shake.
- **Rapier3D physics** (`@dimforge/rapier3d-compat`) powering deterministic collision extents and crisp vehicle separation.
- **Adaptive Getaway AI** that dodges traffic, makes sudden lane cuts, deploys decoy SUVs (*"ভুল গাড়ি ধরছেন ভাই!"*), triggers tactical nitro bursts, emergency brakes, and U-turn sequences.
- **10 Campaign Missions + Secret Mission + Endless Mode + Daily Challenge (shared seed)**:
  1. December-er Gujob (Airport highway & morning fog)
  2. Dhakar Jam (Crowded urban streets)
  3. Flyover Fand (Branching ramps & barriers)
  4. Mirpurer Mohajam (Narrow gaps, railway crossing, limited nitro)
  5. Gram Banglar Shortcut (Muddy rural roads, goats, bicycles, rain)
  6. Kuashar Raat (Dense night fog, headlights & horn cues)
  7. Ferry Ghat Escape (Ferry terminal & countdown)
  8. Convoy Confusion (Multiple decoys & fuel management)
  9. Operation U-Turn (Dynamic reversals & drifting)
  10. The Final Escape (Armored SUV, all hazards; unlocks **Nightmare Mode**)
  - Secret: **December Mystery**
- **8 Unlockable Vehicles**: Old Sedan, Modified Microbus, Mini Pickup, Fictional Patrol Car, Sports Interceptor, Decorated Local Truck, secret **CNG Legend**, and secret **Turbo Rickshaw**.
- **Authentic Bangladeshi Environments**: Colorful local buses, CNG auto-rickshaws, rickshaws, art-painted trucks, tea stalls, fuchka carts, vegetable markets, Bengali signboards, potholes, speed breakers, railway crossings, paddy fields, and December fog. Authentic left-side driving layout.
- **8+ Humorous Environmental Events** with guaranteed passable gaps.
- **9 Easter Eggs & Achievements** (secret entries remain hidden until discovered).
- **6 Power-Ups**: Nitro Boost, Emergency Repair, Temporary Shield, Super Traction, Route Scanner, Decoy Detector.
- **Ghost Replay** of personal best runs.
- **Bilingual UI (English / বাংলা)** with independent Music, SFX, and Voice volume controls, plus Low/Medium/High graphics presets.
- **Howler.js Audio + Web Audio Fallback** with a configurable manifest (`src/data/audioManifest.ts`) so authorized original voice clips can be dropped in effortlessly without copyrighted files.
- **Global Leaderboard Backend (Node/Express/MongoDB)** with server-side score validation, rate limiting, suspicious score detection, username moderation, duplicate submission protection, and automatic in-memory fallback when MongoDB isn't connected.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Frontend | React 18, TypeScript, Vite 6, Zustand |
| 3D Rendering | Three.js (procedural stylized geometry, CanvasTexture signboards, instanced particles, rain) |
| Physics | Rapier3D (`@dimforge/rapier3d-compat`) |
| Audio | Howler.js + Web Audio API synthesized fallback |
| Backend | Node.js, Express, TypeScript, Zod, Helmet, `express-rate-limit` |
| Database | MongoDB via Mongoose (with graceful in-memory fallback) |

---

## Installation & Local Development

### Prerequisites
- Node.js 18+
- npm 9+
- Optional: MongoDB 6+ (if omitted, the API automatically runs in in-memory mode)

### 1. Install Frontend Dependencies & Run
```bash
npm install
npm run dev
```
Open `http://localhost:5173`.

### 2. Install & Run Backend API (Optional for Online Leaderboard)
```bash
cd server
npm install
cp .env.example .env
npm run dev
```
The API listens on `http://localhost:4000` (Vite automatically proxies `/api` requests during development).

### 3. Production Build
```bash
npm run build         # Typechecks frontend and outputs dist/
npm run server:build  # Compiles Express API to server/dist/
```

---

## Environment Variables

See `.env.example` and `server/.env.example`:

| Variable | Side | Default | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | Frontend | `/api` | Base URL for backend API |
| `PORT` | Backend | `4000` | Express HTTP port |
| `MONGODB_URI` | Backend | *(empty → memory mode)* | MongoDB connection string |
| `CLIENT_ORIGIN` | Backend | `http://localhost:5173` | Allowed CORS origin |
| `RATE_LIMIT_WINDOW_MS` | Backend | `60000` | Rate-limit window in ms |
| `RATE_LIMIT_MAX` | Backend | `120` | General API limit per window |
| `SCORE_SUBMIT_LIMIT_MAX` | Backend | `20` | Score submit limit per window |

---

## Custom Assets & Audio Manifest

All 3D visuals and SFX work out of the box using procedural Three.js geometry and Web Audio synthesis.

- **Authorized Voice Clips**: Place licensed/original `.mp3` files under `public/audio/voice/` and set `enabled: true` inside `src/data/audioManifest.ts`. Never use unauthorized recordings or voice imitations of real people.
- **GLTF/GLB Models**: Custom optimized models can be integrated through `src/game/engine/AssetLoader.ts`.

---

## Backend API Documentation

| Method | Endpoint | Description |
| --- | --- | --- |
| `GET` | `/api/health` | Health check & active DB mode (`mongodb` or `memory`) |
| `GET` | `/api/leaderboard?period=daily\|weekly\|all_time&missionId=&mode=&difficulty=` | Ranked leaderboard entries |
| `POST` | `/api/leaderboard/submit` | Validated score submission (Zod, moderation, anti-cheat bounds, duplicate key guard, rate limit) |
| `GET` | `/api/profile/:username` | Fetch saved player profile |
| `PUT` | `/api/profile/:username` | Update unlocked vehicles / achievements |

---

## Controls

| Action | Desktop | Mobile |
| --- | --- | --- |
| Accelerate | `W` / `↑` | `GAS` button |
| Brake / Reverse | `S` / `↓` | `BRK` button |
| Steer | `A` / `D` or `←` / `→` | Touch arrows / optional tilt |
| Drift / Handbrake | `Space` | `DRIFT` button |
| Nitro Boost | `Shift` | Flame button |
| Horn | `H` | Speaker button |
| Pause | `Esc` | Pause button |

---

## Deployment

- **Frontend (Vercel / Netlify / Cloudflare Pages)**: Build command `npm run build`, output directory `dist`. Set `VITE_API_BASE_URL` to your deployed backend URL.
- **Backend (Render / Railway / Fly.io / VPS)**: Root directory `server`, build command `npm run build`, start command `npm start`. Provide `MONGODB_URI` (e.g., MongoDB Atlas) and `CLIENT_ORIGIN`.
