# APA ASHCE? — interface review

[Desktop menu](ui-review/menu.jpg) · [Campaign](ui-review/campaign.jpg) · [Landscape controls](ui-review/landscape.jpg)

## Findings and changes

| Area | Finding | Implementation |
| --- | --- | --- |
| Startup | Both paths depended on WebGL, and an engine rejected promise only logged to the console. Development remounts could leave an old async startup running. | The HTML shell reports completed image and font loads. Rendering and physics load on demand, with progress based on completed initialization steps. Context loss, failed initialization and render errors lead to retry or a static menu. |
| Main menu | The central glass grid hid the vehicles, secondary destinations competed with Play, and unrelated completions could count toward campaign progress. | The Dhaka artwork loads first. The vehicle button opens a live scene with the equipped model and original environment assets. Campaign count uses the ten standard missions. |
| Campaign | Identical tiles lacked previews. Future rewards were visible in other menus. | Route artwork, difficulty, open or completed state, stars, best score and time use the existing save. The ten standard missions remain playable in any order. Hidden content remains concealed until unlocked. |
| Cinematics | Skip was inside a shrinking letterbox. The HUD and camera needed a clear handoff. | Separate skip control, subtitles, letterboxing, replay and a saved skip preference. The driving clock waits through the introduction and countdown. |
| Driving | Fixed widths, stacked notices and bottom buttons competed with the vehicle. HUD updates also serialized the save, including ghosts. | Corner instruments, priority warnings, safe areas and a temporary HUD store. Portrait guidance pauses the chase on small screens. Touch buttons capture their pointers. |
| Pause | Opening Settings unmounted the engine. The engine hum was the only audio paused, and controls could still affect menus. | Settings opens within Pause. Input resets, the Web Audio context and active clips pause, and the simulation stays mounted. |
| Results | No elapsed time or previous best comparison. Breakdown omitted checkpoints and displayed internal unlock IDs. | Reason-specific finish, named rewards, full score calculation, previous best, time and navigation. Score submission remains explicit. |
| Rankings | An empty successful response could display local results as global. Offline filtering ignored time. Clipboard errors looked successful. | Real top three, ranked rows, username highlighting, server storage status, filtered offline records, retry and honest copy feedback. |
| Preferences | Mixed settings, no master level and limited rendering controls. | Local fonts and shared styles, graphics, audio and gameplay groups, old save defaults, resolution, shadows, effects, camera shake and intro controls. Rendering settings take effect on the next chase. |

## Files

- Startup and navigation use `index.html`, `src/main.tsx` and `src/App.tsx`.
- The screen components in `src/components/` share `UI.tsx`, `Renderer.tsx`, `src/index.css`, `src/panels.css` and `src/drive.css`.
- Engine hooks live in `GameEngine.ts`, `IntroCutsceneEngine.ts`, `ParticleSystem.ts`, `InputManager.ts` and `AudioManager.ts`. The character work in the shared checkout is separate from this UI pass.
- Save compatibility, preferences and online state use `src/store/useGameStore.ts`, `src/types/game.ts` and `src/services/api.ts`. No scoring, traffic AI, physics, mission definitions or server routes were replaced.
- `package.json` and `package-lock.json` add local Fontsource packages for Anton, Barlow Condensed and Hind Siliguri.

## Validation

Chromium testing covered the bilingual menu from 320 × 568 through 1920 × 1080, phone landscape, tablet and desktop layouts. All ten standard missions reached the HUD. Tests exercised the 3D preview, story replay, skip and automatic handoff, driving, pause and settings, restart, loss, victory, next mission, daily and endless starts, and the local leaderboard. A browser test used automated steering and throttle for the win. The engine computed the result. Tests also covered disabled WebGL, context loss and retry, and offline rankings.

The frontend and server builds passed. The production preview opened the menu without requesting Three.js, Rapier or the driving engine. One local Chromium run reached the menu in 259 ms. This single local measurement does not predict deployed load time. Three.js and Rapier still trigger Vite's large chunk warning.

The API was tested with its local in-memory store. MongoDB, the hosted site, physical tilt sensors, hardware GPU performance and other browser engines were not tested. The ranking highlight only applies to matching driver names within the returned entries. A context-loss retry starts a fresh chase.

## Artwork provenance

Both files were created with the built-in imagegen tool and encoded locally as WebP. The mission preview sheet is illustrative. The live preview uses the game's original Three.js factories.

### `public/assets/backgrounds/dhaka.webp`

```text
Create a striking very wide landscape 16:9 cinematic AAA arcade car chase game background artwork, no UI or overlay typography. Art directed detailed stylized 3D game key art with graphic painterly illustrated edges, dynamic angled shot, strong contrast, deep midnight petrol teal shadows, saturated fiery orange horizon and gold. Composition essential: left 38 percent is quiet, very dark blue-black shaded flyover underside and dark wet pavement for later text overlay. On the RIGHT HALF a single iconic large retro 1980s boxy Japanese four door sedan in rich taxi golden yellow orange with twin thin black racing stripes, black grille and black deep dish sporty wheels, ABSOLUTELY NO taxi signage, modified rally street racer, a little battered, green Bengali license plate, blacked-out windows, bright luminous rectangular headlights with warm horizontal streaks. Thrilling close low front three quarter view, pointing to bottom LEFT, entire vehicle visible from x=43% to x=94%, center y=61%, drifting hard towards viewer, sideways spray and sparks, bold silhouette. Behind it receding near the center, a smaller black getaway SUV chasing with red blue emergency lights in spray. Wet dark asphalt with long streaky reflections and angled gold road markings. Above the car on right, distinctly BANGLADESH Dhaka skyline street scene at dusk, huge tropical orange setting sun, teal storm clouds, silhouetted palms, tangled powerlines, city apartment towers, tall mosque minarets, Dhaka elevated concrete flyover. At upper right a prominent overhead green highway sign with white Bengali lettering exactly "ঢাকা" and underneath "DHAKA" with upward arrow. Gorgeous warm edge lighting, cinematic sense of speed. No branding or watermarks, no other text, no titles, no people. Full bleed widescreen.
```

### `public/assets/backgrounds/routes.webp`

```text
One single landscape sprite sheet of 12 different cinematic arcade racing game environment thumbnail illustrations arranged in a precise regular 3 columns by 4 rows grid. Overall aspect 3:2 landscape, each cell 2:1 wide panorama. Every cell fills its rectangle edge to edge with no borders, gutters, typography, UI or text. Match a polished stylized 3D racing game with graphic painterly edges, teal petrol shadows, dramatic luminous sunlight, bold saturated colours. Each cell is a DIFFERENT view of a road in Bangladesh, with eye-catching central landmark. Top row left to right: foggy sunrise airport highway with airliner flying very low overhead, busy daylight Dhaka downtown traffic with green CNG and colorful bus, dramatic elevated flyovers at orange sunset. Second row: a daylight urban train crossing with a train and striped gate, rainy rural green paddy fields road with palms, dense blue night fog highway glowing golden streetlights. Third row: sunset Bangladesh river ferry terminal with large white riverboat, convoy of black SUVs on sunny blue sky expressway, futuristic looping flyover at night with neon red taillight trails. Bottom row: floodlit border checkpoint gates at midnight, small rural tea shop at dawn, golden tropical Dhaka skyline with mosque minarets. Exactly 3 columns and 4 rows, regular grid 12 equal-sized landscape cells. No borders.
```
