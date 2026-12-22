const {chromium,webkit}=require('playwright'),fs=require('fs');
const name=process.argv[2]||'SmokeMan';
const pick=['MegaBase','SmokeMan','MirrorMan','LaserMan','ShadowArena'].indexOf(name);
if(pick<1)throw Error('Choose SmokeMan, MirrorMan, LaserMan or ShadowArena');
const compact=!!process.env.QUICK, quiet=!!process.env.QUIET;
(async()=>{
const pack=process.env.CAMPAIGN_PACK;
const options={channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']};
const b=process.env.ENGINE==='webkit'&&!pack?await webkit.launch():pack?await chromium.launchPersistentContext(process.cwd()+'/test-profile',{...options,offline:true,viewport:{width:900,height:700}}):await chromium.launch(options);
const page=await b.newPage({reducedMotion:process.env.REDUCE?'reduce':'no-preference',viewport:{width:900,height:700}}),errors=[],log=[],shots=[];
let current=new Set(),frames=0,state;
const map={r:'ArrowRight',l:'ArrowLeft',j:'Space',f:'Enter',d:'c',u:'ArrowUp',o:'ArrowDown',s:'l'};
page.on('pageerror',e=>{errors.push([e.name,e.message,e.stack]);console.warn(e.name,e.message)});
try{
 await page.goto(process.env.URL|| (pack?require('node:url').pathToFileURL(pack).href:'http://127.0.0.1:'+(process.env.PORT||8173)+'/'));
 await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
 const tap=async key=>{await page.keyboard.press(key,{delay:70});await page.waitForTimeout(125)};
 if(process.env.GUEST){
   await page.click('#studioButton');await page.setInputFiles('#raceFile',process.env.GUEST);
   await page.waitForFunction(()=>RunGhost.loaded&&RunGhost.on);
   if(!await page.evaluate(()=>ig.game.choice===1))throw Error('Use a guest file starting with Smoke');
 }else {await tap('ArrowDown');await tap('Space')}
 await page.waitForFunction(()=>ig.game.selecting);
 for(let i=1;i<pick;i++)await tap('ArrowDown');
 if(process.env.GOLD){
   await page.evaluate(()=>ig.system.stopRunLoop());await page.keyboard.down('Enter');
   await page.evaluate(()=>{ig.system.run();ig.system.stopRunLoop()});await page.keyboard.up('Enter');
 }else await tap('Enter');
 await page.waitForFunction(()=>ig.game.done_loading);
 await page.evaluate(()=>{
   ig.system.stopRunLoop();
   window.observeRun=()=>{
     const g=ig.game,p=g.player,b=g.boss;
     return {stage:g.track[0],x:p?.pos.x,y:p?.pos.y,vx:p?.vel.x,vy:p?.vel.y,s:p?.standing,h:p?.health,
       cd:p?.dashCooldown,flip:p?.flip,inv:p?.invincible,warp:p?.warping,hit:p?.hurtTime,air:p?.airDashUsed,
       px:g.screen.x,py:g.screen.y,l:g.gameState.lives,deaths:g.gameState.deaths,xp:g.gameState.experience,
       fades:g.track[0]==='LaserMan'&&p?.pos.y>1100?g.getEntitiesByType(EntityLaserFadeBlock).filter(e=>e.pos.y>=1250&&e.pos.x>=p.pos.x-112&&e.pos.x<=p.pos.x+200).map(e=>[e.pos.x,e.pos.y,e.collides,Math.round(e.timer.delta()*60),e.currentAnim===e.anims.fadeIn?'fadein':e.state]):[],
       allow:g.allowInput,boss:b&&[b.name,b.pos.x,b.pos.y,b.health,b.actionState,b.stateTime,b.hidden],
       paused:g.paused,win:g.win,clear:g.gameState.clears?.[g.track[0]],doors:g.getEntitiesByType(EntityBossDoor).map(x=>x.active),
       projectiles:b?g.entities.filter(x=>x.column||x instanceof EntityMissile||x instanceof EntityLasermanbossshot||x instanceof EntitySmokemanbosscog).map(x=>[x.name,x.pos.x,x.pos.y,x.age]):[]};
   };
 });
 const paced=!!process.env.PACED||!!process.env.FILM;
 const recording=!!process.env.FILM;
 if(recording)await require('./record.cjs').capture(page);
 if(paced)await page.evaluate(()=>{window.runClock={start:performance.now(),n:0,late:0,maxLate:0}});
 const pic=async label=>{
   if(recording && !state?.win)return;
   const path=name+'-'+label+'.png';
   await page.screenshot({path});shots.push(path);
 };
 const step=async(keys,limit,until='',tag='')=>{
   const next=new Set([...keys].map(k=>map[k]));
   for(const k of current)if(!next.has(k))await page.keyboard.up(k);
   for(const k of next)if(!current.has(k))await page.keyboard.down(k);
   current=next;
   let result=await page.evaluate(async ({n,until,compact,paced})=>{
     let test=until?new Function('s', 'with(s){return ('+until+')}'):null;
     let passed=false,i=0;
     const game=ig.game,damage=[];
     for(;i<n;){
       if(paced){
         const clock=window.runClock,left=clock.start+(++clock.n*1000/60)-performance.now();
         if(left>1)await new Promise(done=>setTimeout(done,left));
         if(left < -16.67)clock.late++;
         clock.maxLate=Math.max(clock.maxLate,-left);
       }
       ig.Timer.time+=1/60;ig.system.tick=1/60;
       const before=game.player?.health;game.update();i++;
       const p=game.player;
       if(p&&before>p.health)damage.push([i,p.health,Math.round(p.pos.x),Math.round(p.pos.y),game.entities.filter(e=>(e instanceof EntityEnemy||e instanceof EntityBossenemy)&&Math.abs(e.pos.x-p.pos.x)<66&&Math.abs(e.pos.y-p.pos.y)<56).map(x=>[x.name,x.health,Math.round(x.pos.x),Math.round(x.pos.y)])]);
       if(!compact||game.paused||game.clearAt)game.draw();
       else {if(!game.fader?.isFinished)game.fader?.draw();game.introTime-=1/60;}
       ig.input.clearPressed();
       if(test&&test(observeRun())){passed=true;break;}
       if(game.paused||game.player?._killed||game.win)break;
     }
     if(compact&&!game.paused&&!game.clearAt)game.draw();
     return {i,passed,state:observeRun(),damage};
   },{n:limit,until,compact,paced});
   for(let [i,h,x,y,n] of result.damage)console.log('HIT',frames+i,h,x,y,JSON.stringify(n));
   frames+=result.i;
   state=result.state;
   state.frame=frames;log.push({frame:frames,key:keys,until,tag,...state});
   if(!quiet||tag||(!result.passed&&until))console.log(tag||'',frames,keys,result.i,'x',state.x?.toFixed(1),'y',state.y?.toFixed(1),state.s?'floor':'v'+Math.round(state.vy),state.h,'HP',state.xp,'xp',state.boss?.slice(3,5)||'',state.win?'WON':'');
   if(tag&&(!compact||process.env.PICS))await pic(tag);
   if(state.stage!==name)throw Error('Wrong stage: '+state.stage);
   if(state.deaths||!state.h)throw Error('Player died');
   if(until&&!result.passed)throw Error('Missed: '+until);
   return state;
 };
 const to=(keys,until,tag='',max=180)=>step(keys,max,until,tag);
 const go=(dir,x,tag='',max=380)=>to(dir+'f',dir==='l'?'x<='+x:'x>='+x,tag,max);
 const land=(dir,tag='')=>to(dir+'f','s && hit<=0',tag,150);
 const jump=async (dir,tag='',dash=0,hold=29)=>{
   await step(dir+'fj',dash||hold);
   if(dash)await step(dir+'fd',10);
   return land(dir,tag);
 };
 const run=async(text)=>{
   for(const command of text.trim().split(/\s+/)){
     const [key,n,tag]=command.split(':');
     if(key==='shot')await pic(n);
     else if(key==='to')await to(n,tag);
     else if(key[0]==='g')await go(key.slice(1),+n,tag);
     else if(key[0]==='J')await jump(key.slice(1),tag,+n||0);
     else if(key[0]==='L')await land(key.slice(1),n);
     else await step(key==='-'?'':key,+n,'',tag);
   }
 };
 if(!process.env.GOLD)await step('',62,'','start');
 const get=()=>state;
 const driver={run,go,step,to,land,jump,pic,get};
 if(process.env.GOLD){
   await require('./goldroute.cjs')(name,driver);
   if(!await page.evaluate(()=>Campaign.hasGold(ig.game)))throw Error('Missed the gold record');
 }else await require('./'+name+'.cjs')(driver);
 if(recording)await require('./record.cjs').save(page,name);
 if(paced)console.log('CLOCK',JSON.stringify(await page.evaluate(()=>({...runClock,elapsed:(performance.now()-runClock.start)/1000,track:ig.music.currentTrack?.currentTime}))));
 console.log('END',frames,(frames/60).toFixed(2),JSON.stringify(state),'errors',errors.length);
 if(errors.length)throw Error(errors.join(' '));
 if(!state.win)throw Error('No win');
 if(process.env.GUEST){
   if(!await page.evaluate(()=>ig.game.replay?.guest))throw Error('Missing guest');
   await page.screenshot({path:name+'-guest-result.png'});
   console.log('Race',await page.evaluate(()=>[ig.game.replay.seconds,ig.game.runSeconds]));
 }
 if(pack){
   const profile=await page.evaluate(()=>{
     const s=JSON.parse(localStorage.getItem('gameState.state'));
     return {sample:s.sample,clears:Object.keys(s.clears),deaths:s.deaths,level:s.level};
   });
   console.log('REWARD',JSON.stringify(profile));
   if(profile.clears.length!==Number(process.argv[3])||profile.sample!==name||!profile.clears.includes(name)||profile.deaths)throw Error('Campaign regression');
 }
 await page.reload();await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 if(pack&&Number(process.argv[3])===4&&!await page.evaluate(()=>ig.game.concert))throw Error('Homecoming missing');
 for(let k of ['ArrowDown','Space',...Array(pick-1).fill('ArrowDown'),'ArrowRight'])await tap(k);
 await pic('ghost-menu');await tap('Space');await page.waitForTimeout(2400);
 console.log('Ghost',await page.evaluate(()=>[RunGhost.on,ig.game.replay?.frames?.length,ig.game.player?.pos.x,ig.game.entities.length]));
 await pic('ghost');if(!await page.evaluate(()=>ig.game.replay?.frames.length>200))throw Error('Missing ghost');
} catch(e){
 console.warn('FAIL',e.message,JSON.stringify(state));process.exitCode=1;
 await page.screenshot({path:name+'-fail.png'});
} finally{
 fs.writeFileSync(name+'-run.json',JSON.stringify({frames,errors,shots,log},null,2));
 await b.close();
}
})();
