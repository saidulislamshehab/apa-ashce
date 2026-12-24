# APA ASHCE! (আপা আসছে!)
## Complete Game Design & Mission Specification

**Version:** 1.0 — implementation proposal  
**Platform:** HTML5 browser game, mobile-first  
**Genre:** 2D cartoon arcade / political satire  
**Language:** Bangla-first  
**Orientation:** Vertical portrait (9:16)  
**Technology:** React, Vite, Phaser.js, JavaScript, CSS, LocalStorage  
**Target session:** Approximately 1–2 minutes, excluding retries

> **For Antigravity:** This document specifies the storyline, every mission, controls, visuals, responses, success/failure consequences, audio and implementation expectations. Inspect the existing project before editing. The numbers and timings below are suggested initial balancing values, not already-tested gameplay.
>
> **Setting:** Apa is a fictional satirical cartoon character in an imaginary Bangladesh-inspired border-themed world. The checkpoint, paperwork, machine and comeback are fictional arcade scenarios. Do not simulate actual border procedures, real checkpoints, violence, weapons, injury or real-world confrontation.
>
> **Creative reference:** [Baper Rasta](https://baperrasta.com/) — study its animation timing, expressive character movement, browser-game simplicity, and comedic presentation if accessible. Build an original game; do not copy its characters, assets, music, code, or exact levels.

---

## 1. Core concept

Apa is travelling toward an imaginary border checkpoint in a tiny cartoon vehicle. News of her approach spreads to a nearby village. A friendly local cartoon protagonist called Mama (মামা) must complete five increasingly entertaining, nonviolent arcade challenges to prevent the fictional comeback.

Each completed mission moves the story forward: notice the news, run along the countryside road, match silly cards, fix a cartoon arcade machine, and complete a final comedy meter. Once the player clears all five missions, Apa's vehicle makes an amusing U-turn and leaves. Mama and the villagers celebrate.

### Design principles

- Anyone can open the game URL in Chrome or Safari and play without an app, installation, or account.
- The complete game should be funny, fast, easy, and replayable.
- A first-time player should understand each mission in five seconds or less.
- Use one-finger touch input, mouse support, large buttons and forgiving timing.
- Every success and mistake should produce clear visual feedback and optional funny Bangla audio.
- Use unlimited retries, not an unforgiving game-over system.
- Gameplay is portrait-first. The runner must move UP the screen, never sideways.
- Art, animations, and dialogues should be original and consistent.
- Do not introduce complex puzzles, inventory, real-world security knowledge, combat, backend, or mandatory registration.

### Characters

| Character | Role | Appearance and behavior |
|---|---|---|
| Apa (আপা) | Fictional satirical character | Use the existing authorized cartoon character asset or an original elderly cartoon sprite with exaggerated facial expressions, purple outfit, grey hair and walking stick as a decorative prop. |
| Mama (মামা) | Player | Friendly Bangladeshi cartoon protagonist; recognizable front-facing and rear-facing animations. |
| Announcer | Story narrator | Funny original Bangla narration or speech bubbles. |
| Village NPCs | Background comedy | Tea-stall owners, villagers, and fictional checkpoint workers; simple gestures and reactions. |

### Environment

Use original Bangladesh-inspired cartoon scenery: green fields, banana trees, ponds, small houses, tea stalls, clouds, rickshaws, roads, a fictional booth, and a brightly colored arcade gate. Keep a consistent bold-outline cartoon style with clearly distinguishable interactive objects.

---

## 2. Game flow

~~~text
Open URL → Loading screen → Main menu
    → Opening cinematic (skippable)
    → Mission 1: আপা আসছে!
    → Mission 2: দৌড়াও মামা!
    → Mission 3: কাগজ দেখান!
    → Mission 4: গেটের গণ্ডগোল
    → Mission 5: কামব্যাক ক্যানসেল!
    → Ending cinematic → Victory screen
    → Replay / Share / Main menu

Each mission:
    Intro → Countdown → Active gameplay
       → Success → Next mission
       OR Failure → Retry current mission
       OR Pause → Resume / Restart / Main menu
~~~

### 2.1 Main menu

| Screen region | Content |
|---|---|
| Top | Personal best score; sound toggle |
| Upper middle | Game logo: APA ASHCE! / আপা আসছে! |
| Middle | Animated cartoon village, Mama and Apa |
| Lower middle | Large “খেলা শুরু করুন” button |
| Bottom | “কীভাবে খেলবেন” and satire disclaimer |

- **Start:** Reset the current run, score, and completion ledger. Start the opening cinematic.
- **How to Play:** Show an illustrated guide covering tapping targets, changing lanes, matching cards, tapping lit buttons, and filling a meter.
- **Sound toggle:** Mute/unmute audio immediately; save the preference. Every audio cue also has a visual equivalent.
- **Personal best:** Display the highest score from a completed run.

### 2.2 Opening cinematic

**Duration:** Approximately 6 seconds. Provide “স্কিপ” at all times.

| Time | What happens | Text / optional voice |
|---|---|---|
| 0–1.5 s | Peaceful cartoon village; moving clouds and villagers sipping tea. | None |
| 1.5–3 s | Radio/TV reveals a funny breaking-news notification. | “ব্রেকিং নিউজ!” |
| 3–4.5 s | Apa's tiny vehicle approaches on a fictional road; comedic horn and bouncing vehicle. | “আপা আসছে!” |
| 4.5–6 s | Mama reacts with an exaggerated surprised expression. | “মামা, মিশনের জন্য রেডি তো?” |

Display **“মিশন শুরু করুন”** at the end. Start and skip both lead to Mission 1's introduction, without bypassing its instructions. Do not replay the opening when retrying a mission.

### 2.3 Common mission sequence

1. Show the mission number, title, one Bangla instruction, objective, and a brief visual demonstration.
2. Player taps **“শুরু করুন”**.
3. Display **৩ → ২ → ১ → শুরু!**. The mission timer starts only after the countdown.
4. Enable input; show active HUD with time, progress and lives where applicable.
5. Provide visual/audio feedback after each valid interaction or mistake.
6. Freeze gameplay immediately on success or failure; disable gameplay inputs, timers and spawns.
7. Show a result overlay with a reaction, short Bangla message and appropriate next/retry button.
8. Advance only once when the player presses the next button.

---

## 3. Mission overview

| # | Mission | Gameplay | Success target | Active time | Max score |
|---|---|---|---|---:|---:|
| 1 | আপা আসছে! | Tap binocular icons | Collect 5 | 10 s | 100 |
| 2 | দৌড়াও মামা! | Upward auto-runner; change lanes | Survive with at least 1 heart | 20 s | 100 |
| 3 | কাগজ দেখান! | Match colors and symbols | Correctly match 5 cards | 15 s | 100 |
| 4 | গেটের গণ্ডগোল | Tap the highlighted arcade button | 8 correct taps | 15 s | 100 |
| 5 | কামব্যাক ক্যানসেল! | Tap a large button | Fill 12 segments | 10 s | 100 |
| | **Total** | | **5 missions** | **70 s maximum active time** | **500** |

Missions 1, 3, 4 and 5 finish early if the goal is achieved. Mission 2 lasts 20 active seconds when successful. Instructions, countdowns, cinematics, result screens and retries add to the total session length.

---

## 4. Mission 1 — আপা আসছে!

### 4.1 Story and objective

Mama hears the news that Apa is approaching the imaginary checkpoint. The player must collect five playful binocular icons to reveal the next animated story scene. This is a tap-the-object warm-up, not actual surveillance.

- **Instruction:** “দূরবীন দেখলেই ট্যাপ করুন!”
- **Time:** 10 seconds.
- **Controls:** Tap or click binocular icon.
- **Lives:** None.
- **Progress:** ০/৫ to ৫/৫.

### 4.2 Screen design

- Top: mission title, timer and progress.
- Middle: countryside landscape with a small road and a distant vehicle silhouette.
- Bottom: Mama looking curious.
- Spawn exactly one large binocular icon at a time within the central safe play area.
- Use a soft outline/pulse and a generous touch hitbox. Never hide targets under the HUD or near browser navigation.

### 4.3 Part-by-part gameplay and consequences

| Part | What will happen | What the player does | Consequence |
|---|---|---|---|
| Introduction | Show a demonstration icon appearing. | Tap Start. | Countdown begins. |
| First target | Icon appears in an obvious central position. | Tap it. | Icon pops into stars; progress becomes 1/5; Mama reacts. |
| Next target | New icon appears at a different safe position. | Tap it. | Progress and provisional score increase by one collection. |
| Missed target | An uncollected icon fades after about 1.6 seconds. | Tap the next one. | No life or score deduction; timer continues. |
| Tap empty area | No object selected. | Continue playing. | No penalty. |
| Fifth collection | Final icon bursts into confetti. | No further action required. | Freeze timer; reveal Apa's distant vehicle; mission success. |
| Timeout | Timer ends with fewer than five icons. | Tap Retry. | Show funny failure reaction; reset only this mission. |

### 4.4 Gameplay parameters

- First icon appears immediately when the timer starts.
- After collection, spawn next icon after approximately 150–250 ms.
- If a target expires, respawn promptly, giving extra opportunities.
- One valid tap can collect only one icon. Prevent duplicate pointer events.
- Keep target size at least 48 CSS pixels on small mobile displays, with generous collision area.
- Progress is visible as five pips and a numerical counter.

### 4.5 Audio, animation and messages

| Event | Visual response | Bangla dialogue |
|---|---|---|
| First collection | Mama's eyes widen; stars pop. | “এই তো!” |
| 3/5 | Comic exclamation bubble. | “মামা, আর একটু!” |
| Success | Apa's distant cartoon vehicle appears; Mama celebrates. | “খবর পাওয়া গেছে!” |
| Failure | Mama holds binoculars the wrong way round. | “মামা, চোখ কই?” |

**Success:** Collect five icons within 10 active seconds.  
**Failure:** Timer reaches zero with fewer than five.  
**Score:** Preview 20 points per collection; commit 100 only on success. Failed attempt commits zero.

### 4.6 Story outcome

Show **“মিশন সফল!”**, then **“চলুন, সামনে যাই!”**. Tap **“পরের মিশন”** to transition to Mama preparing to run along the countryside road.

---

## 5. Mission 2 — দৌড়াও মামা!

### 5.1 Story and objective

Mama must travel to the fictional checkpoint along a humorous rural road. This is the game's main action mission, with the most polished movement, funny obstacles and character reactions.

- **Instruction:** “ডানে-বামে যান, বাধা এড়িয়ে চলুন!”
- **Time:** 20 seconds.
- **Controls:** Swipe left/right; tap a lane; click a lane; arrow keys on desktop.
- **Lives:** Three hearts.
- **Success:** Survive all 20 seconds with at least one heart.
- **Direction:** Upwards, in a vertical three-lane runner.

### 5.2 Mandatory gameplay direction

~~~text
          TOP OF SCREEN
        Obstacles appear
         ↓     ↓     ↓

      ┌──────┬──────┬──────┐
      │ LEFT │ MID  │RIGHT │
      │ box  │      │      │
      │      │      │rick- │
      │      │      │shaw  │
      │      │ Mama↑│      │
      └──────┴──────┴──────┘

         BOTTOM OF SCREEN
~~~

Use a 2D overhead or slightly angled view. Mama faces toward the top and remains near the lower center, running automatically. The road, lane markers, environment and obstacles scroll downward to create forward movement. Do not rotate the previous horizontal sprite or reuse horizontal movement logic.

### 5.3 Screen and controls

- The road occupies the central play area. Three lane centers have equal spacing.
- Mama begins in the middle lane at approximately 75–80% of the canvas height.
- Top HUD shows three hearts, time remaining and mission number.
- Tapping a lane selects that lane; swiping changes one lane.
- Desktop arrow keys move one lane; mouse clicks select lanes.
- Lane switching takes approximately 140–200 ms with a small cartoon lean.
- No jumping, holding buttons, crouching or complicated gestures required.
- Disable gameplay scrolling within the canvas, but preserve accessibility outside it.

### 5.4 Part-by-part gameplay and consequences

| Part | What will happen | Player action | Consequence |
|---|---|---|---|
| Introduction | Mama starts centered; a ghost arrow demonstrates lane movement. | Tap Start. | Countdown begins. |
| 0–5 s | Road scrolls slowly; simple obstacle rows occupy one lane. | Move to an empty lane. | Safe pass; hearts unchanged. |
| 5–15 s | Obstacles alternate between lanes. Occasionally two lanes are occupied, with generous warning. | Select a reachable safe lane. | Progress advances; environmental scenery changes. |
| Collision | Mama touches a harmless obstacle. | Continue when recovered. | Lose exactly one heart; brief funny wobble; temporary immunity. |
| 15–20 s | Fictional checkpoint illustration becomes visible in the distance. | Continue dodging. | Announcer encourages player; no sudden speed spike. |
| Success | Timer reaches 20 seconds survived, hearts remain. | No more input required. | Road slows; Mama stops and celebrates. |
| Failure | Third heart lost before finish. | Retry. | Mama dusts himself off, unharmed; restart same mission centered with three hearts. |

### 5.5 Obstacles and reaction consequences

| Obstacle | Graphic | Harmless collision animation |
|---|---|---|
| Banana peel | Large yellow peel | Silly slipping wobble |
| Cardboard box | Brown cartoon box | Box shakes; Mama bounces slightly |
| Pothole | Outlined dark oval | Tiny dust puff |
| Haystack | Rounded straw bundle | Straw particles |
| Rickshaw | Small colorful rickshaw | Funny bell and surprised expression |
| Roadwork cone | Bright orange cone | Cone wobbles |

### 5.6 Fair obstacle generation

- Begin around 260–320 logical pixels/second; adjust downward if players struggle.
- Spawn rows roughly 1.2–1.8 seconds apart, with enough warning from the top.
- Every generated row must leave at least one open lane.
- Ensure that at least one safe lane is reachable from the previous safe path. Never demand impossible rapid movement.
- Use hitboxes slightly smaller than the artwork.
- A collision costs exactly one heart and marks that obstacle as inactive for collision purposes.
- Grant approximately 1.2 seconds of immunity after a collision, indicated by a gentle outline.
- No damage during countdown, pause, result screen, or cinematic.
- Road scrolling must loop seamlessly; use original rear-facing run-cycle sprites.

### 5.7 Audio, animation and messages

| Event | Visual response | Bangla dialogue / audio |
|---|---|---|
| Countdown ends | Running begins. | “দৌড়ান মামা, দৌড়ান!” |
| Lane change | Character leans gently. | Soft movement sound |
| Collision | Heart disappears; character wobbles. | “আরে ভাই, দেখে চলেন!” / “ওরে বাবা!” |
| One heart left | Last heart pulses once. | “মামা, আরেকটু!” |
| Success | Mama stops and gives a thumbs-up. | “মামা পৌঁছে গেছে!” |
| Failure | Mama dusts himself off. | “সমস্যা নাই, আবার দৌড়ান!” |

**Success:** 20 seconds elapsed and lives > 0.  
**Failure:** No lives remain before the finish. If a final collision and finish are processed in the same update, evaluate the collision first and return only one terminal result.  
**Score:** On success, award 60 + floor(remaining hearts × 40 / 3): 3 hearts = 100; 2 hearts = 86; 1 heart = 73. No score is committed on failure.

### 5.8 Story outcome

Mama arrives at the imaginary checkpoint. Apa is at a cartoon desk with a pile of ridiculous colorful cards. Show **“পরের মিশন”** to start the matching challenge.

---

## 6. Mission 3 — কাগজ দেখান!

### 6.1 Story and objective

Apa presents absurd cartoon paperwork at the imaginary checkpoint. Mama must solve a simple visual matching mini-game. These are fictional color-and-symbol cards, not real immigration documents or procedures.

- **Instruction:** “একই রং আর চিহ্নের কার্ডে ট্যাপ করুন!”
- **Time:** 15 seconds.
- **Controls:** Tap/click the correct card.
- **Lives:** None.
- **Progress:** ০/৫ to ৫/৫.

### 6.2 Screen design

- Top: timer and 0/5 counter.
- Upper middle: Apa seated at a cartoon desk, holding colorful cards.
- Middle: one large target card.
- Lower middle: three large response cards positioned within thumb reach.
- Target contains both a color and a simple symbol, such as a star, circle, triangle, heart or leaf.
- Every round has exactly one card that matches BOTH properties.

### 6.3 Part-by-part gameplay and consequences

| Part | What will happen | Player action | Consequence |
|---|---|---|---|
| Introduction | Example target: yellow star. Matching example highlights briefly. | Tap Start. | Countdown begins. |
| First round | Target and three response cards appear. | Select matching card. | Correct card displays a check; progress becomes 1/5. |
| Correct match | A short paper-stamp animation plays. | Continue with next round. | New target and shuffled options appear after 200–300 ms. |
| Incorrect match | Wrong card wiggles and shows a small cross. | Try another option. | Progress stays unchanged; same round remains available. |
| Tap outside cards | Nothing selected. | Continue. | No penalty. |
| Fifth match | A comic “মিলেছে!” stamp appears. | No further action required. | Freeze timer; mission success. |
| Timeout | Timer expires before five matches. | Retry. | Show silly paperwork reaction; reset matching mission only. |

### 6.4 Card generation rules

- Exactly one matching card per round.
- Wrong choices must differ in shape, color, or both.
- Use high contrast, clear shapes and easily distinguishable colors.
- Do not rely on color alone or require reading or memorizing long text.
- Keep cards still until input; avoid click targets moving away.
- Lock correct-answer processing during feedback so a double tap cannot score twice.
- Wrong input may briefly lock feedback for about 200 ms, then allow another try.

### 6.5 Audio, animation and messages

| Event | Visual response | Bangla dialogue |
|---|---|---|
| Correct | Green check; stamp effect. | “মামা, মিলছে!” |
| Incorrect | Cross; confused Apa expression. | “এইটা আবার কী কাগজ!” |
| Success | Silly colorful cards arrange into a neat pile. | “কাগজের খেলা শেষ!” |
| Failure | Desk covered with harmless scattered papers. | “কাগজে গণ্ডগোল! আবার চেষ্টা করেন!” |

**Success:** Five correct matches within 15 active seconds.  
**Failure:** Timer reaches zero with fewer than five.  
**Score:** Preview 20 per match; commit 100 on success. Failed attempt commits zero.

### 6.6 Story outcome

The fictional checkpoint's decorative arcade machine lights up unexpectedly. Mama sees the strange panel and prepares for Mission 4. Display **“পরের মিশন”**.

---

## 7. Mission 4 — গেটের গণ্ডগোল

### 7.1 Story and objective

A fictional cartoon gate prop has a silly malfunction. Mama must complete the decorative arcade panel challenge by tapping illuminated buttons. No realistic gate or border access procedure is represented.

- **Instruction:** “যে বাটন জ্বলবে, সেটাতে ট্যাপ করুন!”
- **Time:** 15 seconds.
- **Controls:** Tap/click highlighted arcade button.
- **Lives:** None.
- **Progress:** ০/৮ to ৮/৮.

### 7.2 Screen design

- Top HUD: timer and progress bar.
- Center: a large cartoon machine with gears, smiling decorative lights and a meter.
- Lower half: three large colored buttons with distinct symbols.
- Example: red circle, yellow star, blue triangle.
- Active button is indicated by a glow, raised appearance and a small pointing arrow.
- Mama and Apa react at the sides without obstructing the controls.

### 7.3 Part-by-part gameplay and consequences

| Part | What will happen | Player action | Consequence |
|---|---|---|---|
| Introduction | One sample button pulses with an arrow. | Tap Start. | Countdown begins. |
| First signal | Exactly one button lights up. | Tap it. | Progress becomes 1/8; meter advances. |
| Next signal | Another button lights after short feedback. | Tap highlighted button. | More progress; gears turn briefly. |
| Wrong button | Unlit button is pressed. | Try highlighted one. | Short boing and wiggle; progress unchanged. |
| No input | Highlight stays visible. | Respond when ready. | Timer continues; no changing pattern to memorize. |
| Eighth correct tap | Panel reaches full progress. | No further input required. | Decorative lights form a smile; success overlay. |
| Timeout | Fewer than eight correct taps. | Retry. | Harmless cartoon bubble puff; reset this mission. |

### 7.4 Fairness rules

- The active button stays highlighted until the correct tap; do not make it vanish quickly.
- Do not require memorization, simultaneous button presses, or specific color knowledge.
- Activate the next target after approximately 150–250 ms; avoid repeated target choices if practical.
- Wrong taps do not subtract progress or lives; the natural time cost is sufficient.
- Prevent rapid double events from counting as two valid taps.
- Keep all buttons large and easy to reach.

### 7.5 Audio, animation and messages

| Event | Visual response | Bangla dialogue |
|---|---|---|
| Correct | Button depresses; gear spins; meter increases. | “হইছে!” |
| Wrong | Comic wiggle and small cross. | “এই বাটন না মামা!” |
| 6/8 | Meter softly glows. | “আর দুইটা!” |
| Success | Machine finishes its funny animated sequence. | “গণ্ডগোল শেষ!” |
| Failure | Bubbles and surprised character expressions. | “মেশিনও কনফিউজড!” |

**Success:** Eight correct taps within 15 active seconds.  
**Failure:** Timer reaches zero with fewer than eight correct taps.  
**Score:** Preview floor(correct taps × 100 / 8); commit 100 on success and zero on failure.

### 7.6 Story outcome

The decorative arcade panel completes its sequence. Apa looks impatient, Mama celebrates briefly, and a giant final challenge meter appears. Show **“শেষ মিশন”**.

---

## 8. Mission 5 — কামব্যাক ক্যানসেল!

### 8.1 Story and objective

Mama must fill a large theatrical comedy meter to trigger the harmless comeback-cancelled animation. This final challenge should feel satisfying, not difficult.

- **Instruction:** “ট্যাপ করে মিটার পূরণ করুন!”
- **Time:** 10 seconds.
- **Controls:** Repeatedly tap/click one large button; optional hold-to-fill accessibility alternative.
- **Lives:** None.
- **Progress:** ০/১২ to ১২/১২.

### 8.2 Screen design

- Top HUD: final mission title, timer.
- Middle: colorful meter divided into twelve segments; show numerical progress and percentage.
- Behind meter: Apa in her tiny cartoon vehicle, reacting as the meter fills.
- Mama stands beside the large button.
- Bottom: prominent **“ট্যাপ করুন!”** button.

### 8.3 Part-by-part gameplay and consequences

| Part | What will happen | Player action | Consequence |
|---|---|---|---|
| Introduction | Giant button bounces to demonstrate the action. | Tap Start. | Countdown begins. |
| Taps 1–3 | Meter begins filling. | Keep tapping at a comfortable pace. | One segment per distinct valid tap. |
| Taps 4–8 | Apa looks confused; decorative vehicle light bounces. | Continue. | Meter advances; encouraging message at halfway. |
| Taps 9–11 | Meter nears full; funny suspense effect. | Complete remaining taps. | Visual progress increases. |
| Tap 12 | Meter fills completely. | Stop tapping. | Lock input, freeze timer, play celebration and transition to ending. |
| Tap elsewhere | No activation. | Tap large button. | No penalty. |
| Timeout | Fewer than twelve taps. | Retry. | Mama stretches his fingers comically; no permanent consequence. |

### 8.4 Accessibility and balancing

- Twelve taps in ten seconds is about 1.2 taps per second. Do not demand faster tapping.
- One physical tap must add only one segment. Handle touch/mouse duplicate events.
- Optional hold-to-fill: increment once every 600–700 ms while held; keep the same maximum of 12 segments.
- Clamp progress to 12; prevent repeated terminal transitions.
- Pause and mute controls remain usable.
- Use gentle meter animation, not intense flashing.

### 8.5 Audio, animation and messages

| Event | Visual response | Bangla dialogue |
|---|---|---|
| Start | Giant button bounce. | “মামা, শুরু করেন!” |
| Halfway | Mama smiles; meter pulse. | “আর অল্প বাকি!” |
| Success | Full meter; confetti. | “মামা, কামব্যাক ক্যানসেল!” |
| Failure | Mama makes a playful confused face. | “আবার চেষ্টা করেন, মামা!” |

**Success:** Twelve valid taps within 10 active seconds.  
**Failure:** Timer reaches zero with fewer than twelve taps.  
**Score:** Preview floor(taps × 100 / 12); commit 100 on success and zero on failure.

### 8.6 Story outcome

The fictional comedy meter triggers the ending cinematic. Apa's small vehicle makes a humorous U-turn and leaves the imaginary scene. All characters remain unharmed.

---

## 9. Ending cinematic and ultimate consequence

**Length:** Approximately 5–7 seconds; allow skip. Play only after all five missions are successfully completed.

| Time | Story event | Visual/audio response |
|---|---|---|
| 0–1.5 s | Final meter displays success. | Gentle glow and original success cue. |
| 1.5–3 s | Apa reacts with exaggerated surprise and confusion. | Animated eyes/eyebrows and comic sound. |
| 3–4.5 s | Apa's tiny vehicle turns around. | Comedic horn; smooth U-turn, no collision or pursuit. |
| 4.5–6 s | Vehicle leaves; Mama and villagers celebrate. | Confetti, cheerful animation, optional “মামা, কামব্যাক ক্যানসেল!” |

If a player fails a mission, the story remains at that mission until retried or left. There is no violent alternative ending or real-world consequence.

### 9.1 Victory screen

Show:
- **“অভিনন্দন!”**
- **“মামা, কামব্যাক ক্যানসেল!”**
- Completed missions: **৫/৫**
- Total score out of 500.
- Personal best.
- Compact per-mission score breakdown.
- **“আবার খেলুন”** — start a fresh run; keep personal best.
- **“বন্ধুদের চ্যালেঞ্জ করুন”** — share score and website URL.
- **“মূল মেনু”** — return to the menu.

Suggested share message:

> “আমি APA ASHCE! গেমের ৫টি মিশন শেষ করেছি! আমার স্কোর: {score}/500। আপনি পারবেন তো? {gameUrl}”

Use Web Share API when supported; otherwise provide a clipboard fallback. Display success only after the action succeeds. Cancelling sharing should not reset the game.

---

## 10. Global consequences, retries, score and difficulty

### 10.1 Consequence matrix

| Event | Player consequence |
|---|---|
| Missed icon (Mission 1) | Miss one opportunity; next target appears. No life lost. |
| Obstacle collision (Mission 2) | Lose one heart; temporary immunity. |
| Third collision | Fail runner; previous successes remain. |
| Wrong card (Mission 3) | No score deduction; same round stays active. |
| Wrong button (Mission 4) | Progress unchanged; correct target stays lit. |
| Duplicate/invalid tap (Mission 5) | Ignore it. |
| Timeout before objective | Current mission fails; no points committed. |
| Successful mission | Commit its score exactly once and unlock next mission. |
| Retry | Clear only current attempt's progress, spawns, timer and lives. |
| Pause | Freeze motion, countdown, obstacles, input and scene-specific audio. |
| Browser tab hidden | Automatically pause; offer resume on return. |
| Quit mid-run | Confirm ending unfinished run; keep saved personal best/preferences. |
| Browser reload | Return to main menu; keep saved preferences and best. |
| All five completed | Save total and best score; begin final cinematic. |

### 10.2 Failure overlay

Show a short funny Bangla line, a harmless character reaction, the attempt's progress, a large **“আবার চেষ্টা করুন”** button, and a smaller **“মূল মেনু”** button. Never force players to restart the whole game after a failed mission. No ads between retries in the MVP.

### 10.3 Scoring

- Maximum total = 500.
- Missions 1, 3, 4 and 5 award 100 points each when completed.
- Mission 2 awards 73, 86 or 100 according to remaining hearts.
- Completed runs range from 473 to 500 points. This intentionally favors casual accessibility over competition; speed bonuses can be considered in a future competitive mode.
- Display provisional points if desired, but do not add them to the committed score until success.
- Track committed scores by mission ID so repeated callbacks cannot double-count.
- Failed attempts add no committed points.
- Update stored personal best only after a completed run.
- Reset run score on replay, not on current mission retry.

### 10.4 Easier-mode option

After two consecutive failures on one mission, offer **“আরও সহজ করে খেলুন”**:
- Mission 1: 15 seconds; larger targets and longer visibility.
- Mission 2: slower scroll and only one obstacle per row.
- Mission 3: 25 seconds.
- Mission 4: 25 seconds.
- Mission 5: 15 seconds and hold-to-fill enabled.

Keep objectives the same. Reset current attempt when changing difficulty. Assisted runs use the same score in this informal MVP; if adding a competitive leaderboard later, separate assisted results.

---

## 11. Detailed audio and animation requirements

Use original funny Bangla voice recordings, authorized sound effects and original music generated through an authorized audio workflow or music supplied by the user from an authorized file library. YouTube and Baper Rasta may be studied for comedic timing and audio inspiration. Do not download protected music from YouTube or other external sources, extract protected clips, or assume viral audio is free to reuse.

### 11.1 Audio event map

| Event | Audio | Sync point |
|---|---|---|
| Menu | Optional light instrumental music | Gentle menu animation |
| Start button | Click/pop | Button compresses |
| Opening | Original breaking-news announcement | Banner appears |
| Apa appears | Comedic horn or surprise effect | Vehicle enters |
| Countdown | Soft ticks | Numbers change |
| Mission 1 collection | Pop, occasional “এই তো!” | Icon bursts |
| Mission 2 lane change | Short movement effect | Character leans |
| Mission 2 collision | Boing, “ওরে বাবা!” | Wobble and lost heart |
| Mission 3 correct | Paper stamp | Check mark |
| Mission 3 wrong | Short comic error | Card wiggle |
| Mission 4 correct | Click/gear sound | Meter advances |
| Mission 4 wrong | Soft boing | Button wiggle |
| Mission 5 tap | Satisfying click | Meter increments |
| Mission success | Brief original success cue | Results panel |
| Mission failure | Friendly reaction | Character shrugs |
| Ending | Cartoon horn and celebration | U-turn and confetti |

### 11.2 Original Bangla dialogue list

- “ব্রেকিং নিউজ! আপা আসছে!”
- “মামা, রেডি তো?”
- “দৌড়ান মামা, দৌড়ান!”
- “ওরে বাবা!”
- “আরে ভাই, দেখে চলেন!”
- “এইটা আবার কী কাগজ!”
- “মামা, মিলছে!”
- “এই বাটন না মামা!”
- “আর একটু!”
- “সাবাশ মামা!”
- “সমস্যা নাই, আবার চেষ্টা করেন!”
- “মামা, কামব্যাক ক্যানসেল!”

Use an original fictional narrator, not a clone or impersonation of a real person's voice. If sound assets are unavailable, retain captions and silent animations until appropriate assets are supplied.

### 11.3 Audio architecture

- Central AudioManager for music, effects and voice.
- Unlock audio only after user interaction; respect browser autoplay restrictions.
- Duck background music during speech; normalize volume.
- Limit overlapping sounds; apply cooldowns to repeated reactions.
- Cancel scheduled audio when exiting a scene or retrying.
- Pause audio when browser tab hides.
- Respect persistent mute preferences.
- Store authorized audio locally in compressed formats; record creator, source and license in AUDIO_CREDITS.md.
- No external YouTube embeds, hotlinks or unverified downloads.

### 11.4 Animation assets

| Asset | Required states |
|---|---|
| Mama (front-facing) | Idle, blink, surprise, confusion, celebration |
| Mama (rear-facing) | Upward run cycle, lane-change lean, collision wobble, finish |
| Apa | Idle, blink, frown, surprise, confusion, comedic departure reaction |
| Vehicle | Approach, idle bounce, U-turn, exit |
| Environment | Clouds, trees, scrolling road, decorative NPCs |
| Game UI | Button bounce, icon pop, progress animation, result transition |

Use original sprites, sprite sheets, texture atlases or tweened sprite parts. Preserve consistent character proportions. Use gentle animation and an optional reduced-motion setting; avoid intense flashing.

---

## 12. Mobile portrait layout and technical implementation

### 12.1 Canvas rules

- Logical game resolution: **540 × 960** or equivalent 9:16.
- Phaser.Scale.FIT and centered alignment.
- On desktop, keep a centered portrait playfield; use surrounding space as a subtle background.
- Account for dynamic browser bars and safe areas on phones.
- Keep HUD in a reserved region and controls away from system/UI edges.
- Check Bangla font rendering and maintain strong color contrast.
- Use large touch targets, labels and symbols in addition to color.
- Prevent scrolling while interacting with game canvas, without disabling zoom throughout the whole website.

### 12.2 Proposed folder structure

Adapt it to existing architecture rather than duplicating currently working modules.

~~~text
public/
  assets/
    characters/
    backgrounds/
    sprites/
    fonts/
    audio/
      music/
      sfx/
      voice/
src/
  components/
    MainMenu.jsx
    GameCanvas.jsx
    ResultScreen.jsx
    HowToPlay.jsx
  game/
    config.js
    scenes/
      BootScene.js
      OpeningScene.js
      Mission1Scene.js
      Mission2Scene.js
      Mission3Scene.js
      Mission4Scene.js
      Mission5Scene.js
      EndingScene.js
    systems/
      RunState.js
      AudioManager.js
      MissionTimer.js
      InputManager.js
      MissionResult.js
    data/
      missionConfig.js
    utils/
      storage.js
  App.jsx
  index.css
README.md
AUDIO_CREDITS.md
APA_ASHCE_MISSIONS.md
~~~

### 12.3 Shared state

~~~js
{
  currentMission: 1,
  status: "intro",
  committedScores: {},
  completedMissions: [],
  retriesByMission: {},
  assistedMissions: [],
  activeTimeMs: 0,
  soundEnabled: true
}
~~~

Allowed gameplay states: intro, countdown, playing, paused, success, failure, finished.

Keep mission-specific counts and lives local to the active scene. Reset on retry. Guard success/failure callbacks so only one terminal transition occurs. Clean up scene timers, input handlers, listeners, tweens, and audio on shutdown. Never mount duplicate Phaser instances when React rerenders.

### 12.4 Persistence

Suggested versioned LocalStorage keys:
- apa-ashce:v1:best-score
- apa-ashce:v1:sound-enabled
- apa-ashce:v1:reduced-motion

Validate stored values; if browser storage is unavailable or corrupt, use defaults without blocking gameplay. No personal information is necessary.

---

## 13. Testing and definition of done

### Functional tests

| Test | Expected result |
|---|---|
| Mission 1: collect five binoculars | Success, exactly 100 committed points. |
| Mission 1: miss icon | New opportunity, no penalty. |
| Mission 1: time expires at 4/5 | Failure and working retry. |
| Runner starts | Player faces upwards, obstacles scroll down. |
| Swipe, tap or use arrow keys | Correct lane chosen smoothly. |
| Generate obstacle rows repeatedly | Always at least one reachable safe lane. |
| Runner collision | Exactly one heart removed; same obstacle cannot hit again. |
| Runner survives with 3 hearts | Mission success and score 100. |
| Runner survives with 1 heart | Success and score 73. |
| Runner loses all hearts before finish | Failure; previous score remains. |
| Wrong card then correct card | Wrong choice does not deduct; correct adds one. |
| Generate card rounds | Exactly one matching choice per round. |
| Five card matches | Mission 3 success, 100 points. |
| Tap unlit button | No progress; target remains highlighted. |
| Eight lit-button taps | Mission 4 success, 100 points. |
| Twelve final taps | Mission 5 success, 100 points. |
| Duplicate pointer/click events | No duplicated actions or scores. |
| Complete all missions | One ending, victory screen, score sum, five completed missions. |
| Retry several times | No duplicate scenes, listeners, timers or audio. |
| Pause and hide tab | Timer and interactions stop. |
| Reload after winning | Personal best and mute preference remain if storage is available. |

### Browser and device checks

- Test viewports: 360×640, 375×667, 390×844, 393×852, 412×915, 430×932, tablets and desktop.
- Test Chrome, Safari, Firefox and Edge wherever available, including mobile Chrome and iPhone Safari.
- Verify all screens and missions are portrait-oriented, including wide desktop view.
- Verify Bangla readability, large touch areas, accurate input after resize, absence of clipped buttons, and no horizontal scrolling.
- Check that gameplay works if audio files fail or LocalStorage is blocked.
- Test mute, pause/resume, score persistence, sharing fallback and repeated replay.
- Test low-end phones when available. Clearly document any device/browser not actually tested.

### Playtesting goal

Ask first-time players to play without coaching. Aim for them to understand each mission within five seconds and finish within one or two attempts per mission. If they struggle, increase time, enlarge targets, slow obstacles or simplify effects. Entertainment is more important than difficulty.

### Acceptance checklist

- [ ] All five missions work in one continuous playable run.
- [ ] Every action produces its specified consequence.
- [ ] Success, failure, retry and next mission transitions work.
- [ ] The runner moves upwards in a portrait three-lane playfield.
- [ ] Missions use easy one-finger or desktop mouse input.
- [ ] Character animations and funny Bangla feedback are consistent.
- [ ] Audio is synchronized; all included assets are authorized.
- [ ] Mission score commits exactly once.
- [ ] Personal best and mute preference persist when storage is available.
- [ ] Responsive layouts and real gameplay are tested.
- [ ] Production build succeeds without blocking console errors.
- [ ] README and audio credits updated.

---

## 14. Execution instructions for Antigravity

1. Read this entire document and inspect the existing project, assets, React integration, Phaser scenes, scoring, portrait layout and audio manager.
2. Report a brief gap analysis between the existing implementation and this specification.
3. Preserve working features and original game identity. Do not needlessly rewrite unrelated components.
4. Implement each mission sequentially and test it before continuing.
5. Replace sideways running with the specified vertical forward runner.
6. Integrate the authorized Apa sprite and original character animations throughout the relevant scenes.
7. Implement the exact Bangla instructions, story progression, reaction consequences and result logic.
8. Use only authorized audio assets. If unavailable, retain visual/caption cues and report the missing audio.
9. Test the complete game on representative screen sizes; fix discovered issues.
10. Run the production build and provide a final report of implemented features, test results, limitations, asset gaps and balancing changes.

Implement a real working browser game, not just a mockup or landing page. Do not commit, push or deploy without the project owner's explicit permission.

**Final design direction:** A funny, original Bangladesh-inspired 2D arcade game with a fictional border storyline, one polished upward-running mission, four easy tapping challenges, expressive cartoon character reactions, and a harmless comedic ending.
haha
