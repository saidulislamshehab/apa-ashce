// Run against the local Vite dev server to observe the live engine without shipping test hooks.
// node input.cjs http://127.0.0.1:5196
const { chromium } = require('playwright');
const { PNG } = require('playwright-core/lib/utilsBundle');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { cases, enterGame, measure, applyInsets } = require('./layout.cjs');
const dir = path.join(__dirname, 'overlay');

async function observeGame(page) {
  await page.evaluate(async () => {
    const { GameEngine } = await import('/src/game/engine/GameEngine.ts');
    const init = GameEngine.prototype.init;
    GameEngine.prototype.init = function () {
      window.game = this;
      return init.call(this);
    };
    window.store = (await import('/src/store/useGameStore.ts')).useGameStore;
  });
}

async function checkSceneThroughButtons(page) {
  await page.evaluate(() => game.setPaused(true));
  const controls = page.locator('.mobile-controls');
  const buttons = await controls.locator('button').evaluateAll(els => els.map(el => {
    const { x, y, width, height } = el.getBoundingClientRect();
    const color = getComputedStyle(el).backgroundColor.match(/[\d.]+/g).map(Number);
    return { name: el.getAttribute('aria-label') || el.textContent, x, y, width, height, color };
  }));
  const visible = PNG.sync.read(await page.screenshot());
  await controls.evaluate(el => { el.style.visibility = 'hidden'; });
  const road = PNG.sync.read(await page.screenshot());
  await controls.evaluate(el => { el.style.visibility = ''; });
  await page.evaluate(() => game.setPaused(false));
  return buttons.map(({ name, x, y, width, height, color }) => {
    let samples = 0, matches = 0;
    for (let dx = .2; dx <= .8; dx += .04) {
      for (const dy of [.18, .82]) {
        const pixel = (Math.floor(y + height * dy) * road.width + Math.floor(x + width * dx)) * 4;
        const matchesBlend = color.slice(0, 3).every((channel, i) => {
          const blended = channel * color[3] + road.data[pixel + i] * (1 - color[3]);
          return Math.abs(visible.data[pixel + i] - blended) <= 3;
        });
        samples++;
        if (matchesBlend) matches++;
      }
    }
    assert.ok(matches / samples > .9, name + ' did not composite over the game frame');
    return { name, alpha: color[3], matches, samples };
  });
}

function projectVehicle() {
  const { camera, playerVisual } = window.game;
  const scene = document.querySelector('.scene');
  const canvas = scene.querySelector('canvas').getBoundingClientRect();
  const xs = [], ys = [];
  playerVisual.group.traverseVisible(mesh => {
    if (mesh.material?.transparent) return; // Exclude headlight beams and exhaust.
    const vertices = mesh.geometry?.getAttribute('position');
    if (!vertices) return;
    const v = mesh.position.clone();
    for (let i = 0; i < vertices.count; i++) {
      v.fromBufferAttribute(vertices, i).applyMatrix4(mesh.matrixWorld).project(camera);
      xs.push((v.x + 1) * canvas.width / 2);
      ys.push((1 - v.y) * canvas.height / 2);
    }
  });
  const body = { left: Math.min(...xs), right: Math.max(...xs), top: Math.min(...ys), bottom: Math.max(...ys) };
  const coveredBy = [];
  for (const el of document.querySelectorAll('.mobile-controls button, .joystick-base, .hud section, .map, .right-top button, .effects span, .notice, .tilt-indicator')) {
    const r = el.getBoundingClientRect();
    if (r.left < body.right && r.right > body.left && r.top < body.bottom && r.bottom > body.top)
      coveredBy.push(el.className || el.getAttribute('aria-label') || el.textContent);
  }
  return {
    ...body, coveredBy,
    width: canvas.width, height: canvas.height, aspectError: Math.abs(camera.aspect - scene.clientWidth / scene.clientHeight),
  };
}

