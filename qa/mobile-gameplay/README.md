# Mobile gameplay layout verification

The local production build passed 13 viewport cases in both Chromium and WebKit. In the six requested portrait sizes, both steering buttons intersected the vehicle health panel before the change. In the corresponding after captures, the buttons cleared that panel by 4.0–7.7 CSS pixels. All seven driving controls measured at least 44 × 44 CSS pixels.

[Before and after at 390 × 844](comparison.png) · [Gameplay screenshot matrix](gameplay-matrix.jpg)

## Production diagnosis

The live HTML referenced `index-BDbV6GYa.js` and `index-CM0abPk-.css`, matching the original local production build. The deployed CSS contained the competing portrait rules. Commit `f458fcd` had introduced a two-row grid and an estimated two-row HUD offset. A later, more specific portrait selector made Nitro span both columns. Steering occupied the first row, horn the second and Nitro the third. The independently positioned health HUD still reserved roughly two rows. On tablets, the controls also received a larger button-size variable than the HUD used in its calculation. The portrait padding and HUD offset counted the bottom safe-area inset twice. In landscape, a fixed top offset could place a warning over the target panel. [Live game](https://www.apaashce.online/)

## Layout and files

- [GameViewport.tsx](../../src/components/GameViewport.tsx) places controls inside the gameplay HUD and follows visual viewport height changes during play.
- [HudOverlay.tsx](../../src/components/HudOverlay.tsx) groups mission information and alerts in the header, then vehicle status and controls in the bottom region. The left energy percentage and right Nitro meter read the same existing boost reserve.
- [MobileControls.tsx](../../src/components/MobileControls.tsx) identifies the pedal group and accelerator explicitly. Steering, horn, Nitro, drift, brake and throttle retain their existing input handlers.
- [drive.css](../../src/drive.css) defines content-sized header and control rows around the flexible canvas. Status and controls occupy successive rows. Edge padding applies each safe-area inset once. The touch layout uses percentage, small and dynamic viewport height fallbacks.
- [GameEngine.ts](../../src/game/engine/GameEngine.ts) observes the actual scene element and updates the camera aspect and drawing buffer when its dimensions change.

## Live gameplay measurements

Each screenshot was taken during the first campaign mission after entering through the menu and difficulty chooser. The table gives the recorded checks from a continuous session with rotation, height reduction and restoration. Canvas heights vary with active alerts. The last measurement column gives the vertical gap from vehicle health to steering in Chromium.

| Viewport / case | Before intersections | After issues, Chromium / WebKit | Canvas height | Health gap | Chromium gameplay |
|---|---:|---:|---:|---:|---|
| 320x568 | 2 | 0 / 0 | 293 px | 4.0 px | [Before](before/320x568.png) · [After](after/320x568.png) |
| 360x640 | 2 | 0 / 0 | 364 px | 4.0 px | [Before](before/360x640.png) · [After](after/360x640.png) |
| 375x667 | 2 | 0 / 0 | 386 px | 4.0 px | [Before](before/375x667.png) · [After](after/375x667.png) |
| 390x844 | 2 | 0 / 0 | 554 px | 4.0 px | [Before](before/390x844.png) · [After](after/390x844.png) |
| 430x932 | 2 | 0 / 0 | 615 px | 4.3 px | [Before](before/430x932.png) · [After](after/430x932.png) |
| 768x1024 | 2 | 0 / 0 | 623 px | 7.7 px | [Before](before/768x1024.png) · [After](after/768x1024.png) |
| 1024x768 | 1 | 0 / 0 | 482 px | 7.7 px | [Before](before/1024x768.png) · [After](after/1024x768.png) |
| 844x390 | 1 | 0 / 0 | 184 px | 4.0 px | [Before](before/844x390.png) · [After](after/844x390.png) |
| 568x320 | 1 | 0 / 0 | 123 px | 4.0 px | [Before](before/568x320.png) · [After](after/568x320.png) |
| 320x460 | 2 | 0 / 0 | 163 px | 4.0 px | [Before](before/320x460.png) · [After](after/320x460.png) |
| 390x600-toolbars | 2 | 0 / 0 | 285 px | 4.0 px | [Before](before/390x600-toolbars.png) · [After](after/390x600-toolbars.png) |
| 390x726-safe-area | 2 | 0 / 0 | 330 px | 4.0 px | [Before](before/390x726-safe-area.png) · [After](after/390x726-safe-area.png) |
| 390x844-restored | 2 | 0 / 0 | 529 px | 4.0 px | [Before](before/390x844-restored.png) · [After](after/390x844-restored.png) |

The layout audit measures independent HUD panels, visible effect chips, buttons and the canvas. It checks pairwise intersections, viewport bounds, text bounds within panels, minimum touch-target size, button hit testing and status-row ordering. The safe-area case supplies 47 px at the top, 34 px at the bottom and 4 px at each side. Browser chrome and safe areas were emulated. Physical Facebook, Messenger and iPhone sessions were outside the test environment.

[Baseline rectangles](before/bounds.json) · [Chromium rectangles](after/bounds.json) · [WebKit rectangles](after-webkit/bounds.json)

## Input and vehicle checks

Chromium delivered native touch events at all 13 viewport cases. The engine registered steering, acceleration and Nitro held together, then released them individually. Right steering, drift and brake worked together. Cancellation cleared the active inputs. The horn reached the audio handler. The test projected the visible player mesh vertices through the live camera and verified they all stayed inside the canvas at every size.

Joystick input, the tilt calibration button, pause and resume also passed. A 1366 × 768 desktop run retained the full-window canvas and responded to simultaneous keyboard acceleration and steering. A separate short-viewport fixture exercised three targets, fuel, active effects, a Bengali warning and FPS together. A visual-viewport-only resize moved the dock when the layout viewport stayed at 390 × 844.

The Windows WebKit page screenshot omitted the WebGL layer. Direct framebuffer captures showed the road and player vehicle in both orientations, with zero WebGL errors. The Chromium screenshots include the complete game as displayed. [WebKit portrait framebuffer](after-webkit/390x844-webgl.png) · [WebKit landscape framebuffer](after-webkit/568x320-webgl.png)

[Input and projection measurements](after/input-results.json) · [Layout regression script](layout.cjs) · [Input regression script](input.cjs)

## Repeating the checks

Run `npm run build` and serve the resulting build with Vite preview. With Playwright available on the Node module path, run `node qa/mobile-gameplay/layout.cjs <preview-url> after` for Chromium, or append `webkit` for the WebKit layout checks. Run `node qa/mobile-gameplay/input.cjs <dev-url>` against a Vite development server for the engine-level checks. The input script observes the local engine from the test page.
