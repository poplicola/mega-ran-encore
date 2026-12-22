const {capture,save}=require('./record.cjs');
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const mode='win';
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1000,height:775}}),errs=[];
  p.on('pageerror',e=>{errs.push(e.message);console.log('page error',e.stack)});
  await p.goto(process.env.URL||'http://127.0.0.1:8173/');
  await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  const campaign=await p.evaluate(()=>{
    const name='gameState.state';
    const existing=JSON.stringify({key:'state',maxHealth:343,level:12,clears:{LaserMan:{count:4}},books:['sample'],weaponPower:155});
    localStorage.setItem(name,existing);return existing;
  });
  const key=async k=>{await p.keyboard.press(k,{delay:50});await p.waitForTimeout(60)};
  const shot=async k=>p.locator('canvas').screenshot({path:mode+'-'+k+'.png'});
  const state=()=>p.evaluate(()=>{const g=ig.game;return {x:Math.round(g.player.pos.x),y:Math.round(g.player.pos.y),air:g.airKills,gold:g.collected,beat:+g.beat.toFixed(2),hp:g.player.health,score:g.score,chain:g.longest,kills:g.kills,sync:g.perfect,paused:g.paused,win:g.won,high:Mixtape.best(),elapsed:ig.music.currentTrack.currentTime,muted:ig.music.volume===0,campaign:localStorage.getItem('gameState.state')===window.original}});
  await p.evaluate(s=>window.original=s,campaign);
  for(const k of ['ArrowDown','ArrowDown','Space'])await key(k);
  await p.waitForFunction(()=>ig.game.mixtape,{},{timeout:3000});
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const frozen=await state();
  assert(frozen.paused);assert(frozen.hp===60);assert(frozen.campaign);
  await p.waitForTimeout(300);
  assert.equal((await state()).beat,frozen.beat);
  await key('Escape');await capture(p);
  await p.evaluate(mode=>{
    window.dispatchEvent(new Event('pagehide'));
    let down=new Set(),lastTap=-1;
    const set=(key,want)=>{
      if(down.has(key)===want)return;
      window.dispatchEvent(new KeyboardEvent(want?'keydown':'keyup',{keyCode:key,bubbles:true,cancelable:true}));
      want?down.add(key):down.delete(key);
    };
    // All actions go through keyboard events. The song is the clock.
    const moves=[
      [0,160],[2,136],[4,193],[5.15,256,'dash'],[6.2,145],
      [8.0,72,'jump'],[9.6,151,'jump'],[11.2,232,'dash'],[12,263],
      [13.65,167,'jump'],[15,160],[16.28,89,'dash'],[17.65,172],
      [19.3,229,'jump'],[20.84,155],[22.67,99,'dash'],
      [24.3,154,'jump'],[25.12,178,'jump'],[26.48,249,'dash'],
      [28.65,155],[30.1,84,'jump'],[31.3,160,'dash'],[32.21,238],
      [33.95,162,'jump'],[34.87,156,'jump'],[36.5,80,'dash'],
      [38.44,143],[40.12,72,'jump'],[41.7,173,'dash'],[43.15,243],
      [44.5,201,'jump'],[45.49,155,'jump'],[46.83,84,'dash'],
      [48.76,164],[50.64,246,'jump'],[52.62,165,'dash'],[53.88,116],
      [55.15,73,'dash'],[56.42,153,'jump'],[57.3,157,'jump'],
      [58.63,234,'dash'],[59.82,172],[61.1,83,'jump'],[62.67,157,'jump'],
      [64.63,89,'dash'],[65.91,159],[67.13,241,'dash'],
      [68.27,230,'jump'],[69.25,156,'jump'],[70.58,90,'dash'],
      [71.91,169],[73.26,226,'dash'],[74.38,159],[75.82,72,'jump'],
      [77.17,163,'dash'],[78.86,233,'jump'],[80.2,146,'dash'],
      [81.65,87],[82.82,149,'jump'],[83.69,148,'jump'],
      [85.33,238,'dash'],[86.9,169],[88.14,248,'jump'],[89.52,148,'dash'],
      [91.24,78,'jump'],[92.6,157,'jump'],[93.92,242,'dash'],
      [95.4,156],[96.69,89,'dash'],[97.98,172,'jump'],[98.86,170,'jump']
    ]; let action=-1;
    const tick=()=>{
      const g=ig.game,p=g.player;
      if(g.finished){for(const key of down)set(key,false);return}
      if(mode!=='idle'){
        const b=g.beat,bb=Encore.pulse(g),px=p.pos.x+11,py=p.pos.y+15;
        while(action<moves.length-1&&moves[action+1][0]<=b)action++;
        const [at,goal,move]=moves[action],dt=b-at;
        const activeDash=move==='dash'&&dt<.18;
        const enemies=g.getEntitiesByType(EntityEnemy).filter(e=>Math.abs(e.pos.y+e.size.y/2-py)<20).sort((a,b)=>Math.abs(a.pos.x-p.pos.x)-Math.abs(b.pos.x-p.pos.x));
        const danger=g.events.find(e=>e.kind==='!'&&e.beat>b-.55&&e.x!=null);
        const foe=enemies[0],sx=goal-px;
        const drift=Math.abs(sx)>8?Math.sign(sx):0;
        const fire=b>3.8&&bb.index!==lastTap&&bb.delta>=-.038&&bb.delta<.036;
        let dir=drift;
        if(danger&&Math.abs(px-danger.x)<36&&danger.beat-b<1.2)dir=px>danger.x?1:-1;
        if(foe&&!activeDash&&(fire||!dir)){
          const towards=foe.pos.x+foe.size.x/2<px?-1:1;
          if((towards<0)!==p.flip)dir=towards;
        }
        set(37,dir<0);set(39,dir>0);
        set(32,move==='jump'&&dt<.76);set(67,activeDash);
        if(fire){lastTap=bb.index;set(13,true)}else set(13,false);
      }
      requestAnimationFrame(tick);
    };tick();
  },mode);
  for(const beat of [3,7,13,20,28.4,31,32,40,52,61,74,84,90,96,101]){
    await p.waitForFunction(beat=>ig.game.finished||ig.game.beat>=beat,beat,{timeout:12000});
    const s=await state();console.log(JSON.stringify(s));assert(s.campaign);
    
    if(s.paused)break;
  }
  const s=await state();assert(s.paused);
  if(mode==='idle')assert(!s.win);
  if(mode==='win')assert(s.win);
  await save(p,mode);await key('Space');
  await p.waitForFunction(()=>!ig.game.paused);
  console.log('RESTART',await state());assert.equal((await state()).score,0);
  assert.equal((await state()).high,s.score);
  await key('p');await key('ArrowUp');await key('Enter');
  await p.waitForFunction(()=>ig.game instanceof StartScreen,{},{timeout:3000});
  await p.reload();await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  assert.equal(await p.evaluate(()=>Mixtape.best()),s.score);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gameState.state')),campaign);
  assert.deepEqual(errs,[]);
  console.log('PASS',mode);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
