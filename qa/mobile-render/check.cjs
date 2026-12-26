const { chromium, webkit } = require('playwright');
const fs = require('node:fs');
const path = require('node:path');
const [phase, engine] = process.argv.slice(2);
(async () => {
  const browser = engine === 'chrome' ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
  try {
    const page = await browser.newPage({hasTouch:true,isMobile:true,deviceScaleFactor:2,viewport:{width:844,height:390}});
    await page.addInitScript(()=>sessionStorage.setItem('apa-ashce:startup-seen','1'));
    if (process.argv.includes('--four-core')) await page.addInitScript(() => Object.defineProperty(navigator, 'hardwareConcurrency', {value:4}));
    await page.goto('http://localhost:5197');
    await page.locator('.play').waitFor();
    await page.evaluate(async()=>{
      const source=await (await fetch('/src/components/GameViewport.tsx')).text();
      const {GameEngine}=await import(source.match(/import\("([^"]+\/GameEngine\.ts[^"]*)"/)[1]);
      const init=GameEngine.prototype.init;
      GameEngine.prototype.init=function(){window.game=this;this.rng=new this.rng.constructor(123456);return init.call(this)};
      const {useGameStore}=await import(performance.getEntriesByType('resource').find(e=>e.name.includes('/src/store/useGameStore.ts')).name);
      const s=useGameStore.getState();s.startGame('campaign',s.selectedMissionId,s.selectedDifficulty);s.setScreen('playing');
    });
    await page.getByRole('button',{name:/বুঝেছি/}).click();
    await page.locator('.score').waitFor({timeout:90000});
    for(const [width,height] of [[844,390],[1024,768]]){
      await page.setViewportSize({width,height});
      await page.waitForTimeout(200);
      const result=await page.evaluate(async()=>{
        const r=game.renderer,gl=r.getContext(),start=performance.now(),original=r.render;
        let frames=0;
        r.render=function(...args){frames++;return original.apply(this,args)};
        await new Promise(done=>setTimeout(done,6000));
        r.render=original;
        const fps=frames*1000/(performance.now()-start);
        r.render(game.scene,game.camera);
        const rect=r.domElement.getBoundingClientRect();
        return {fps:+fps.toFixed(1),buffer:[gl.drawingBufferWidth,gl.drawingBufferHeight],aspectError:Math.abs(rect.width/rect.height-game.camera.aspect),aa:gl.getContextAttributes().antialias,image:r.domElement.toDataURL().split(',')[1]};
      });
      const {image,...metrics}=result;
      fs.writeFileSync(path.join(__dirname,[phase,engine,width].join('-')+'.png'),Buffer.from(image,'base64'));
      console.log(width,metrics);
    }
  } finally {await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
