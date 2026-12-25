// Run against a Vite preview with Playwright available on the Node module path.
// node layout.cjs <local URL> overlay [chromium|webkit]
const playwright = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const [url, phase, browserName = 'chromium'] = process.argv.slice(2);

const cases = [
  [320, 568], [360, 640], [375, 667], [390, 844], [430, 932], [768, 1024],
  [1024, 768], [844, 390], [568, 320],
  [320, 460], [390, 600, 'toolbars'], [390, 726, 'safe-area'], [390, 844, 'restored'],
  [667, 375, 'landscape-insets'],
];

async function applyInsets(page, variant) {
  const insets = variant === 'safe-area' ? [47, 4, 34, 4] :
    variant === 'landscape-insets' ? [0, 44, 21, 44] : null;
  if (!insets) return null;
  const [top, right, bottom, left] = insets;
  return page.addStyleTag({ content: `:root { --top:${top}px; --right:${right}px; --bottom:${bottom}px; --left:${left}px }` });
}

// The Windows WebKit screenshot API omits the accelerated WebGL surface.
// Read a real frame immediately after the game renders, before the browser clears it.
function enableFrameReadback() {
  const schedule = window.requestAnimationFrame.bind(window);
  window.requestAnimationFrame = callback => schedule(time => {
    callback(time);
    if (!window.readNextGameFrame) return;
    const canvas = document.querySelector('.scene canvas');
    const preview = document.createElement('canvas');
    preview.width = preview.height = 8;
    const ctx = preview.getContext('2d');
    ctx.drawImage(canvas, 0, 0, 8, 8);
    const pixels = new Uint32Array(ctx.getImageData(0, 0, 8, 8).data.buffer);
    if (new Set(pixels).size < 5) return;
    window.readNextGameFrame(canvas.toDataURL('image/png').split(',')[1]);
    window.readNextGameFrame = null;
  });
}

