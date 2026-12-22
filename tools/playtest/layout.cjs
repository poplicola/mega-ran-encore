// Isolated profiles. Simulate gold collection separately from the route playtests.
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
  const p=await b.newPage({viewport:{width:980,height:800}}),errors=[];
  p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
  const wait=fn=>p.waitForFunction(fn,null,{timeout:9000});
  const title=()=>wait(()=>window.StartScreen && ig.game instanceof StartScreen&&ig.system.delegate===ig.game);
  const key=async k=>{await p.keyboard.press(k,{delay:85});await p.waitForTimeout(80)};
  const active=()=>p.evaluate(()=>Campaign.name());
  const tap=async (x,y)=>{const a=await p.locator('#canvas').boundingBox();await p.mouse.click(a.x+a.width*x/640,a.y+a.height*y/480);await p.waitForTimeout(180)};
  const exportSlot=async label=>{
    await p.click('#studioButton');
    const [d]=await Promise.all([p.waitForEvent('download',{timeout:3500}),p.click('#exportSave')]);
    const o=JSON.parse(fs.readFileSync(await d.path(),'utf8'));
    assert.equal(o.layout,label);await p.click('#studio button[value=close]');return o;
  };
  await p.goto(process.env.URL||'http://127.0.0.1:8173/');await title();
  assert.equal(await active(),'ENCORE');
  await key('ArrowDown');await key('Space');await key('Space');await wait(()=>ig.game.done_loading&&ig.game.allowInput);
  assert.deepEqual(await p.evaluate(()=>{const g=ig.game;return [g.encoreZone,Campaign.gold(g),Campaign.gold(g),g.gameState.statPoints]}),['SmokeMan',true,false,1]);
  await p.reload();await title();const primary=await exportSlot('ENCORE');
  assert.equal(JSON.parse(primary.data['gameState.state']).goldRecords.SmokeMan,true);
  await tap(480,390);assert.equal(await active(),'CLASSIC');
  await key('ArrowDown');await key('Space');await key('Space');await wait(()=>ig.game.done_loading&&ig.game.allowInput);
  assert.deepEqual(await p.evaluate(()=>{const g=ig.game;g.store.save(g.gameState);return [g.track[0],g.encoreZone,Campaign.gold(g),g.gameState.statPoints,JSON.stringify(g.collisionMap.data)===JSON.stringify(g.levels.SmokeMan.layer.find(a=>a.name==='collision').data)]}),['SmokeMan',null,false,0,true]);
  await p.reload();await title();assert.equal(await active(),'CLASSIC');
  const classic=await exportSlot('CLASSIC');assert.equal(JSON.parse(classic.data['gameState.state']).goldRecords,undefined);
  await key('ArrowDown');await key('Space');await tap(410,24);assert.equal(await active(),'ENCORE');
  assert.equal(await p.evaluate(()=>Campaign.count(ig.game.profile)),1);
  await key('v');assert.equal(await active(),'CLASSIC');
  await key('v');assert.equal(await active(),'ENCORE');
  assert.deepEqual(errors,[]);console.log(engine.name(),'PASS: keyboard, pointer, reload, separate saves, gold once, classic geometry, export');
 }finally{await b.close()}
}
})()
