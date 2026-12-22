const {chromium}=require('playwright'),fs=require('fs');
// Arena setup isolates the four boss fights, ending, unlock and credits.
(async()=>{
 fs.mkdirSync('feel-boss',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:900,height:700}});
 const errs=new Set(), report=[];
 page.on('pageerror',err=>{errs.add([err.name,err.message,err.stack].join(" "));if(!/play\(\)|user .*document/.test(err.message))process.exitCode=1});
 try{
  await page.context().setOffline(true);await page.goto(require('node:url').pathToFileURL(process.argv[2]).href);process.argv.length=2;
  await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
  await page.keyboard.press('Space',{delay:75});
  await page.waitForFunction(()=>ig.game.done_loading);
  await page.evaluate(()=>{
    ig.system.stopRunLoop();
    ig.music.volume=ig.soundManager.volume=0;
    const g=ig.game;
    window.tick=n=>{
      for(let i=0;i<n;i++){ig.Timer.time+=1/60;ig.system.tick=1/60;g.update();g.draw();ig.input.clearPressed();}
    };
    window.prep=name=>{
      const [x,y,cy]={SmokeMan:[650,1794,1680],MirrorMan:[3024,898,784],LaserMan:[5092,1346,1216],ShadowArena:[874,1670,1652]}[name];
      if(g.paused){g.paused=false;ig.Timer.timeScale=1;g.win=false;g.clearAt=0;}
      g.loadLevel(g.levels[name]);tick(90);
      const p=g.player;
      p.pos={x,y};p.last={x,y};p.vel={x:0,y:0};g.screen.y=cy;
    };
    window.fightState=()=>{
      const p=g.player,b=g.boss, s=g.gameState;
      return {stage:g.track[0],player:p&&[p.pos.x,p.pos.y,p.health,p.flip,p.dashTime,p.dashCooldown,p.standing],boss:b&&[b.name,b.pos.x,b.pos.y,b.health,b.actionState,b.stateTime,b.hidden],lives:s.lives,deaths:s.deaths,paused:g.paused,winner:g.win,clear:s.clears?.[g.track[0]],doors:g.getEntitiesByType(EntityBossDoor).map(d=>d.active),hitFlashes:g.getEntitiesByType(EntityBossdamageflash).length,clones:g.getEntitiesByType(EntityBossenemy).filter(b=>b.isRealBoss===false).length,shots:g.getEntitiesByType(EntityProjectile).length,canMove:g.allowInput,xp:s.experience,level:s.level,projectiles:g.entities.filter(x=>x.column||x instanceof EntityMissile||x instanceof EntityLasermanbossshot||x instanceof EntitySmokemanbosscog).map(x=>[x.name,x.pos.x,x.pos.y,x.age])};
    };
    tick(90);
  });
  let active=new Set();
  const keys=async(next,n)=>{
    for(let k of active)if(!next.includes(k))await page.keyboard.up(k);
    for(let k of next)if(!active.has(k))await page.keyboard.down(k);
    active=new Set(next);
    return await page.evaluate(n=>{tick(n);return fightState()},n);
  };
  for(const stage of (process.argv.length>2?process.argv.slice(2):['SmokeMan','MirrorMan','LaserMan','ShadowArena'])){
   await keys([],1);await page.evaluate(name=>prep(name),stage);
   let state=await keys(['ArrowRight'],15);
   state=await keys([],110);
   let snapshots=new Set(),n=0,before=state,dx,actions=[];
   for(;n<1800;n+=6){
     if (!state.player||!state.boss||state.winner||state.clear||state.paused) break;
     let [x,y,hp,flip,dash,cool,stand]=state.player;
     let [name,bx,by,health,action,age,hidden]=state.boss;
     let held=['Enter'];dx=bx-x;
     const dir=dx>=0?'ArrowRight':'ArrowLeft';
     if(Math.abs(dx)>110||flip!==(dx<0))held.push(dir);
     const close=state.projectiles.find(j=>j[0]!=='lasermanbossbeam'&&Math.abs(j[1]-x-6)<37&&Math.abs(j[2]-y-14)<24);
     if(stage==='ShadowArena'){
       if (close && cool<=0) held=[dir,'c'];
       else if (action==='smash' && age>.14 && age<.68)held=[dx>0?'ArrowLeft':'ArrowRight','Enter'];
       else if (Math.abs(dx)<61 && cool<=0)held=[dir,'c'];
       else if (Math.abs(dx)>60 && Math.abs(dx)<99 && action==='fireswarm')held=['Enter','Space'];
     }else if(hidden){
       const lane=state.projectiles.find(e=>e[0]==='lasermanbossbeam'&&e[3]<.55);
       if(lane&&Math.abs(lane[1]+7-x-11)<29)held=[x<5240?'ArrowRight':'ArrowLeft'];
     }else if (Math.abs(dx)<46 && cool<=0)held=[dir,'c'];
     else if(stand && (action==='fastskate'||action==='dash') && Math.abs(dx)<94 && age>.3)held.push('Space');
     state=await keys(held,6);
     const key=state.boss?.[4];
     if(actions.at(-1)!==key)actions.push(key);
     if((state.clones>0||state.projectiles.length||state.hitFlashes>0)&&!snapshots.has(key)&&state.boss){
        snapshots.add(key);
        await page.screenshot({path:'feel-boss/'+stage+'-'+key+'.png'});
     }
   }
   await keys([],110);state=await page.evaluate(()=>fightState());
   console.log(stage,(n/60).toFixed(1),state.player?.[2],state.winner,state.clear,state.boss?.slice(0,4),state.doors,actions.join(' '));
   await page.screenshot({path:'feel-boss/'+stage+'-end.png'});
   report.push({stage,seconds:n/60,before,after:state,actions});
  }
  const assert=require('node:assert/strict');
  assert(report.every(row=>row.after.clear&&row.after.winner));
  console.log('Four confirmed. Opening bonus mix');
  await page.evaluate(()=>ig.system.startRunLoop());
  await page.keyboard.press('Space',{delay:110});
  await page.waitForFunction(()=>ig.game.finale,{},{timeout:3500});
  await page.waitForTimeout(950);
  assert(await page.evaluate(()=>ig.music.currentTrack===ig.music.namedTracks.homecoming&&ig.music.currentTrack.currentTime>.4));
  await page.screenshot({path:'finale.png'});
  await page.reload();await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  assert(await page.evaluate(()=>ig.game.concert));
  await page.keyboard.press('ArrowUp',{delay:80});await page.keyboard.press('Space',{delay:80});
  await page.waitForFunction(()=>ig.game instanceof Credits,{},{timeout:3500});
  await page.waitForTimeout(1400);
  await page.screenshot({path:'bonus.png'});
  const info=await page.evaluate(()=>[ig.game.bonus,ig.music.currentTrack===ig.music.namedTracks.homecoming?'homecoming':'wrong',ig.music.currentTrack.currentTime,ig.game.credits.filter(x=>x && !ig.game.pages.flat(2).includes(x))]);
  console.log(info);assert(info[0]&&info[1].includes('homecoming')&&info[2]>.4&&info[3].length===0);
  await page.reload();await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
  await page.keyboard.press('ArrowUp',{delay:80});await page.keyboard.press('Space',{delay:80});
  await page.waitForFunction(()=>ig.game instanceof Credits,{},{timeout:3000});
  assert(await page.evaluate(()=>ig.game.bonus));
  console.log('Reload kept mix. Errors',errs.size,...errs);assert.equal(errs.size,0);
 }finally{
   fs.writeFileSync('feel-boss/fight-report.json',JSON.stringify(report,null,2));await browser.close();
 }
})();
