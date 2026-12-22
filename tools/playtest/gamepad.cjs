// Exercise the browser Gamepad boundary. No keyboard events or direct game commands.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome'});
 try{
 const p=await b.newPage({viewport:{width:1120,height:840}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 await p.addInitScript(()=>{
   window.pads=[0,1].map(index=>({connected:true,index,id:'Test '+index,mapping:'standard',axes:[0,0],buttons:Array.from({length:17},()=>({value:0,pressed:false}))}));
   Object.defineProperty(navigator,'getGamepads',{value:()=>pads});
 });
 const read=f=>p.evaluate(f),wait=f=>p.waitForFunction(f,null,{timeout:8500}),rest=n=>p.waitForTimeout(n);
 const start=async()=>{
   await p.goto(process.env.URL||'http://127.0.0.1:18771/');
   await wait(()=>window.StartScreen&&ig.game instanceof StartScreen);
 };
 const set=(ids,index=1)=>p.evaluate(([ids,index])=>pads[index].buttons.forEach((v,i)=>v.pressed=ids.includes(i)),[ids,index]);
 async function tap(n,index=1){await set([n],index);await rest(110);await set([],index);await rest(105)}
 const shot=name=>p.screenshot({path:name+'.jpg'});
 await start();
 await tap(9);assert(await read(()=>Studio.open));await tap(14);assert.equal(await read(()=>document.getElementById('music').value),'60');
 await tap(13);await tap(15);assert.equal(await read(()=>document.getElementById('effects').value),'73');
 await shot('studio');await tap(1);assert(!await read(()=>Studio.open));await shot('title');
 console.log('Studio OK',await read(()=>[ig.music.currentTrack?.paused,ig.soundManager.audioContext?.state]));
 await read(()=>pads[1].axes[1]=.7);await wait(()=>ig.game.choice===1);await read(()=>pads[1].axes[1]=.4);await rest(110);await read(()=>pads[1].axes[1]=.55);await rest(110);assert.equal(await read(()=>ig.game.choice),1);await read(()=>pads[1].axes[1]=0);await rest(100);
 await tap(0);await wait(()=>ig.game.selecting);await tap(0);await wait(()=>ig.game.track?.[0]==='SmokeMan'&&ig.game.allowInput&&!ig.game.player.warping);
 await rest(450);const x=await read(()=>ig.game.player.pos.x);
 await set([15,7,0]);await rest(230);
 const run=await read(()=>[ig.game.player.pos.x,!ig.game.player.standing,ig.game.player.fireCount]);console.log('Run, jump, RT fire',x,run);assert(run[0]>x&&run[1]&&run[2]>0);
 await set([15,5]);await wait(()=>ig.game.player.dashTime>0);await set([]);await rest(180);await shot('campaign');
 await tap(6);await wait(()=>ig.game.displayLibrary);await tap(1);await tap(3);await wait(()=>ig.game.levelup.displayed);await tap(1);
 await tap(9);await wait(()=>ig.game.paused);await tap(0);await wait(()=>!ig.game.paused);
 await set([15,2]);await rest(100);await read(()=>pads[1].connected=false);await wait(()=>ig.game.paused&&!ig.input.state('fire')&&!ig.input.state('right'));
 await set([]);await read(()=>pads[1].connected=true);await tap(9);await wait(()=>!ig.game.paused);
 console.log('Books, upgrades, pause, disconnect + reconnect OK');
 await start();await tap(3);await wait(()=>ig.game.school);console.log('First Bell OK');
 await start();await tap(5);await wait(()=>ig.game.desk?.grid);const before=await read(()=>ig.game.desk.grid);
 await tap(2);assert.notEqual(await read(()=>ig.game.desk.grid),before);await tap(3);assert.equal(await read(()=>ig.game.desk.grid),before);
 await tap(5);assert.equal(await read(()=>ig.game.desk.bar),1);await tap(8);await tap(2);await tap(10);await shot('desk');
 const wav=p.waitForEvent('download',{timeout:5000});await tap(11);assert.match((await wav).suggestedFilename(),/First Press.*wav$/);
 await tap(4);await wait(()=>ig.game.desk.battle);await tap(13);await tap(0);await wait(()=>ig.game.practice?.beat&&ig.game.cadence?.bar===0);
 for(let i=0;i<13&&!await read(()=>ig.game.win);i++){
   const dir=i%2?14:15;
   await set([2,dir,0]);await rest(240);await set([2,dir,5]);await rest(180);await set([2,dir]);await rest(430);
 }
 await set([2]);await p.waitForFunction(()=>ig.game.win,null,{timeout:16000});await set([]);assert.equal(await read(()=>ig.game.practice.total),6);
 await shot('result');console.log('Beat editor, WAV, 6/6 counters OK');
 await start();for(const n of [13,0,12,12,15,0])await tap(n);
 await wait(()=>ig.game.dj?.pad&&ig.game.boss);await rest(600);await set([0],0);await wait(()=>ig.game.dj.flashes[0]>0);await set([],0);await tap(1,0);assert(await read(()=>ig.game.dj.flashes[1]>0&&!ig.game.paused));
 await read(()=>pads[1].connected=false);await wait(()=>ig.game.paused);await tap(0,0);assert(await read(()=>ig.game.paused));console.log('Duet OK');assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
