// Run with node routes.cjs in an empty output folder. Isolated Chrome, real key events,
// fixed 60 Hz update steps. Only marked setups move the player or alter health.
const { chromium } = require('playwright'), fs=require('fs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:900,height:700}});
  const report=[];
  page.on('pageerror',e=>{report.push({error:e.stack});console.error(e.stack);process.exitCode=1});
  try{
    await page.goto(process.env.URL||'http://127.0.0.1:8173/');
    await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
    await page.keyboard.press('Space',{delay:75});
    await page.waitForFunction(()=>ig.game.done_loading);
    await page.evaluate(()=>{
      ig.system.stopRunLoop();
      window.advance=n=>{
        for(let i=0;i<n;i++){
          ig.system.tick=ig.Timer.timeScale/60;ig.Timer.time+=ig.system.tick;
          ig.game.update();
          if(i===n-1)ig.game.draw();
          else {if(!ig.game.fader?.isFinished)ig.game.fader?.draw();ig.game.introTime-=1/60;}
          ig.input.clearPressed();
        }
      }
      advance(140);
    });
    const ev=fn=>page.evaluate(fn);
    const tick=n=>page.evaluate(n=>advance(n),n);
    async function press(key,frames=2){
      const keys=key.split(' ');
      for(const k of keys)await page.keyboard.down(k);
      await tick(frames);
      for(const k of keys)await page.keyboard.up(k);
      await tick(2);
    }
    async function show(label,shot=false){
      const r=await ev(()=>{
        const g=ig.game,s=g.gameState,p=g.player,b=g.boss,c=g.getEntityByName('EP1TeleporterControl');
        return {stage:g.track[0],at:[p?.pos.x,p?.pos.y].map(Math.round),screen:[g.screen.x,g.screen.y].map(Math.round),health:p?.health,canMove:g.allowInput,boss:b&&[b.name,b.health],lives:s.lives,doors:g.getEntitiesByType(EntityBossDoor).map(d=>d.active),control:c&&[c.options.length,c.selectedItem,c.activated,g.getEntityByName('SmokeZoneTeleporter').active],action:g.actionText,win:g.win,clears:Object.keys(s.clears||{}),saved:Object.keys(JSON.parse(localStorage.getItem('gameState.state')||'{}').clears||{}),items:Object.keys(s.collectables),built:Object.keys(s.constructions),arena:g.getEntityByName('EP1BossDoor')?.active,bridge:g.getEntityByName('Puzzle1')?.active};
      });
      console.log(label,JSON.stringify(r));report.push({label,...r});
      if(shot)await page.screenshot({path:label+'.png'});
      return r;
    }
    const warp=(x,y,camera)=>page.evaluate(({x,y,camera})=>{
      const p=ig.game.player;
      p.pos={x,y};p.last={x,y};p.vel={x:0,y:0};if(camera!=null)ig.game.screen.y=camera;
    },{x,y,camera});
    const stage=async name=>{await page.evaluate(name=>ig.game.loadLevel(ig.game.levels[name]),name);await tick(160)};
    await show('start');
    await press('ArrowRight',320);await show('lift',true);
    await press('ArrowUp',3);await tick(370);await show('floor',true);
    await press('ArrowLeft',52);await show('smoke-pad',true);
    await press('ArrowLeft Space',55);await show('via-mirror-pad');
    await press('ArrowLeft',34);await press('ArrowLeft Space',60);await press('ArrowLeft',6);await tick(15);await show('terminal',true);
    await press('ArrowDown');await press('Enter');await show('select-smoke',true);
    await press('ArrowRight',40);await press('ArrowRight Space',55);await press('ArrowRight',20);await press('ArrowRight Space',20);await tick(42);await show('outbound',true);
    // Keep the outbound press down through arrival. Then try a tap and
    // an interrupted hold. Only a separate, sustained Up should return.
    async function testArrival(zone){
      await page.keyboard.down('ArrowUp');await tick(250);
      await page.keyboard.up('ArrowUp');await tick(3);
      await press('ArrowUp');await tick(115);
      await press('ArrowUp',23);await tick(30);
      await press('ArrowUp',22);await tick(3);
      if(!await ev(()=>ig.game.fader.isFinished && !ig.game.returnProgress))throw Error(zone+' started an unintended return');
    }
    await testArrival('SmokeMan');await show('arrived',true);
    await press('ArrowUp',48);await tick(192);await show('returned',true);
    for(const [destination,pad] of [['MirrorMan',1362],['LaserMan',843]]){
      await stage('MegaBase');
      if(destination==='MirrorMan'){
        await warp(1268,1538,1376);await tick(8);await press('ArrowDown');await press('ArrowDown');await press('Enter');
      }
      await warp(pad,1518,1376);await tick(9);
      await press('ArrowUp');await tick(125);
      await press('ArrowUp',60);await tick(120);
      await press('ArrowUp');await tick(115);await show(destination+'-arrival',true);
      await press('ArrowUp',48);await tick(194);await show(destination+'-entry-return');
    }
    for (const [name,x,y,cy] of [['SmokeMan',650,1794,1680],['MirrorMan',3024,898,784],['LaserMan',5092,1346,1216],['ShadowArena',874,1670,1652]]){
      try{
        await stage(name);
        await press('ArrowRight Enter',45);await press('ArrowRight Space Enter',44);
        await show(name+'-opening',true);
        await warp(x,y,cy);await press('ArrowRight',15);await tick(40);
        await show(name+'-trigger',true);
        await tick(545);await show(name+'-fight',true);
        // Low-health setup. Fire normally, then use an existing projectile collision
        // near the boss if a naturally aimed volley missed. Call both normal callbacks explicitly.
        await ev(()=>{ig.game.boss.health=1});
        await press('Enter',39);
        if(!await ev(()=>ig.game.clearAt||ig.game.win)){
          await page.keyboard.down('Enter');
          const lined=await ev(()=>{
            for(let k=0;k<180;k++) {
              const b=ig.game.boss;
              if(!b||ig.game.clearAt||ig.game.win)return k;
              const shot=ig.game.getEntitiesByType(EntityProjectile)[0];
              if(shot && b.collides && (b.invincibleTimer?b.invincibleTimer.delta()>0:b.vulnerable && b.hitDelay<=0)){
                b.collideWith(shot,'x');shot.collideWith(b,'x');
              }
              advance(1);
            }
            return -1;
          });
          await page.keyboard.up('Enter');await tick(2);report.push({name,alignedShotFrames:lined});
        }
        await tick(128);const victory=await show(name+'-victory',true);
        if(!victory.win||!victory.saved.includes(name)){console.error('clear failed',name);process.exitCode=1}
        if(victory.win)await press('p');
        const exit={SmokeMan:[1308,1774,1680],MirrorMan:[3496,925,784],LaserMan:[5487,1340,1216],ShadowArena:[974,1225,1168]}[name];
        await warp(...exit);await tick(14);await show(name+'-exit',true);
        await press('ArrowUp');await tick(195);await show(name+'-return');
      }catch(err){console.error(name,err);report.push({name,error:err.message});process.exitCode=1}
    }
    for(const [n,x,y] of [['SmokeMan',1166,1820],['SmokeMan',1348,652],['MirrorMan',872,476],['MirrorMan',1254,908],['MirrorMan',3304,92],['LaserMan',294,1276]]){
      await stage(n);await warp(x,y-13,Math.max(0,y-130));await tick(8);await show('pickup-'+x)
    }
    await stage('MegaBase');await warp(1958,1712,1616);await tick(5);await show('construction1',true);
    await press('Enter');await tick(32);await show('built1',true);
    await warp(2069,1666,1616);await tick(5);await show('construction2',true);
    await press('Enter');await tick(32);await show('built2',true);
    await stage('MegaBase');await warp(1958,1712,1616);await tick(5);await show('revisit',true);
    await press('Space',4);await press('Enter',2);await tick(52);await show('bridge-shot',true);
    await press('ArrowRight Space',50);await press('ArrowRight',370);await tick(12);await show('crossed',true);
    await press('ArrowLeft',17);await tick(12);await press('Enter');await show('unlock-arena',true);
    await warp(2199,2258,2096);await tick(5);await press('ArrowRight',130);await show('arena-door',true);
    await press('ArrowRight',47);await tick(15);await press('Enter');await show('activate-arena',true);
    await press('ArrowLeft Space',50);await tick(16);await press('ArrowUp');await tick(195);await show('arena-arrival',true);
    await page.goto(process.env.URL||'http://127.0.0.1:8173/');
    await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
    await page.keyboard.press('Space',{delay:70});
    await page.waitForFunction(()=>ig.game.done_loading);
    await show('restored');
    const result=Object.fromEntries(report.map(r=>[r.label,r]));
    const checks={
      keysToSmoke:result.arrived?.stage==='SmokeMan' && result.returned?.stage==='MegaBase',
      mirror:result['MirrorMan-arrival']?.stage==='MirrorMan' && result['MirrorMan-entry-return']?.stage==='MegaBase',
      laser:result['LaserMan-arrival']?.stage==='LaserMan' && result['LaserMan-entry-return']?.stage==='MegaBase',
      bridge:result['bridge-shot']?.bridge && result.crossed?.at[0]>2700,
      arena:result['arena-arrival']?.stage==='ShadowArena',
      reload:result.restored?.clears.length===4 && result.restored?.items.length===6 && result.restored?.built.length===2
    };
    for(const name of ['SmokeMan','MirrorMan','LaserMan','ShadowArena']){
      checks[name+'-trigger']=!!result[name+'-trigger']?.boss&&result[name+'-fight']?.canMove;
      checks[name+'-victory']=!!result[name+'-victory']?.win && result[name+'-victory']?.saved.includes(name);
      if(name!=='ShadowArena')checks[name+'-exit']=result[name+'-return']?.stage==='MegaBase';
    }
    report.push({checks});console.log(JSON.stringify(checks));
    if(!Object.values(checks).every(Boolean))process.exitCode=1;

  }finally{fs.writeFileSync('results.json',JSON.stringify(report,null,2));await browser.close()}
})();
