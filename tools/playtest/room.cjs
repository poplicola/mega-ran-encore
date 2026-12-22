const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
for (const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
 const p=await b.newPage({viewport:{width:1000,height:760}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const delay=n=>p.waitForTimeout(n),key=async k=>{await p.keyboard.press(k,{delay:70});await delay(100)};
 await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 for(const k of ['ArrowUp','ArrowUp','Space'])await key(k);
 assert(await p.evaluate(()=>ig.game.room));
 const n=await p.evaluate(()=>ig.game.available);
 for(let i=0;i<n;i++){
  if(i)await key('ArrowDown');
  await p.waitForFunction(()=>ig.music.currentTrack.currentTime>.15,null,{timeout:3000});
  await key('ArrowRight');await key('Space');
  const state=await p.evaluate(()=>[ig.game.song,ig.music.currentTrack.currentTime,ig.music.currentTrack.paused,ig.game.songs[ig.game.song][0],ig.music.currentTrack===ig.music.namedTracks[ig.game.songs[ig.game.song][0]]]);
  console.log(...state);assert(state[0]===i&&state[1]>=5&&state[2]&&state[4]);
  if(i===2)await p.screenshot({path:engine.name()+'-room.png'});
  await key('Space');
 }
 await key('ArrowDown');assert.equal(await p.evaluate(()=>ig.game.song),0);
 await key('Enter');await key('ArrowRight');assert.equal(await p.evaluate(()=>ig.game.art),1);
 await p.screenshot({path:engine.name()+'-gallery.png'});
 await key('Escape');await key('Escape');
 assert(await p.evaluate(()=>ig.game instanceof StartScreen));assert.deepEqual(errors,[]);
 console.log('PASS',engine.name());
 }finally{await b.close()}
}
})()
