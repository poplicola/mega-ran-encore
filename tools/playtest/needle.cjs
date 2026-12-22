const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const browser=await chromium.launch({channel:'chrome'});
 try{
 for(const reducedMotion of ['no-preference','reduce']){
 const page=await browser.newPage({viewport:{width:900,height:724},reducedMotion}),errors=[];
 page.on('pageerror',e=>{console.log('ERROR',e.message);errors.push(e.message)});
 await page.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
 await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 for(const k of ['ArrowDown','Space','Space']){await page.keyboard.press(k,{delay:75});await page.waitForTimeout(115);}
 await page.waitForFunction(()=>ig.game.done_loading);
 await page.evaluate(()=>{
  ig.system.stopRunLoop();
  const g=ig.game;
  window.advance=n=>{for(let i=0;i<n;i++){ig.Timer.time+=1/window.hz;ig.system.tick=1/window.hz;g.update();g.draw();ig.input.clearPressed()}
  let p=g.player;return {d:p.dropTime,attack:p.dropShock,v:p.vel.y,y:p.pos.y,hp:p.health,dash:p.airDashUsed,standing:p.standing,killed:window.foe?._killed,xp:g.gameState.experience}};
 });
 for(let hz of [30,60,120,144]){
  for(let stomp of [true,false]){
   await page.evaluate(([hz,stomp])=>{
    window.hz=hz;const g=ig.game;g.loadLevel(g.levels.SmokeMan);
    advance(hz*2);const p=g.player;
    p.pos={x:102,y:22};p.last={...p.pos};p.vel.x=p.vel.y=0;p.standing=false;p.warping=0;p.airDashUsed=false;
    window.foe=stomp?g.spawnEntity(EntityCastrocopter,104,102,{}):null;
    if(window.foe){foe.update=function(){};foe.vel={x:0,y:0}}
    advance(1);
   },[hz,stomp]);
   await page.keyboard.down('ArrowDown');await page.keyboard.down('c');
   const tick=async n=>page.evaluate(n=>advance(n),n);
   const a=await tick(Math.round(hz*.12));
   if(hz===60&&stomp)await page.screenshot({path:reducedMotion+'-drop.png'});
   await page.keyboard.up('c');await page.keyboard.up('ArrowDown');
   const b=await tick(Math.round(hz*.11));
   if(hz===60&&stomp)await page.screenshot({path:reducedMotion+'-bounce.png'});
   const c=await tick(Math.round(hz*.17));
   console.log(reducedMotion,hz,stomp,a.d,b.v,c.y,c.standing,c.killed,c.hp);
   assert(a.d>0&&c.hp===100);
   if(stomp)assert(c.killed&&!c.dash&&b.v<0);
   else assert(c.standing&&c.d===0);
  }
 }
 assert.deepEqual(errors,[]);await page.close();
 }
 console.log('PASS')
 }finally{await browser.close()}
})()
