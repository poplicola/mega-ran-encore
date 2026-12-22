// Execute five drills using the same keys a player uses. WebKit also
// exercises the touch title and music pads. Leave the campaign alone.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
for(const mode of ['keys','mixed']){
 const mobile=mode==='mixed',b=mobile?await webkit.launch():await chromium.launch({channel:'chrome'});
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1012,height:758},hasTouch:mobile,reducedMotion:mobile?'reduce':'no-preference'});
 let errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 const key=k=>p.keyboard.press(k,{delay:55}),down=k=>p.keyboard.down(k),up=k=>p.keyboard.up(k);
 const wait=n=>p.waitForTimeout(n),snap=n=>p.screenshot({path:'bell-'+mode+'-'+n+'.png'});
 const until=(fn,x)=>p.waitForFunction(fn,x,{timeout:5100});
 const drill=n=>until(n=>ig.game.bell?.drill===n,n);
 const save=()=>p.evaluate(()=>localStorage.getItem('gameState.state'));
 try{
  if(process.env.PACK)await p.context().setOffline(true);
  await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:'http://127.0.0.1:'+(process.env.PORT||8173)+'/');
  await until(()=>window.StartScreen&&ig.game instanceof StartScreen);
  const before=await save();
  if(mobile){const q=await p.locator('#canvas').boundingBox();await p.touchscreen.tap(q.x+q.width*.7,q.y+q.height*.96)}
  else await key('t');
  await drill(0);await wait(750);await snap(0);
  await down('ArrowRight');await until(()=>ig.game.player.pos.x>105);
  await down('Space');await until(()=>ig.game.player.pos.x>150);await up('ArrowRight');await up('Space');
  await drill(1);await snap(1);
  await down('Space');await wait(160);await key('c');await up('Space');
  await drill(2);await snap(2);
  await down('Space');await wait(190);await down('ArrowDown');await key('c');await up('ArrowDown');await up('Space');
  await drill(3);await wait(920);await snap(3);
  const side=await p.evaluate(()=>ig.game.bell.from?'ArrowRight':'ArrowLeft');
  await until(()=>{const s=ig.game.bell;return s.ball&&!s.ball._killed&&Math.abs(s.ball.pos.x+2-ig.game.player.pos.x-11)<47});
  await down(side);await key('c');await up(side);await snap('return');
  await drill(4);await snap(4);
  for(let i=0;i<7;i++){
    await until(()=>{const g=ig.game,b=Encore.pulse(g);return g.bell.beats>=4||Math.abs(b.delta+.028)<.019});
    if(await p.evaluate(()=>ig.game.bell.beats>=4))break;
    if(mobile)await p.locator('[data-key="13"]').tap();else await key('Enter');
    await wait(230);
  }
  await until(()=>ig.game.win);await wait(110);await snap(5);
  let score=await p.evaluate(()=>[ig.game.bell.passed,ig.game.bell.beats,ig.game.bell.streak]);
  console.log(mode,score);assert.equal(score[0],5);assert.equal(score[1],4);
  await key('Space');await until(()=>ig.game instanceof StartScreen&&ig.game.selecting);
  assert.equal(await save(),before);assert.deepEqual(errors,[]);
 }catch(e){await snap('fail');console.log(await p.evaluate(()=>[ig.game.bell?.drill,ig.game.player?.pos,ig.game.bell?.beats,ig.game.paused]));throw e}
 finally{await b.close()}
}
console.log('PASS first bell');
})();
