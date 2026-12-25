/* Run against Vite. QA observes engine instances in an isolated local browser profile. */
const {chromium,firefox,webkit} = require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const [url='http://127.0.0.1:5198',engine='chromium',scope='full']=process.argv.slice(2);
const ids=['old_sedan','microbus','mini_pickup','patrol_car','sports_car','local_truck','cng','rickshaw'];
const dir=__dirname;
async function observe(page){
  await page.evaluate(async()=>{
    window.store=(await import('/src/store/useGameStore.ts')).useGameStore;
    window.defs=(await import('/src/data/vehicles.ts')).VEHICLE_MAP;
    const {GameEngine}=await import('/src/game/engine/GameEngine.ts');
    const init=GameEngine.prototype.init;
    GameEngine.prototype.init=function(){window.game=this;this.skipIntro(true);return init.call(this);};
  });
}
async function launchRun(page,mode,mission='mission_01'){
  await page.evaluate(([mode,mission])=>{window.game=null;store.getState().startGame(mode,mission,'hard',true);},[mode,mission]);
  await page.waitForFunction(()=>game?.ready && game.elapsedSec>0,{},{timeout:75000});
  await page.locator('.score').waitFor();
}
async function garage(page){
  await page.evaluate(()=>store.getState().setScreen('garage'));
  await page.locator('.vehicle-card').last().waitFor();
  await page.evaluate(async()=>{await document.fonts.ready;await Promise.all(Array.from(document.querySelectorAll('.vehicle-preview'),img=>img.decode()));});
}
async function main(){
  const browser=await ({chromium,firefox,webkit,chrome:chromium,msedge:chromium})[engine].launch(
    ['chromium','chrome','msedge'].includes(engine)?{args:['--enable-unsafe-swiftshader'],channel:engine==='chromium'?undefined:engine}: {});
  const mobile=scope==='mobile',context=await browser.newContext({hasTouch:mobile,isMobile:mobile&&engine!=='firefox',viewport:mobile?{width:390,height:844}:{width:1440,height:1000}});
  const report={browser:engine,version:browser.version(),scope,runs:[],layouts:[],errors:[]};
  let page;
  try { page=await context.newPage(); } catch(error) { await browser.close(); throw error; }
  await context.route('**/*',route=>route.request().url().startsWith(url)||!/^https?:/.test(route.request().url())?route.continue():route.abort());
  await page.addInitScript(()=>sessionStorage.setItem('apa-ashce:startup-seen','1'));
  page.on('pageerror',err=>{console.error(err.message);report.errors.push(err.message);});
  page.on('console',msg=>{if(/WebGL.*(?:INVALID_|GL_INVALID|context lost)|Vehicle model unavailable|3D interrupted/i.test(msg.text())){console.error(msg.text());report.errors.push(msg.text());}});
  page.on('response',r=>{if(r.status()>=400 && r.url().startsWith(url))report.errors.push(r.status()+' '+r.url());});
  try{
    await page.goto(url);
    await page.locator('.play').waitFor();
    await observe(page);
    await page.evaluate(()=>store.getState().updateSettings({graphics:'low',muted:true}));
    await page.getByRole('button',{name:'গ্যারেজ',exact:true}).click();
    await garage(page);
    assert.equal(await page.locator('[data-state=locked]').count(),7);
    await page.evaluate(()=>store.getState().setSelectedVehicle('sports_car'));
    assert.equal(await page.evaluate(()=>store.getState().selectedVehicleId),'old_sedan');
    for(const [w,h] of [[320,568],[390,844],[568,320],[768,1024],[1024,768],[1440,1000]]){
      await page.setViewportSize({width:w,height:h});
      const layout=await page.evaluate(()=>{
        const grid=document.querySelector('.garage-grid'), cards=[...grid.children];
        return {columns:getComputedStyle(grid).gridTemplateColumns.split(' ').length,overflow:document.documentElement.scrollWidth>innerWidth||cards.some(c=>c.scrollWidth>c.clientWidth+1),images:cards.every(c=>c.querySelector('img').naturalWidth===800)};
      });
      assert(!layout.overflow&&layout.images);report.layouts.push({w,h,...layout});
    }
    if(scope==='full'){
      // Use the real engine result callback for the failed attempt.
      await launchRun(page,'campaign','mission_02');
      await page.evaluate(()=>{game.nearMisses=12;game.finishMission(false,'timeout');window.example=store.getState().lastResult;});
      assert.deepEqual(await page.evaluate(()=>store.getState().unlockedVehicles),['old_sedan']);
      assert.equal(await page.locator('.vehicle-reward').count(),0);
      // Reuse its scoring payload to isolate all five gates and a three-reward win.
      for(const [i,num] of [2,4,6,8,10].entries()){
        const id=ids[i+1],mission='mission_'+String(num).padStart(2,'0');
        await page.evaluate(mission=>{const r={...window.example,won:true,reason:'takedown',score:0,missionId:mission,nearMisses:mission==='mission_10'?12:0,difficulty:mission==='mission_10'?'extreme':'hard'};store.getState().recordResult(r);},mission);
        const dialog=page.locator('dialog[open]');
        await dialog.waitFor();
        assert.equal(await dialog.locator('img').getAttribute('src'),'/assets/vehicles/'+id+'.webp');
        if(num===2)await dialog.getByRole('button',{name:'ব্যবহার করুন',exact:true}).click();
        else {
          if(num===4)await page.screenshot({path:path.join(dir,'reward.jpg'),quality:86});
          await dialog.getByRole('button',{name:'পরে ব্যবহার করব'}).click();
        }
        for(const extra of num===10?['rickshaw','cng']:[]){
          await dialog.waitFor();assert.equal(await dialog.locator('img').getAttribute('src'),'/assets/vehicles/'+extra+'.webp');
          await dialog.getByRole('button',{name:'পরে ব্যবহার করব'}).click();
        }
        assert.equal(await page.evaluate(()=>store.getState().selectedVehicleId),'microbus');
        await page.evaluate(()=>{store.getState().recordResult({...store.getState().lastResult,score:0});});
        assert.deepEqual(await page.evaluate(()=>store.getState().lastResult.newlyUnlockedVehicles),[]);
        await page.evaluate(()=>store.getState().setScreen('menu'));
      }
      await page.reload();await page.locator('.play').waitFor();await observe(page);
      assert.equal(await page.evaluate(()=>store.getState().selectedVehicleId),'microbus');
      assert.equal(await page.evaluate(()=>store.getState().unlockedVehicles.length),8);
      report.progression='Failed mission, five mission wins, both secret rewards, queue, equip/defer, replay and reload passed';
    }else await page.evaluate(()=>store.setState({unlockedVehicles:Object.keys(defs)}));
    await garage(page);
    if(scope==='full'){
      // Capture a representative mid-campaign save alongside the fully unlocked collection.
      await page.evaluate(()=>store.setState({unlockedVehicles:['old_sedan','microbus','mini_pickup','cng'],selectedVehicleId:'cng'}));
      await page.setViewportSize({width:1440,height:1120});
      await page.waitForTimeout(400);
      await page.screenshot({path:path.join(dir,'garage-desktop.jpg'),quality:91});
      await page.setViewportSize({width:390,height:844});
      await page.screenshot({path:path.join(dir,'garage-mobile.jpg'),quality:87});
      await page.evaluate(()=>store.setState({unlockedVehicles:Object.keys(defs)}));
    }
    await page.setViewportSize(mobile?{width:390,height:844}:{width:1060,height:680});
    for(const id of scope==='full'?ids:['cng']){
      await garage(page);
      const card=page.locator('[data-id="'+id+'"]');
      if(await card.getAttribute('data-state')!=='selected')await card.getByRole('button').click();
      const stats=await card.locator('.stat b').allTextContents();
      assert.deepEqual(stats,await page.evaluate(id=>Object.values(defs[id].stats).slice(0,5).map(n=>String(n).replace(/\d/g,d=>'০১২৩৪৫৬৭৮৯'[Number(d)])),id));
      for(const mode of scope==='full'?['campaign','endless','daily']:['campaign']){
        await launchRun(page,mode);
        const info=await page.evaluate(({id,mode})=>{
          const visual=game.playerVisual, wheel=visual.wheels[0];
          if(!visual.group.getObjectByName(id))throw Error('Missing model '+id);
          const start=wheel.rotation.x,gl=game.renderer.getContext();
          game.setTouchInput({throttle:true,right:true,nitro:true});game.stepSimulation(.03);
          const anim=visual.wheels.every(w=>w.rotation.x!==start)&&visual.steering.every(p=>p.rotation.y<0)&&visual.nitroFlame.visible;
          game.setTouchInput({throttle:false,right:false,nitro:false});
          const x=game.playerX,z=game.playerZ;
          game.physics.upsertBox('qa_boundary',x+visual.halfW+.45,1,z,.5,.5,.5);
          const overlap=px=>game.physics.queryOverlap('player',px,z,visual.halfW,visual.halfL,'qa_boundary').length;
          const collision=overlap(x)===1 && overlap(x-.11)===0;game.physics.remove('qa_boundary');
          const ground=visual.wheels.every(w=>{w.geometry.computeBoundingBox();return Math.abs(w.parent.position.y+w.geometry.boundingBox.min.y)<.005;});
          let meshes=0,triangles=0;visual.group.getObjectByName(id).traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;}});
          return {id,mode,wheels:visual.wheels.length,steering:visual.steering.length,anim,collision,ground,meshes,triangles,glError:gl.getError(),stats:game.playerMaxHp===defs[id].stats.durability&&game.nitroMax===defs[id].stats.nitroCapacity,actualMode:game.params.mode};
        },{id,mode});
        assert.equal(info.wheels,['cng','rickshaw'].includes(id)?3:4);
        assert.equal(info.steering,info.wheels===3?1:2);
        assert(info.anim&&info.ground&&info.collision&&info.stats&&info.glError===0&&info.actualMode===mode,JSON.stringify(info));
        report.runs.push(info);
        if(mode==='campaign' && scope==='full'){
          await page.waitForFunction(()=>game.elapsedSec>.28);
          await page.screenshot({path:path.join(dir,id+'.jpg'),quality:87});
        }
        if(mobile){
          const sample=await page.evaluate(async()=>{
            const start=performance.now();let frames=0,last=game.lastRenderTime;
            while(performance.now()-start<4000){
              await new Promise(requestAnimationFrame);
              if(last!==game.lastRenderTime){frames++;last=game.lastRenderTime;}
            }
            const gl=game.renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
            return {fps:Math.round(frames*1000/(performance.now()-start)),renderer:dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'unavailable',controls:document.querySelectorAll('.mobile-controls button').length};
          });
          assert(sample.controls>=7);report.mobile=sample;
        }
        console.log(engine,id,mode,'passed');
        await page.evaluate(()=>store.getState().setScreen('menu'));
        await page.locator('.play').waitFor();
      }
    }
    assert.deepEqual(report.errors,[]);
  }finally{
    fs.writeFileSync(path.join(dir,engine+'-'+scope+'.json'),JSON.stringify(report,null,2)+'\n');
    await browser.close();
  }
}
main().catch(error=>{console.error(error);process.exitCode=1;});