function measure() {
  const rect = (el) => {
    const { x, y, width, height } = el.getBoundingClientRect();
    return { x, y, width, height };
  };
  const bounds = {};
  const issues = [];
  const scene = document.querySelector('.scene canvas');
  const controls = Array.from(document.querySelectorAll('.mobile-controls button, .joystick-base'));
  const panels = Array.from(document.querySelectorAll('.score, section.target, .map, .right-top button, .effects span, .condition section, .speed, .notice, .tilt-indicator'));
  const intersects = (a, b) => a.x < b.x + b.width - 0.1 && b.x < a.x + a.width - 0.1 &&
    a.y < b.y + b.height - 0.1 && b.y < a.y + a.height - 0.1;
  for (const el of [...controls, ...panels]) {
    const name = el.getAttribute('aria-label') || el.className || el.textContent;
    const r = rect(el);
    if (!r.width || !r.height || r.x < -0.1 || r.y < -0.1 ||
      r.x + r.width > innerWidth + 0.1 || r.y + r.height > innerHeight + 0.1) issues.push(name + ' clipped');
    if (el.scrollWidth > el.clientWidth + 1) issues.push(name + ' content overflows');
    if ((controls.includes(el) || el.matches('button')) &&
      !el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2))) issues.push(name + ' misses hit test');
    for (const [prev, other] of Object.entries(bounds)) {
      if (intersects(r, other)) issues.push(name + ' intersects ' + prev);
    }
    bounds[name] = r;
  }
  const canvas = rect(scene);
  const deck = document.querySelector('.drive-deck');
  if (deck && document.querySelector('.viewport[data-touch]')) {
    const viewport = rect(document.querySelector('.viewport'));
    for (const dimension of ['x', 'y', 'width', 'height']) {
      if (Math.abs(viewport[dimension] - canvas[dimension]) > 1) issues.push('canvas misses viewport ' + dimension);
    }
    for (const el of [deck, document.querySelector('.drive-header'), document.querySelector('.hud-bottom'), document.querySelector('.mobile-controls')]) {
      const style = getComputedStyle(el);
      if (style.backgroundColor !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none') issues.push(el.className + ' paints a panel');
    }
    const status = rect(document.querySelector('.hud-bottom'));
    if (controls.some(el => rect(el).y < status.y + status.height)) issues.push('status below controls');
    if (canvas.height <= 0 || !scene.width || !scene.height) issues.push('empty scene');
    for (const el of controls) {
      const r = rect(el);
      const previousSize = Math.max(44, Math.min(68, Math.min(innerWidth, innerHeight) * .12));
      if (r.width < previousSize * 1.3 || r.height < previousSize * 1.3) issues.push('small touch target');
      const rgba = getComputedStyle(el).backgroundColor.match(/^rgba\(.+, ([\d.]+)\)$/);
      if (!rgba || +rgba[1] < .3 || +rgba[1] > .4) issues.push('button fill outside 30–40%');
    }
    for (const section of document.querySelectorAll('.hud section')) {
      const parent = rect(section);
      const walker = document.createTreeWalker(section, NodeFilter.SHOW_TEXT);
      while (walker.nextNode()) {
        if (!walker.currentNode.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(walker.currentNode);
        for (const r of range.getClientRects()) {
          if (r.left < parent.x - 1 || r.right > parent.x + parent.width + 1 ||
            r.top < parent.y - 1 || r.bottom > parent.y + parent.height + 1) issues.push('text outside panel: ' + range);
        }
      }
    }
  }
  return { canvas, bounds, issues };
}

async function enterGame(page, onMenu) {
  await page.addInitScript(() => sessionStorage.setItem('apa-ashce:startup-seen', '1'));
  await page.goto(url);
  if (onMenu) await onMenu(page);
  await page.locator('.play').click();
  await page.locator('.launch .primary').click();
  await page.locator('[role=dialog] button').nth(1).click();
  await page.locator('.story .skip').click();
  await page.locator('.score').waitFor({ timeout: 90000 });
  await page.evaluate(() => document.fonts.ready);
}

async function main() {
  assert.equal(phase, 'overlay');
  const dir = path.join(__dirname, browserName === 'chromium' ? phase : phase + '-' + browserName);
  fs.mkdirSync(dir, { recursive: true });
  const browser = await playwright[browserName].launch(browserName === 'chromium' ? { args: ['--enable-unsafe-swiftshader'] } : {});
  try {
    const page = await browser.newPage({ hasTouch: true, isMobile: browserName !== 'firefox', viewport: { width: 390, height: 844 } });
    page.on('pageerror', e => console.error(e));
    if (browserName === 'webkit') await page.addInitScript(enableFrameReadback);
    await enterGame(page);
    const results = [];
    for (const [width, height, variant] of cases) {
      await page.setViewportSize({ width, height });
      const insets = await applyInsets(page, variant);
      await page.waitForTimeout(300);
      const name = [width + 'x' + height, variant].filter(Boolean).join('-');
      const result = await page.evaluate(measure);
      assert.equal(await page.locator('.mobile-controls button').count(), 7);
      if (browserName === 'webkit') {
        const frame = await page.evaluate(() => new Promise((resolve, reject) => {
          const timeout = setTimeout(() => reject(Error('No rendered WebGL frame')), 6000);
          window.readNextGameFrame = png => { clearTimeout(timeout); resolve(png); };
        }));
        fs.writeFileSync(path.join(dir, name + '-webgl.png'), Buffer.from(frame, 'base64'));
      } else {
        await page.screenshot({ path: path.join(dir, name + '.png') });
      }
      results.push({ name, ...result });
      console.log(name, JSON.stringify(result.issues));
      if (insets) await insets.evaluate(el => el.remove());
    }
    fs.writeFileSync(path.join(dir, 'bounds.json'), JSON.stringify(results, null, 2) + '\n');
    assert.ok(results.every(row => row.issues.length === 0));
  } finally {
    await browser.close();
  }
}
if (require.main === module) main().catch(e => { console.error(e); process.exitCode = 1; });
module.exports = { enterGame, measure, cases, applyInsets };
