const {chromium}=require('playwright'),fs=require('fs');
(async()=>{
 // Allow independent runs from any empty results folder, as well as check.sh.
 fs.mkdirSync('feel-boss',{recursive:true});
 const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
 const page=await browser.newPage({viewport:{width:900,height:700}});
 const errs=new Set(), report=[];
 page.on('pageerror',err=>{errs.add([err.name,err.message,err.stack].join(" "));if(!/play\(\)|user .*document/.test(err.message))process.exitCode=1});
 try{
  await page.goto(process.env.URL||'http://127.0.0.1:'+(process.env.PORT||8173)+'/');
  await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
  const press=async k=>{await page.keyboard.press(k,{delay:60});await page.waitForTimeout(90)};
  await page.evaluate(()=>localStorage.setItem('gameState.state',JSON.stringify({key:'state',level:9,maxHealth:230,weaponPower:42})));
  for(const k of ['ArrowDown','Space','ArrowUp','ArrowUp'])await press(k);
  for(const stage of ['SmokeMan','MirrorMan','LaserMan','ShadowArena']){
  await press('Space');
  await page.waitForFunction(name=>ig.game.rush&&ig.game.track[0]===name&&ig.game.boss,stage,{timeout:3200});
  console.log(await page.evaluate(()=>[ig.game.round,ig.game.player.health,ig.game.gameState.weaponPower,ig.game.rush]));
  await page.evaluate(()=>{
    ig.system.stopRunLoop();
    ig.music.volume=ig.soundManager.volume=0;
    const g=ig.game;
    window.tick=n=>{
      for(let i=0;i<n;i++){ig.Timer.time+=1/60;ig.system.tick=1/60;g.update();g.draw();ig.input.clearPressed();}
    };
    window.fightState=()=>{
      const p=g.player,b=g.boss, s=g.gameState;
      return {stage:g.track[0],player:p&&[p.pos.x,p.pos.y,p.health,p.flip,p.dashTime,p.dashCooldown,p.standing,p.hurtTime,p.airDashUsed],boss:b&&[b.name,b.pos.x,b.pos.y,b.health,b.actionState,b.stateTime,b.hidden],lives:s.lives,deaths:s.deaths,paused:g.paused,winner:g.win,clear:s.clears?.[g.track[0]],doors:g.getEntitiesByType(EntityBossDoor).map(d=>d.active),hitFlashes:g.getEntitiesByType(EntityBossdamageflash).length,clones:g.getEntitiesByType(EntityBossenemy).filter(b=>b.isRealBoss===false).length,shots:g.getEntitiesByType(EntityProjectile).length,canMove:g.allowInput,xp:s.experience,level:s.level,projectiles:g.entities.filter(x=>x.column||x instanceof EntityMissile||x instanceof EntityLasermanbossshot||x instanceof EntitySmokemanbosscog).map(x=>[x.name,x.pos.x,x.pos.y,x.age])};
    };
    for(let i=0;i<180 && g.boss?.actionState==='dropfromcieling';i++)tick(1);
    if(g.boss?.actionState==='dropfromcieling')throw Error('Boss failed to land');
  });
  let active=new Set();
  const keys=async(next,n)=>{
    for(let k of active)if(!next.includes(k))await page.keyboard.up(k);
    for(let k of next)if(!active.has(k))await page.keyboard.down(k);
    active=new Set(next);
    return await page.evaluate(n=>{tick(n);return fightState()},n);
  };
   let state=await keys([],52);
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
       const away=dx>0?'ArrowLeft':'ArrowRight';
       if(action==='dash'||action==='smash'){
         const jump=action==='dash' ? .34 : .26;
         if(age>=jump&&age<jump+.61)held=['Space','Enter'];
         else if(age<1.04)held=['Enter'];
       }else if(action==='groundslam' && age>.65 && age<1.22)held=['Space','Enter'];
       else if(action==='stompinplace'&&Math.abs(dx)<105&&age<.47)held=[away];
       else if(action==='walk'&&Math.abs(dx)<71)held=[away];
       else if(action==='fireswarm'){
         if(age>.08&&age<.78)held=['Enter','Space'];
         if(close&&cool<=0&&Math.abs(dx)>68)held=[dir,'c'];
         else if(Math.abs(dx)<68)held=[away];
       }
     }else if(hidden){
       const lane=state.projectiles.find(e=>e[0]==='lasermanbossbeam'&&e[3]<.55);
       if(lane&&Math.abs(lane[1]+7-x-11)<29)held=[x<5240?'ArrowRight':'ArrowLeft'];
     }else if (Math.abs(dx)<46 && cool<=0)held=[dir,'c'];
     else if(stand && (action==='fastskate'||action==='dash') && Math.abs(dx)<94 && age>.3)held.push('Space');
     // Dash is triggered on a new press, so release the key between parries.
     if(held.includes('c') && (active.has('c') || state.player[7]>0 || !stand&&state.player[8]))held=['Enter',dir];
     if(stage==='SmokeMan'&&Math.abs(dx)<44&&state.player[7]<=0){
       let out=x>800?'ArrowLeft':'ArrowRight';
       if(cool<=0&&!active.has('c'))held=[out,'c'];
       else if(Math.abs(dx)<25)held=[out,'Enter'];
     }
     state=await keys(held,6);
     if(state.player?.[2]!==hp||state.boss?.[3]!==health)console.log(n/60|0,action,Math.round(x),Math.round(bx),held.join(),state.player?.[2],state.boss?.[3]);
     const key=state.boss?.[4];
     if(actions.at(-1)!==key)actions.push(key);
     if((state.clones>0||state.projectiles.length||state.hitFlashes>0)&&!snapshots.has(key)&&state.boss){
        snapshots.add(key);
        await page.screenshot({path:'feel-boss/'+stage+'-'+key+'.png'});
     }
   }
   await keys([],stage==='ShadowArena'?86:50);state=await page.evaluate(()=>fightState());
   console.log(stage,(n/60).toFixed(1),state.player?.[2],state.winner,state.clear,state.boss?.slice(0,4),state.doors,actions.join(' '));
   await page.screenshot({path:'feel-boss/'+stage+'-end.png'});
   report.push({stage,seconds:n/60,before,after:state,actions});
   await page.evaluate(()=>ig.system.startRunLoop());
   await page.waitForTimeout(80);
   if(!state.winner)throw Error('Defeat in '+stage)
  }
  const assert=require('node:assert/strict');
  const check=()=>page.evaluate(()=>[localStorage.getItem('megaRan.rush.seconds.v1'),localStorage.getItem('gameState.state')]);
  const info=await check();console.log(info);
  assert(+info[0]>1&&JSON.parse(info[1]).weaponPower===42);
  await press('Space');await page.waitForFunction(()=>ig.game.round===1);
  await page.evaluate(()=>ig.game.player.kill());await page.waitForFunction(()=>ig.game.lost,{},{timeout:3200});await page.waitForTimeout(100);
  await page.screenshot({path:'lost.png'});await press('ArrowUp');await press('Space');
  await page.waitForFunction(()=>ig.game instanceof StartScreen);
  await page.reload();await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  assert.deepEqual(await check(),info);assert.equal(errs.size,0);console.log('PASS');
 }finally{
   fs.writeFileSync('feel-boss/fight-report.json',JSON.stringify(report,null,2));await browser.close();
 }
})();
