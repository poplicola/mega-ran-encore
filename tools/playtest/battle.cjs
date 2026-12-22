// Play six bars on each boss to an edited pattern and take it back to the desk.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const touch=process.env.ENGINE==='webkit';
 const b=touch?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
  const p=await b.newPage({hasTouch:touch,viewport:touch?{width:430,height:850}:{width:1024,height:805}}),errors=[];
  p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
  const key=async k=>{await p.keyboard.press(k,{delay:70});await p.waitForTimeout(130)};
  const wait=(fn,timeout=5000)=>p.waitForFunction(fn,null,{timeout});
  const shot=k=>p.locator('#canvas').screenshot({path:k+'.png'});
  const point=async(x,y)=>{const a=await p.locator('#canvas').boundingBox();await p.touchscreen.tap(a.x+x*a.width/640,a.y+y*a.height/480);await p.waitForTimeout(160)};
  if(process.env.PACK)await p.context().setOffline(true);
  await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:process.env.URL||'http://127.0.0.1:8173/');
  await wait(()=>window.StartScreen&&ig.game instanceof StartScreen,9000);
  for(const k of ['ArrowUp','ArrowUp','Space','c','Enter','k'])await key(k);
  await wait(()=>ig.game.desk?.node);
  const original=await p.evaluate(()=>ig.game.desk.history[0]),edited=await p.evaluate(()=>ig.game.desk.grid);
  assert.notEqual(edited,original);
  await shot('desk');
  if(touch)await point(156,458);else await key('f');
  await wait(()=>ig.game.desk?.battle);await shot('choose');
  if(touch)await point(271,190);else await key('Enter');
  for(let z=1;z<=4;z++){
   await wait(()=>ig.game.practice?.beat&&ig.music.currentTrack?.currentTime>.5);
   const info=await p.evaluate(()=>[ig.game.practice.index,ig.game.practice.beat,Encore.pulse(ig.game).bpm,ig.music.currentTrack===ig.music.namedTracks.firstPress]);
   assert.deepEqual(info,[z,edited+'X',100,true]);
   const order=[];
   for(let i=0;i<6;i++){
     await p.waitForFunction(i=>{const s=ig.game.cadence;return s?.bar===i&&s.t>=2.94},i,{timeout:7200});
     await p.keyboard.press('Enter',{delay:50});
     order.push(await p.evaluate(()=>ig.game.cadence.drum));
     if(i===1||i===4)await shot('hit-'+z+'-'+i);
   }
   await wait(()=>ig.game.win);
   const stats=await p.evaluate(()=>[ig.game.practice.total,ig.game.practice.ms.map(Math.round),localStorage.getItem('gameState.state')]);
   console.log('ZONE',z,...stats,order);
   assert.deepEqual(order,['HAT','KICK','RIM','KICK','HAT','RIM']);
   assert.equal(stats[0],6);assert.equal(stats[2],null);
   if(z===4)await shot('finish');
   await key(z===4?'ArrowUp':'ArrowDown');await key('Enter');
  }
  await wait(()=>ig.game.desk?.node);
  assert.deepEqual(await p.evaluate(()=>[ig.game.desk.grid,ig.game.desk.legacy,ig.game.desk.j]),[edited,true,0]);
  await key('u');assert.equal(await p.evaluate(()=>ig.game.desk.grid),original);
  await key('Escape');await wait(()=>ig.game.room&&!ig.game.desk&&!ig.music.currentTrack.paused);
  assert.deepEqual(errors,[]);console.log('PASS','all four on edited pattern, saved no campaign data, restored playhead selection and undo');
 }finally{await b.close()}
})()
