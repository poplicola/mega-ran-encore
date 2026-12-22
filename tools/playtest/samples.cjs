const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
 const p=await b.newPage({viewport:{width:900,height:725}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.stack)});
 const url=process.argv[2]||'http://127.0.0.1:'+(process.env.PORT||8173)+'/';
 if(url.startsWith('file:'))await p.context().setOffline(true);
 await p.goto(url);
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 await p.evaluate(()=>{
  const clears={};for(const k of ['SmokeMan','MirrorMan','LaserMan','ShadowArena'])clears[k]={best:123,count:1};
  localStorage.setItem('gameState.state',JSON.stringify({clears}));
 });
 const key=async k=>{await p.keyboard.press(k,{delay:55});await p.waitForTimeout(110)};
 for(const k of ['ArrowDown','Space','Space'])await key(k);
 await p.waitForFunction(()=>ig.game.done_loading&&ig.game.player&&!ig.game.player.warping&&ig.game.allowInput);
 await p.evaluate(()=>{
  ig.system.stopRunLoop();
  window.tick=n=>{
   for(let i=0;i<n;i++){ig.Timer.time+=1/60;ig.system.tick=1/60;ig.game.update();ig.game.draw();ig.input.clearPressed()}
  };
  tick(60);
 });
 const press=async k=>{await p.keyboard.down(k);await p.evaluate(()=>tick(1));await p.keyboard.up(k);await p.evaluate(()=>tick(2))};
 for(const name of ['SmokeMan','MirrorMan','LaserMan','ShadowArena','dry']){
  await press('p');await press('ArrowRight');
  const state=await p.evaluate(()=>[ig.game.paused,Samples.equipped(ig.game).key,JSON.parse(localStorage.getItem('gameState.state')).sample]);
  assert.deepEqual(state,[true,name,name]);if(engine===chromium)await p.screenshot({path:name+'-menu.png'});
  await press('Escape');
  const result=await p.evaluate(()=>{
    const g=ig.game,p=g.player;
    p.flip=false;p.fireDelay=0;p.fireCount=3;p.fireBuffer=0;p.fire();
    const shots=g.getEntitiesByType(EntityProjectile),first=shots[0],n=shots.length,kind=first?.sample?.key;
    const danger=kind==='ShadowArena'?g.spawnEntity(EntityTinyturretprojectile,first.pos.x+38,first.pos.y+7,{velocityX:0,velocityY:0}):null;
    const velocities=shots.map(e=>[e.vel.x,e.vel.y]);
    tick(6);
    if(kind==='MirrorMan'&&!first._killed)first.handleMovementTrace({collision:{x:true},pos:{...first.pos}});
    return {n,kind:kind||'dry',velocities,reflected:first.vel.x<0,blocked:!!danger?._killed,reach:first.reach};
  });
  console.log(engine.name(),name,JSON.stringify(result));
  if(engine===chromium)await p.screenshot({path:name+'-shot.png'});
  assert.equal(result.kind,name);assert.equal(result.n,name==='SmokeMan'?3:name==='MirrorMan'?2:1);
  if(name==='SmokeMan')assert(result.velocities[1][1]<0&&result.velocities[2][1]>0);
  if(name==='ShadowArena')assert(result.blocked);
  if(name==='MirrorMan')assert(result.reflected);
  if(name==='LaserMan')assert(result.reach>320);
  await p.evaluate(()=>{for(const e of ig.game.getEntitiesByType(EntityProjectile))e.kill();tick(28)});
 }
 assert.deepEqual(errors,[]);
 }finally{await b.close()}
}
})().catch(e=>{console.error(e);process.exitCode=1});
