// Export one playable WAV from the score card. Accept it in a second,
// clean browser profile and play the guest round without a save transfer.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
(async()=>{
 const touch=process.env.ENGINE==='webkit',gold=process.env.GOLD_SAVE;
 const b=touch?await webkit.launch():await chromium.launch({channel:'chrome'});
 const errors=[];
 const make=async()=>{
  const p=await b.newPage({hasTouch:touch,viewport:touch?{width:390,height:820}:{width:1000,height:780}});
  p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
  if(process.env.PACK)await p.context().setOffline(true);
  await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:process.env.URL||'http://127.0.0.1:8173/');
  await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  return p;
 };
 try{
  let p=await make();
  const key=async k=>{await p.keyboard.press(k,{delay:65});await p.waitForTimeout(130)};
  const wait=(fn,timeout=6000)=>p.waitForFunction(fn,null,{timeout});
  const shot=name=>p.screenshot({path:name+'.png'});
  const exportRound=async name=>{
   const dl=p.waitForEvent('download',{timeout:5000});
   if(touch){const a=await p.locator('#canvas').boundingBox();await p.touchscreen.tap(a.x+a.width/2,a.y+a.height*449/480)}
   else await key('e');
   const f=await dl;console.log(f.suggestedFilename());await f.saveAs(name);
  };
  const play=async()=>{
   await wait(()=>ig.game.practice?.beat&&ig.music.currentTrack?.currentTime>.4);
   for(let i=0;i<6;i++){
    await p.waitForFunction(i=>{let s=ig.game.cadence;return s?.bar===i&&s.t>2.94},i,{timeout:6000});
    await p.keyboard.press('Enter',{delay:55});
   }
   await wait(()=>ig.game.win);
   return await p.evaluate(()=>[ig.game.practice.beat,ig.game.practice.index,BeatMatch.mark(ig.game.practice),ig.game.practice.guest]);
  };
  if(gold){
    await p.click('#studioButton');await p.setInputFiles('#saveFile',gold);
    await Promise.all([p.waitForNavigation(),p.click('#acceptSave')]);await wait(()=>window.StartScreen&&ig.game instanceof StartScreen);
  }
  for(const k of ['ArrowUp','ArrowUp','Space','c'])await key(k);
  if(!gold)for(const k of ['Enter','k'])await key(k);
  await shot('desk');await key('f');await key('ArrowDown');await key('Enter');
  const [beat,index,result]=await play();await shot('sender');console.log(index,result,beat.slice(256));
  assert.equal(index,2);assert.equal(result.hits,6);assert.equal(beat.slice(256),gold?'Gf':'X');
  await exportRound('send.wav');await p.close();p=await make();
  const before=await p.evaluate(()=>JSON.stringify(localStorage));
  await p.click('#studioButton');
  const data=fs.readFileSync('send.wav');assert.equal(data.length,307292);
  for(const bad of [data.subarray(0,307244),Buffer.alloc(307292),Buffer.concat([data.subarray(0,307253),Buffer.from([99]),data.subarray(307254)])]){
    await p.setInputFiles('#beatFile',{name:'bad.wav',mimeType:'audio/wav',buffer:bad});
    await p.waitForTimeout(120);
    assert(await p.locator('#acceptBeat').isHidden());assert.match(await p.innerText('#saveNote'),/original Beat Match/);
  }
  const fc=p.waitForEvent('filechooser');await p.click('#chooseBeat');await (await fc).setFiles('send.wav');
  await p.waitForSelector('#acceptBeat:visible',{timeout:3800});await shot('invite');await p.click('#acceptBeat');
  const [same,z,r,guest]=await play();await shot('guest');
  assert.equal(beat,same);assert.equal(index,z);assert.equal(result.score,guest.score);assert.equal(r.hits,6);
  await exportRound('answer.wav');
  assert.deepEqual(data.subarray(0,307244),fs.readFileSync('answer.wav').subarray(0,307244));
  await key('ArrowDown');await key('Space');await wait(()=>ig.game instanceof StartScreen);
  assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);
  assert.deepEqual(errors,[]);console.log('PASS score round trip, same PCM, malformed rejected, untouched guest storage',r);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
