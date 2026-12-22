// Six real-time phrases per selected boss. Fire once on each fourth beat.
// Campaign state, including a pre-existing checkpoint, must be byte identical.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const engine=process.env.ENGINE==='webkit'?webkit:chromium;
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
  const p=await b.newPage({viewport:{width:960,height:780},hasTouch:engine===webkit}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.log('ERROR',e.message)});
  const tap=async k=>{await p.keyboard.press(k,{delay:70});await p.waitForTimeout(105)};
  const wait=(fn,timeout=4500)=>p.waitForFunction(fn,null,{timeout});
  const pic=name=>p.locator('#canvas').screenshot({path:name+'.png'});
  if(process.env.PACK)await p.context().setOffline(true);
  await p.goto(process.env.PACK?require('node:url').pathToFileURL(process.env.PACK).href:process.env.URL||'http://127.0.0.1:8173/');
  await wait(()=>window.StartScreen&&ig.game instanceof StartScreen,8000);
  await tap('Space');await wait(()=>ig.game.done_loading&&ig.game.allowInput);
  const before=await p.evaluate(()=>{ig.game.store.save(ig.game.gameState);return localStorage.getItem('gameState.state')});
  await p.reload();await wait(()=>window.StartScreen&&ig.game instanceof StartScreen,8000);
  await tap('ArrowDown');await tap('Space');await pic('select');
  for(let zone=1;zone<=4;zone++){
    if(zone>1)await tap('ArrowDown');
    if(engine===webkit){
      const a=await p.locator('#canvas').boundingBox();
      await p.touchscreen.tap(a.x+120*a.width/640,a.y+410*a.height/480);
    }else await tap('c');
    await wait(()=>ig.game.practice&&ig.game.done_loading);
    await pic('intro'+zone);
    await wait(()=>ig.game.cadence?.bar===0,6500);
    await pic('first'+zone);
    if(zone===1){
      await tap('p');assert(await p.evaluate(()=>ig.game.paused));await tap('p');
    }
    const phases=[],moves=[];
    for(let i=0;i<6;i++){
      await p.waitForFunction(i=>{const s=ig.game.cadence;return s?.bar===i&&s.t>2.94||ig.game.paused},i,{timeout:5700});
      await p.keyboard.press('Enter',{delay:55});
      const a=await p.evaluate(()=>{const s=ig.game.cadence;return [s.phase,s.move,s.t,s.replied,ig.game.practice.total]});
      phases.push(a[0]);moves.push(a[1]);console.log(zone,i,...a);
      if(i===1||i===4)await pic('answer'+zone+'-'+i);
    }
    await wait(()=>ig.game.win);
    await pic('result'+zone);
    const r=await p.evaluate(()=>[ig.game.practice.total,ig.game.gameState.deaths,ig.game.gameState.lives,ig.game.practice.hits,localStorage.getItem('gameState.state')]);
    assert.equal(r[4],before);assert.deepEqual(r.slice(0,3),[6,0,0]);assert.deepEqual(phases,[1,1,1,2,2,2]);assert(new Set(moves).size>=3);
    await tap('ArrowDown');await tap('Space');await wait(()=>ig.game.selecting);assert.equal(await p.evaluate(()=>ig.game.choice),zone);
    console.log('PASS',zone,'6 counters, 2 phases, save unchanged');
  }
  await tap('v');await tap('c');assert(await p.evaluate(()=>ig.game.selecting&&Campaign.classic));
  assert.deepEqual(errors,[]);
 }finally{await b.close()}
})()
