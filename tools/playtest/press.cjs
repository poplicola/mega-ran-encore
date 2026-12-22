const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('node:assert/strict');
const {capture,save}=require('./record.cjs');
(async()=>{
 const touch=!!process.env.TOUCH;
 const b=touch?await webkit.launch():await chromium.launch({channel:'chrome'});
 const name=process.argv[2]||'run';
 try{
 const p=await b.newPage({viewport:touch?{width:390,height:840}:{width:1100,height:820},hasTouch:touch,reducedMotion:touch?'reduce':'no-preference'});
 const errors=[];
 p.on('pageerror',e=>{console.log(e.stack);errors.push(e.message)});
 const key=async k=>{await p.keyboard.press(k,{delay:65});await p.waitForTimeout(120)};
 const title=()=>p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 if(process.env.PACK)await p.context().setOffline(true);
 await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:'http://127.0.0.1:'+(process.env.PORT||8173)+'/');
 await title();
 const tap=async(x,y)=>{
  const r=await p.locator('#canvas').boundingBox();await p.touchscreen.tap(r.x+x*r.width/640,r.y+y*r.height/480);await p.waitForTimeout(175);
 };
 for(const k of ['ArrowUp','ArrowUp','Space'])await key(k);
 const hit=async(x,y,k)=>{if(touch){await tap(x,y);await p.waitForTimeout(158)}else await key(k)};
 await hit(400,458,'c');await p.waitForFunction(()=>ig.game.desk?.node);
 const pattern=()=>p.evaluate(()=>ig.game.desk.grid);
 const before=await pattern();
 await hit(88,366,'Enter');
 assert.notEqual(await pattern(),before);
 await hit(271,409,'u');assert.equal(await pattern(),before);
 await hit(162,412,'c');await hit(374,410,'Delete');
 await hit(88,366,'Enter');
 const grid=await pattern();assert.notEqual(grid,before);
 await hit(52,415,'Space');assert(await p.evaluate(()=>!ig.game.desk.node));
 await hit(52,415,'Space');assert(await p.evaluate(()=>!!ig.game.desk.node));
 await p.locator('#mute').click();await p.waitForTimeout(120);
 assert.equal(await p.evaluate(()=>ig.game.desk.out.gain.value),0);await p.locator('#mute').click();
 await p.screenshot({path:name+'-desk.png'});
 const dl=p.waitForEvent('download',{timeout:4500});
 await hit(462,409,'e');
 await (await dl).saveAs(name+'.wav');
 const data=fs.readFileSync(name+'.wav');
 assert.equal(data.toString('ascii',0,4),'RIFF');assert.equal(data.length,307244);
 await hit(555,412,'r');
 await p.waitForFunction(()=>ig.game.rhyme&&ig.music.currentTrack?.currentTime>.15,null,{timeout:4900});
 assert.deepEqual(await p.evaluate(()=>[ig.music.currentTrack===ig.music.namedTracks.firstPress,ig.game.pattern,ig.music.currentTrack.paused]),[true,grid,false]);
 await p.waitForFunction(()=>ig.game.rhyme,null,{timeout:3000});
 const snap=async tag=>fs.writeFileSync(name+tag+'.png',Buffer.from(await p.evaluate(()=>ig.system.canvas.toDataURL().split(',')[1]),'base64'));
 if(!touch)await capture(p);
 for(let i=0;i<12;i++){
  await p.waitForFunction(i=>ig.game.round===i,i,{timeout:5900});
  const q=await p.evaluate(()=>ig.game.q);
  if(i===0){
   await snap('-cover');
   await key('Escape');await snap('-pause');await key('p');
  }
  if(i===2)await snap('-card');
  if(touch)await tap(q.which?522:110,260);
  else{
   const dir=q.which?'ArrowRight':'ArrowLeft';
   await p.keyboard.down(dir);await p.waitForTimeout(45);
   const button=i%2===0?'c':'Enter';
   await p.keyboard.down(button);await p.waitForTimeout(53);
   await p.keyboard.up(button);await p.keyboard.up(dir);
  }
  await p.waitForTimeout(802);
  const [score,good,choice]=await p.evaluate(()=>[ig.game.score,ig.game.right,ig.game.q.chosen]);
  console.log(i,q.word,q.yes,q.which,choice,score,good);
  assert.equal(good,i+1);
 }
 await p.waitForFunction(()=>ig.game.finished,null,{timeout:6400});
 await snap('-score');
 const end=await p.evaluate(()=>[ig.game.score,RhymeLab.best(),localStorage.getItem('gameState.state')]);
 assert.equal(end[0],end[1]);assert.equal(end[2],null);
 if(!touch)await save(p,name);
 await key('Escape');await title();
 await p.reload();await title();
 assert.equal(await p.evaluate(()=>RhymeLab.best()),end[0]);
 for(const k of ['ArrowUp','ArrowUp','Space','c'])await key(k);
 assert.equal(await pattern(),grid);
 await key('Escape');assert(await p.evaluate(()=>ig.game.room&&!ig.game.desk));
 assert.deepEqual(errors,[]);console.log('PASS',end);
 }finally{await b.close()}
})();
