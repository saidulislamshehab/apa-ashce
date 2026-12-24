# Audio Credits — APA ASHCE! | আপা আসছে!

All audio assets bundled in this repository are **100% original, royalty-free synthesized audio** generated locally for this project. No copyrighted viral meme clips, YouTube audio streams, or real political figure voice recordings are used.

## Music (`public/assets/audio/music/`)

| File | Description | License / Source | Size |
| --- | --- | --- | --- |
| `menu-theme.wav` | Original Bangladeshi folk-inspired seamless loop (*dotara*-style plucked D-major pentatonic melody + *tabla*-inspired percussion) | Original procedural synthesis (CC0 / Project-owned) | 245.9 kB |
| `suspense-loop.wav` | Original comedic pizzicato suspense loop for Opening Cinematic & Mission 5 | Original procedural synthesis (CC0 / Project-owned) | 113.7 kB |
| `victory-fanfare.wav` | Original upbeat festive celebration fanfare | Original procedural synthesis (CC0 / Project-owned) | 51.6 kB |

## Ambience (`public/assets/audio/ambient/`)

| File | Description | License / Source | Size |
| --- | --- | --- | --- |
| `rural-morning.wav` | Soft tropical village morning breeze with gentle cartoon bird chirps | Original procedural synthesis (CC0 / Project-owned) | 187.5 kB |

## Sound Effects (`public/assets/audio/sfx/`)

| File | Usage | License / Source | Size |
| --- | --- | --- | --- |
| `rickshaw-bell.wav` | Double-ring rickshaw bell (*tring-tring!*) | Original procedural synthesis | 17.2 kB |
| `slip.wav` | Cartoon banana-peel slip slide whistle (Mission 2) | Original procedural synthesis | 13.2 kB |
| `paper-flip.wav` | Crisp card/paper rustle (Mission 3) | Original procedural synthesis | 4.4 kB |
| `stomp.wav` | Grumpy foot stomp thud (Apa reaction & collisions) | Original procedural synthesis | 7.5 kB |
| `engine-putt.wav` | Comical cartoon vehicle putt-putt engine (Intro) | Original procedural synthesis | 20.4 kB |
| `turnaround.wav` | Screech & upward zip vehicle U-turn (Ending) | Original procedural synthesis | 15.7 kB |
| `mechanical-clunk.wav` | Malfunctioning gate gear clunk (Mission 4) | Original procedural synthesis | 5.7 kB |
| `footstep.wav` | Soft cartoon running footstep (Mission 2) | Original procedural synthesis | 2.5 kB |

Plus lightweight real-time Web Audio API UI/arcade tones in `src/utils/audio.js` (`playClick`, `playStart`, `playToggle`, `playWhistle`, `playBoing`, `playHorn`, `playNewsAlert`, `playPop`, `playJump`, `playWrong`, `playCountdownTick`, `playCelebrate`, `playFail`, `playVictoryFanfare`).

## Bengali Voice Dialogues

Bengali dialogues are delivered via the browser-native **Web Speech API (`speechSynthesis`)** targeting `bn-BD` / `bn` voices (with silent graceful fallback on browsers/devices lacking a Bengali voice pack). No real political figure's voice is imitated or cloned.

## Comedic Meme-Style Reaction Clips (`public/assets/audio/memes/`)

All 11 normalized clips below are **100% original procedural synthesis** (peak-normalized to `0.8`, 16 kHz mono WAV, ~326 kB total), inspired by classic South Asian TV-serial drama, dhol/tabla celebration rhythms, and cartoon slapstick timing — zero copyrighted viral meme clips redistributed.

| File | Trigger Event | Duration | Size |
| --- | --- | --- | --- |
| `apa-dramatic-dun.wav` | Apa appears (`IntroScene` & `MenuScene`) — dramatic serial *dun-dun-DUN!* | 1.35s | 42.2 kB |
| `breaking-news-bd.wav` | Opening breaking-news alert (`IntroScene`) | 1.05s | 32.9 kB |
| `lane-whoosh-a.wav` / `lane-whoosh-b.wav` | Randomized lane switching (`Mission2Scene`) | 0.16s | 5.0 kB each |
| `hit-boing-bonk.wav` / `hit-ouch-twang.wav` | Randomized obstacle hit reaction (`Mission2Scene`) | 0.32–0.36s | 10–11.3 kB |
| `lose-sad-shehnai.wav` / `fail-meme-waah.wav` | Randomized mission fail sting (`Mission1`–`Mission5`) | 0.95–1.38s | 29.7–43.2 kB |
| `mission-win-dhol.wav` | Mission completed celebratory dhol burst (`Mission1`–`Mission5`) | 1.05s | 32.9 kB |
| `departure-zip.wav` | Apa's VIP car turnaround & exit (`EndingScene`) | 0.75s | 23.5 kB |
| `victory-bhangra-dhol.wav` | Final victory celebration dhol + melody (`EndingScene`) | 2.87s | 89.7 kB |

## External Audio Status

No external YouTube, viral meme, or third-party voice-actor clips were downloaded, hotlinked, or embedded, because viral YouTube meme clips generally lack verified licenses for redistribution in public web games. Verified CC0/royalty-free alternatives can be sourced from [Freesound.org](https://freesound.org/) (CC0 filter), [Pixabay Audio](https://pixabay.com/sound-effects/), or [Mixkit](https://mixkit.co/free-sound-effects/cartoon/), and custom studio-recorded Bangla meme voice clips can be dropped directly into `public/assets/audio/memes/` or `public/assets/audio/voice/` and registered in `src/utils/AudioManager.js`.
