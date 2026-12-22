const {capture,save}=require('./record.cjs');
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const mode=process.argv[2]||'mix',night=mode.startsWith('night'),song=Number(night);
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
  const p=await browser.newPage({viewport:{width:1000,height:775}}),errs=[];
  p.on('pageerror',e=>{errs.push(e.message);console.log('page error',e.stack)});
  await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
  await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  const campaign=await p.evaluate(()=>{
    const name='gameState.state';
    const existing=JSON.stringify({key:'state',maxHealth:343,level:12,clears:{LaserMan:{count:4}},books:['sample'],weaponPower:155});
    localStorage.setItem(name,existing);return existing;
  });
  const key=async k=>{await p.keyboard.press(k,{delay:50});await p.waitForTimeout(60)};
  const shot=async k=>p.locator('canvas').screenshot({path:mode+'-'+k+'.png'});
  const state=()=>p.evaluate(()=>{const g=ig.game;return {x:Math.round(g.player.pos.x),y:Math.round(g.player.pos.y),air:g.airKills,gold:g.collected,beat:+g.beat.toFixed(2),hp:g.player.health,score:g.score,chain:g.longest,kills:g.kills,sync:g.perfect,paused:g.paused,win:g.won,high:Mixtape.best(g.song),otherHigh:Mixtape.best(1-g.song),song:g.song,power:g.dashCount,train:g.trainsBroken,vault:g.vaults,elapsed:ig.music.currentTrack.currentTime,muted:ig.music.volume===0,campaign:localStorage.getItem('gameState.state')===window.original}});
  await p.evaluate(s=>window.original=s,campaign);
  for(const k of ['ArrowDown','ArrowDown',...(night?['ArrowRight']:[]),'Space'])await key(k);
  await p.waitForFunction(()=>ig.game.mixtape,{},{timeout:3000});
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const frozen=await state();
  assert.equal(frozen.song,song);assert(frozen.paused);assert(frozen.hp===60);assert(frozen.campaign);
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
    const dayMoves=[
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
    ];
    const nightMoves=[
      [0,160],[2,120],[3.7,76],[4.3,170,'dash'],[5.8,267,'jump'],[7.38,174,'jump'],[8.68,80,'dash'],
      [10.5,146],[12.18,75,'dash'],[13.83,150],[15.9,202],[16.3,241,'dash'],
      [17.63,166,'jump'],[18.55,107,'jump'],[20.45,175,'dash'],[22.4,249],
      [23.7,172,'jump'],[24.63,98,'jump'],[26.37,74],[27.65,44,'jump'],
      [29.1,151,'dash'],[30.8,199],[31.94,90,'dash'],[33.85,130,'jump'],
      [35.53,200,'jump'],[37.3,264,'dash'],[39.3,145],[40.27,222,'jump'],[41.19,196,'jump'],
      [43.36,160],[44.32,254,'dash'],[46.1,165,'jump'],[47.1,105,'jump'],
      [48.58,73,'dash'],[50.2,149],[51.3,257,'jump'],[53.52,217,'jump'],[55.1,175],[56.42,88,'dash'],
      [58.22,150,'jump'],[59.2,233,'jump'],[61.4,158,'dash'],[63.6,67,'jump'],
      [65.62,150,'dash'],[67.81,85,'jump'],[68.84,66,'jump'],[70.1,166],[71.25,178],
      [72.28,243,'dash'],[74.44,169,'jump'],[75.39,115,'jump'],[77.34,76,'dash'],
      [78.84,168],[80.4,264,'jump'],[82.65,157],[84.42,72,'dash'],[86.4,153,'jump'],[87.4,230,'jump'],
      [89.56,266,'dash'],[91.7,199],[93.39,155,'jump'],[94.62,169],[96.43,251,'dash'],
      [98.53,159,'jump'],[99.48,222,'jump'],[101.44,110,'dash'],[103.2,70],
      [104.61,148,'jump'],[105.57,209,'jump'],[107.21,162],[108.48,75,'dash'],
      [110.41,149,'jump'],[111.43,232,'jump'],[113.22,154,'dash'],[115.31,179],
      [116.35,269,'dash'],[118.4,170,'jump'],[119.35,66,'jump'],[121.5,153,'dash'],
      [123.2,219,'jump'],[124.67,153],[126.34,45,'dash'],[128.21,162,'jump'],[129.15,217,'jump'],
      [130.42,125,'dash']
    ];
    const night=ig.game.song===1,moves=night?nightMoves:dayMoves;
    let action=-1, jumped=-1,stopped=false;
    window.trace=[];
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
        const fire=b>.8&&bb.index!==lastTap&&bb.delta>=-.038&&bb.delta<.036;
        let dir=drift;
        if(danger&&Math.abs(px-danger.x)<36&&danger.beat-b<1.2)dir=px>danger.x?1:-1;
        if(foe&&!activeDash&&(fire||!dir)){
          const towards=foe.pos.x+foe.size.x/2<px?-1:1;
          if((towards<0)!==p.flip)dir=towards;
        }
        const train=g.train;
        let extra=false;
        if(night&&train&&p.standing&&py>166){
          const towards=-train.dir;
          const gap=towards*(train.x-px);
          if(gap>44&&gap<175&&g.charge===4&&p.dashCooldown<=0){dir=towards;extra=true}
          if(gap>53&&gap<93&&!extra&&jumped<train.beat){
            jumped=train.beat;window.leapUntil=b+.77;dir=towards
          }
        }
        if(night&&activeDash&&p.standing&&py>166&&g.train){
          const gap=-g.train.dir*(g.train.x-px);if(gap>0)dir=-g.train.dir;
        }
        set(37,dir<0);set(39,dir>0);
        set(32,(move==='jump'&&dt<.76)||b<(window.leapUntil||0));set(67,activeDash||extra);
        if(fire){lastTap=bb.index;set(13,true)}else set(13,false);
      }
      window.trace.push([+g.beat.toFixed(2),Math.round(p.pos.x),Math.round(p.pos.y),p.health,g.kills,g.dashCount,g.train?.x,g.perfect,g.collected,g.charge,+performance.now().toFixed(2)]);
      requestAnimationFrame(tick);
    };tick();
  },mode);
  for(const beat of [3,7,13,20,28.4,36,44,52,61,68,74,84,90,96,100.5,108,116,126,133]){
    await p.waitForFunction(beat=>ig.game.finished||ig.game.beat>=beat,beat,{timeout:12000});
    const s=await state();console.log(JSON.stringify(s));assert(s.campaign);
    
    if(s.paused)break;
  }
  const s=await state();assert(s.paused);
  if(mode==='idle')assert(!s.win);else assert(s.win);
  await shot('score');
  require('fs').writeFileSync(mode+'-trace.json',await p.evaluate(()=>JSON.stringify(window.trace)));
  assert.equal(s.otherHigh,0);
  await save(p,mode);
  await key('ArrowDown');await key('Enter');
  await p.waitForFunction(song=>ig.game.mixtape&&!ig.game.paused&&ig.game.song!==song,song,{timeout:3000});
  assert.equal((await state()).high,0);assert.equal((await state()).otherHigh,s.score);
  await key('p');await key('ArrowDown');await key('ArrowDown');await key('Enter');
  await p.waitForFunction(()=>!ig.game.paused);
  console.log('RESTART',await state());assert.equal((await state()).score,0);
  assert.equal((await state()).high,s.score);
  await key('p');await key('ArrowUp');await key('Enter');
  await p.waitForFunction(()=>ig.game instanceof StartScreen,{},{timeout:3000});
  await p.reload();await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  assert.equal(await p.evaluate(song=>Mixtape.best(song),song),s.score);
  assert.equal(await p.evaluate(()=>localStorage.getItem('gameState.state')),campaign);
  assert.deepEqual(errs,[]);
  console.log('PASS',mode,'win',s.win);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
