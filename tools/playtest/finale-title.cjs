const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
async function test(mode,callback,args={}){
 const engine=mode.includes('webkit')?webkit:chromium;
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 const touch=mode.includes('touch'),wide=mode.includes('wide'),err=[];
 try{
 const p=await browser.newPage({viewport:touch?(wide?{width:853,height:394}:{width:393,height:842}):{width:1000,height:810},hasTouch:touch,reducedMotion:mode.includes('reduce')?'reduce':'no-preference'});
 p.setDefaultTimeout(7500);
 p.on('pageerror',e=>{if(err.length<2)console.log(e.stack);err.push(e.message)});
 const profile=process.env.PROFILE?JSON.parse(fs.readFileSync(process.env.PROFILE,'utf8')).origins[0].localStorage.find(e=>e.name==='gameState.state').value:JSON.stringify({key:'state',lives:3,level:9,maxHealth:130,weaponPower:15,weaponRange:230,sample:'LaserMan',books:[{name:'test',read:0}],collectables:{},clears:{SmokeMan:{count:1,best:65},MirrorMan:{count:2,best:54},LaserMan:{count:1,best:72},ShadowArena:{count:4,best:52}}});
 await p.addInitScript(data=>{if(!localStorage.getItem('gameState.state'))localStorage.setItem('gameState.state',data)},profile);
 if(process.env.PACK)await p.context().setOffline(true);
 await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:'http://127.0.0.1:'+(process.env.PORT||8173)+'/');
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 const key=async k=>{await p.keyboard.press(k,{delay:42});await p.waitForTimeout(55)};
 const tap=async(x,y)=>{const b=await p.locator('canvas').boundingBox();const u=b.x+x*b.width/640,v=b.y+y*b.height/480;if(touch)await p.touchscreen.tap(u,v);else await p.mouse.click(u,v);await p.waitForTimeout(95)};
 const snap=async name=>{
   if(touch)return p.screenshot({path:mode+'-'+name+'.png'});
   let a=await p.evaluate(()=>ig.system.canvas.toDataURL('image/png').split(',')[1]);fs.writeFileSync(mode+'-'+name+'.png',Buffer.from(a,'base64'));
 };
 const status=async()=>p.evaluate(()=>{const g=ig.game;return {beat:+(g.beat||0).toFixed(2),time:+ig.music.currentTrack.currentTime.toFixed(2),s:g.section,cl:g.samples,me:g.player?.health,x:Math.round(g.player?.pos.x),y:Math.round(g.player?.pos.y),score:g.score,chain:g.chain,perfect:g.perfect,parries:g.parries,paused:g.paused,won:g.won,best:Finale.best(),clear:Finale.cleared()}});
 const when=async beat=>p.waitForFunction(u=>ig.game.finished||ig.game.beat>=u,beat,{timeout:16000});
 const campaign=async()=>assert.equal(await p.evaluate(()=>localStorage.getItem('gameState.state')),profile);
 assert(await p.evaluate(()=>ig.game.concert));
 if(!touch){for(let i=0;i<3;i++)await key('ArrowDown');await snap('title');await key('Space')}
 else await tap(117,379);
 await p.waitForFunction(()=>ig.game.finale);
 await callback({p,tap,key,snap,status,when,campaign,assert});
 await campaign();assert.deepEqual(err,[]);
 console.log('PASS',mode)
 }finally{await browser.close()}
}
module.exports=test
