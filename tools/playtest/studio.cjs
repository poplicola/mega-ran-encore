const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
   const touch=engine===webkit,p=await b.newPage({hasTouch:touch,viewport:touch?{width:393,height:830}:{width:970,height:790}});
   const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
   await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
   const title=()=>p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
   await title();
   const open=async()=>{if(touch)await p.tap('#studioButton');else await p.keyboard.press(',');await p.waitForSelector('#studio[open]')};
   await open();
   await p.locator('#music').focus();await p.keyboard.press('Home');
   await p.locator('#effects').focus();await p.keyboard.press('End');
   await p.selectOption('#motion','on');
   await p.screenshot({path:engine.name()+'-panel.png'});
   const check=()=>p.evaluate(()=>[ig.music.volume,ig.soundManager.volume,EncoreFeel.reduced(),Studio.open]);
   console.log(await check());assert.deepEqual(await check(),[0,1,true,true]);
   await p.keyboard.press('Escape');await p.waitForTimeout(250);assert.deepEqual(await check(),[0,1,true,false]);
   await p.reload();await title();assert.deepEqual(await check(),[0,1,true,false]);
   await p.keyboard.press('Space',{delay:80});await p.waitForFunction(()=>ig.game.done_loading&&ig.game.allowInput);
   await open();assert(await p.evaluate(()=>ig.game.paused));
   await p.selectOption('#motion','off');await p.click('#studio button[value=close]');
   await p.waitForTimeout(200);assert.deepEqual(await check(),[0,1,false,false]);
   await p.keyboard.press('Escape',{delay:70});await p.waitForTimeout(400);
   assert(await p.evaluate(()=>!ig.game.paused));
   await p.screenshot({path:engine.name()+'-play.png'});
   assert.deepEqual(errors,[]);console.log(engine.name(),'PASS');
  }finally{await b.close()}
 }
})()