async function main() {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 } });
    await enterGame(page, observeGame);
    await page.evaluate(() => {
      const playHorn = game.audio.playHorn.bind(game.audio);
      window.horns = 0;
      game.audio.playHorn = (...args) => { window.horns++; return playHorn(...args); };
      window.releases = [];
      document.addEventListener('pointerup', () => {
        const { left, throttle, nitro } = game.input.read();
        releases.push([left, throttle, nitro].filter(Boolean).length);
      });
    });
    const cdp = await page.context().newCDPSession(page);
    const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const projection = [];
    const blends = [];
    for (const [width, height, variant] of cases) {
      await page.setViewportSize({ width, height });
      const inset = await applyInsets(page, variant);
      await page.waitForTimeout(250);
      const car = await page.evaluate(projectVehicle);
      assert.ok(car.aspectError < 0.01 && car.left >= 0 && car.top >= 0 && car.right <= car.width &&
        car.bottom <= car.height && car.right - car.left > 5 && car.bottom - car.top > 5, JSON.stringify(car));
      assert.deepEqual(car.coveredBy, [], width + 'x' + height + ' ' + JSON.stringify(car));
      projection.push({ viewport: [width, height], variant, vehicleInCanvas: car });
      if ((!variant && width === 390) || width === 844 || width === 768) {
        blends.push({ viewport: [width, height], buttons: await checkSceneThroughButtons(page) });
      }
      const points = await page.locator('.mobile-controls button').evaluateAll(els => els.map((el, i) => {
        const r = el.getBoundingClientRect();
        return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: i + 1 };
      }));
      const [left, right, horn, nitro, drift, brake, gas] = points;
      await touch('touchStart', [left, gas, nitro]);
      await page.waitForFunction(() => {
        const s = game.input.read();
        return s.left && s.throttle && s.nitro;
      });
      await page.waitForTimeout(180);
      assert.equal(await page.evaluate(() => game.input.read().left && game.input.read().throttle && game.input.read().nitro), true);
      const pressedColors = await page.locator('button[data-held]').evaluateAll(els => els.map(el => getComputedStyle(el).backgroundColor));
      assert.equal(pressedColors.length, 3);
      assert.ok(pressedColors.every(c => c.endsWith(', 0.4)')));
      await page.evaluate(() => { releases.length = 0; });
      await touch('touchEnd', []);
      assert.deepEqual(await page.evaluate(() => releases), [2, 1, 0]);
      await touch('touchStart', [right, drift, brake]);
      await page.waitForFunction(() => {
        const s = game.input.read();
        return s.right && s.drift && s.brake && !s.throttle;
      });
      await touch('touchCancel', []);
      await page.waitForFunction(() => !Object.values(game.input.read()).some(Boolean));
      const count = await page.evaluate(() => window.horns);
      await touch('touchStart', [horn]);
      await touch('touchEnd', []);
      assert.equal(await page.evaluate(() => window.horns), count + 1);
      console.log('Vehicle projection and seven controls passed', width, height);
      if (inset) await inset.evaluate(el => el.remove());
    }
    for (const mode of ['joystick', 'tilt']) {
      await page.evaluate(mode => store.getState().updateSettings({ steeringMode: mode }), mode);
      const el = page.locator(mode === 'tilt' ? '.calibrate-btn' : '.joystick-base');
      await el.waitFor();
      for (const [width, height] of [[320, 460], [568, 320]]) {
        await page.setViewportSize({ width, height });
        await page.waitForTimeout(220);
        assert.deepEqual((await page.evaluate(measure)).issues, []);
      }
      const box = await el.boundingBox();
      await touch('touchStart', [{ x: box.x + box.width * .8, y: box.y + box.height / 2, id: 1 }]);
      if (mode === 'joystick') await page.waitForFunction(() => game.input.read().steerAnalog > .5);
      else await page.waitForFunction(() => document.querySelector('.calibrate-btn')?.textContent === 'ঠিক!');
      await touch('touchEnd', []);
    }
    await page.locator('.right-top button').tap();
    await page.locator('.compact .primary').tap();
    await page.locator('.score').waitFor();
    // Stress the HUD with simultaneous optional indicators while keeping the WebGL scene mounted.
    await page.evaluate(async () => {
      store.getState().updateSettings({ showFps: true, steeringMode: 'touch' });
      game.setPaused(true);
      const { useHud } = await import('/src/store/useGameStore.ts');
      const h = useHud.getState().snapshot;
      useHud.setState({ snapshot: {
        ...h, missionId: 'mission_10', steeringMode: 'touch', difficulty: 'nightmare',
        targets: [1, 2, 3].map(id => ({ ...h.targets[0], id })), targetsTotal: 3, targetsRemaining: 3,
        tractionActiveSec: 3, shieldActiveSec: 5, scannerActiveSec: 4, detectorActiveSec: 2,
        isOnMud: true, isDrifting: true, discoveredDecoyWarning: 'ভুল গাড়ি ধরছেন ভাই! (Decoy!)',
      } });
    });
    for (const [width, height] of [[320, 460], [568, 320]]) {
      await page.setViewportSize({ width, height });
      await page.waitForTimeout(250);
      const result = await page.evaluate(measure);
      assert.deepEqual(result.issues, []);
      assert.ok(result.canvas.height > 50);
    }
    // Some embedded browsers resize only the visual viewport as chrome expands.
    await page.setViewportSize({ width: 390, height: 844 });
    await page.evaluate(() => {
      Object.defineProperty(visualViewport, 'height', { configurable: true, value: 560 });
      visualViewport.dispatchEvent(new Event('resize'));
    });
    await page.waitForFunction(() => document.querySelector('.drive-deck').getBoundingClientRect().bottom === 560);
    assert.deepEqual((await page.evaluate(measure)).issues, []);
    await page.close();

    const desktop = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    await enterGame(desktop, observeGame);
    assert.equal(await desktop.locator('.mobile-controls').count(), 0);
    assert.deepEqual(await desktop.locator('.scene').boundingBox(), { x: 0, y: 0, width: 1366, height: 768 });
    await desktop.keyboard.down('ArrowUp');
    await desktop.keyboard.down('ArrowRight');
    await desktop.waitForFunction(() => game.input.read().throttle && game.input.read().right);
    await desktop.keyboard.up('ArrowUp');
    await desktop.keyboard.up('ArrowRight');
    await desktop.waitForFunction(() => !Object.values(game.input.read()).some(Boolean));
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'input-results.json'), JSON.stringify({
      chromium: browser.version(), projection, blends, multiTouch: 'pass', horn: 'pass', joystick: 'pass',
      tiltCalibrationButton: 'pass', pauseResume: 'pass', desktopKeyboard: 'pass',
      denseHudFixture: 'pass', independentVisualViewportResize: 'pass',
    }, null, 2) + '\n');
  } finally {
    await browser.close();
  }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
