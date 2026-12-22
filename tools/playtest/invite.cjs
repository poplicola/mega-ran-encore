const {chromium,webkit}=require('playwright'),fs=require('fs'),assert=require('assert/strict');
(async()=>{
const wk=process.env.ENGINE==='webkit',b=wk?await webkit.launch():await chromium.launch({channel:'chrome'});
try{
 const code=fs.readFileSync(require('node:path').join(__dirname,'../records/2.wav')).subarray(-40).toString('hex'),url=(process.env.URL||'http://127.0.0.1:8173/')+'#beat-'+code;
 const p=await b.newPage({hasTouch:wk,viewport:wk?{width:390,height:800}:{width:1050,height:785}}),err=[];
 p.on('pageerror',e=>{console.log(e.message);err.push(e.message)});
 const wait=(f,t=8500)=>p.waitForFunction(f,null,{timeout:t}),key=async k=>{await p.keyboard.press(k,{delay:84});await p.waitForTimeout(142)};
 const pic=async n=>p.screenshot({path:n+'.png'});
 const touch=async(x,y)=>{let a=await p.locator('#canvas').boundingBox();await p.touchscreen.tap(a.x+x*a.width/640,a.y+y*a.height/480);await p.waitForTimeout(180)};
 if(wk)await p.addInitScript(()=>localStorage.setItem('megaRan.layout.v1','classic'));
 await p.goto(url);
 await wait(()=>window.StartScreen&&ig.game?.invite);await p.waitForTimeout(400);
 await pic('welcome');
 assert.equal(p.url(),url);console.log('invite',await p.evaluate(()=>[ig.game.invite.index,ig.game.invite.score,Campaign.name()]));
 const before=await p.evaluate(()=>JSON.stringify(localStorage));
 if(wk)await touch(200,435);else await key('Space');
 await wait(()=>ig.game.practice?.guest&&ig.game.cadence?.bar===0);await pic('arena');
 for(let i=0;i<6;i++){
   await p.waitForFunction(i=>ig.game.cadence?.bar===i&&ig.game.cadence.t>2.94,i,{timeout:5500});
   await key('Enter');
 }
 await wait(()=>ig.game.win);
 const score=await p.evaluate(()=>BeatMatch.mark(ig.game.practice));console.log('guest',score);assert.equal(score.hits,6);
 await pic('result');await p.click('#studioButton');await pic('studio');
 const result=await p.inputValue('#beatLink');assert(result.startsWith(url.slice(0,-80)));
 const hex=Buffer.from(result.slice(-80),'hex');assert.equal(hex[1],2);assert.equal(hex[2]+hex[3],score.score);assert.equal(hex[4],15);
 await key('Escape');await key('ArrowDown');await key('Enter');await wait(()=>ig.game instanceof StartScreen&&!ig.game.invite);
 assert.equal(await p.evaluate(()=>JSON.stringify(localStorage)),before);assert.deepEqual(err,[]);
 console.log('PASS link loaded, correct reply, no campaign changes');
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
