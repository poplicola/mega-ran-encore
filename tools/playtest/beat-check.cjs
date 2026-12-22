const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
   const touch=engine===webkit,p=await b.newPage({hasTouch:touch,viewport:touch?{width:393,height:810}:{width:1000,height:734}});
   const errors=[];p.on('pageerror',e=>{console.warn(e.message);errors.push(e.message)});
   await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
   const title=()=>p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
   await title();
   const tap=async k=>{await p.keyboard.press(k,{delay:65});await p.waitForTimeout(140)};
   await p.click('#studioButton');await p.click('#testBeat');
   const target=touch?-.12:.12;
   const next=()=>p.waitForFunction(t=>{const b=Encore.pulse(ig.game);
    if(b.index!==window.testBeatIndex&&Math.abs(b.delta-t)<.015){window.testBeatIndex=b.index;return true}},target,{timeout:1900});
   for(let i=1;i<=8;i++){await next();if(touch)await p.touchscreen.tap(...await p.locator('#tapBeat').evaluate(el=>{const r=el.getBoundingClientRect();return [r.x+18,r.y+18]}));else await p.keyboard.press('Space')}
   await p.screenshot({path:engine.name()+'-tapped.png'});
   const offset=await p.locator('#offset').inputValue();
   console.log(engine.name(),offset,await p.locator('#tapCount').textContent());
   assert(Math.abs(target*1000-offset)<50);
   await p.click('#applyTiming');await p.click('button[value="close"]');
   await p.reload();await title();assert.equal(await p.evaluate(()=>Soundcheck.shift),+offset/1000);
   for(const k of ['ArrowDown','Space','Space'])await tap(k);
   await p.waitForFunction(()=>ig.game.done_loading&&ig.game.allowInput&&ig.game.player&&!ig.game.player.warping);
   await p.evaluate(()=>ig.game.player.health=70);
   for(let i=0;i<4;i++){await next();await tap('Enter')}
   const result=await p.evaluate(()=>[ig.game.player.health,ig.game.bestChain]);
   console.log(result,errors);assert.deepEqual(result,[75,4]);assert.deepEqual(errors,[]);
  }finally{await b.close()}
 }
})();
