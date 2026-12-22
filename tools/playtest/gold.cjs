// Check the sequencer in isolated browsers. The platform tests cover the actual pickups.
const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
(async()=>{
for(const engine of [chromium,webkit]){
 const tag=engine.name(),b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
 const p=await b.newPage({viewport:{width:1000,height:812}}),errors=[];
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)});
 const key=async k=>{await p.keyboard.press(k,{delay:85});await p.waitForTimeout(110)};
 const title=()=>p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 const snap=async name=>p.locator('#canvas').screenshot({path:tag+'-'+name+'.png'});
 const bounce=async name=>{
   const dl=p.waitForEvent('download',{timeout:4000});await key('e');
   const file=await dl;
   assert(file.suggestedFilename().includes(name));
   const path=tag+'-'+name+'.wav';await file.saveAs(path);const audio=fs.readFileSync(path);
   assert.equal(audio.length,307244);
   return audio;
 };
 if(process.env.PACK)await p.context().setOffline(true);
 await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:process.env.URL||'http://127.0.0.1:8173/');
 await title();await key('Space');await p.waitForFunction(()=>ig.game.done_loading&&ig.game.allowInput);
 const result=await p.evaluate(()=>{
   const g=ig.game;
   return ['SmokeMan','MirrorMan','LaserMan','ShadowArena'].map(k=>{
     g.loadLevel(g.levels[k]);Campaign.gold(g);return [Campaign.mask(g.gameState),g.gameState.statPoints];
   });
 });
 assert.deepEqual(result,[[1,1],[3,2],[7,3],[15,4]]);
 await p.reload();await title();await snap('earned');
 await key('ArrowDown');await key('Space');await snap('menu');await key('Escape');
 await key('ArrowUp');await key('ArrowUp');await key('ArrowUp');await key('Space');
 await p.waitForFunction(()=>ig.game.room,null,{timeout:3000});await snap('room');
 await key('c');await p.waitForFunction(()=>ig.game.desk?.node);
 const synth=await bounce('Synth');await key('k');const legacy=await bounce('2012');
 await key('k');await snap('gold');const gold=await bounce('Gold');
 assert(!synth.equals(gold)&&!legacy.equals(gold));
 await key('r');await p.waitForFunction(()=>ig.game.rhyme&&ig.music.currentTrack?.currentTime>.15,null,{timeout:4900});
 assert(await p.evaluate(()=>ig.game.pattern.endsWith('Gf')&&ig.music.currentTrack===ig.music.namedTracks.firstPress));
 await p.reload();await title();for(const k of ['ArrowUp','ArrowUp','Space','c'])await key(k);
 assert.equal(await p.evaluate(()=>ig.game.desk.gold),true);assert((await bounce('Gold')).equals(gold));
 assert.deepEqual(errors,[]);console.log(tag,'PASS: 4 zone chops, kit switch, 3 distinct WAV bounces, Rhyme Lab, reload.');
 }finally{await b.close()}
}
})()
