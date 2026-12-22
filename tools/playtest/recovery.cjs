// Real inputs in two tabs. Keep each run in a new context, away from personal saves.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const url='http://127.0.0.1:'+(process.env.PORT||8173)+'/';
const title=()=>window.StartScreen && ig.game instanceof StartScreen;
async function run(engine){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
  const c=await browser.newContext({hasTouch:true,isMobile:true,viewport:{width:390,height:844}});
  const errors=[];
  async function open(){
   const p=await c.newPage();
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(url);
   await p.waitForFunction(title);
   return p;
  }
  const a=await open();
  await a.keyboard.press('Space',{delay:110});
  await a.waitForFunction(()=>ig.game.done_loading);
  await a.keyboard.press('p',{delay:110});
  await a.waitForFunction(()=>ig.game.paused);
  const p=await open();
  const tap=async k=>{
   await p.locator(typeof k==='number'?'[data-key="'+k+'"]':k).tap();
   await p.waitForTimeout(160);
  };
  const point=async(x,y)=>{
   const r=await p.locator('canvas').boundingBox();
   await p.touchscreen.tap(r.x+r.width*x/640,r.y+r.height*y/480);
   await p.waitForTimeout(180);
  };
  const checkBook=async page=>assert.equal(await page.evaluate(()=>JSON.parse(localStorage.getItem('gameState.state')).has_double_jump),1);
  await tap(40);await point(245,463);await tap(40);await point(309,463);
  await p.waitForFunction(()=>ig.game.track?.[0]==='MirrorMan'&&ig.game.allowInput);
  await p.keyboard.down('ArrowLeft');
  await p.waitForFunction(()=>ig.game.gameState.books.length===1);
  await p.keyboard.up('ArrowLeft');
  await p.waitForTimeout(550);
  await tap(80);await point(250,85);await point(440,145);await tap(27);await tap(80);
  await checkBook(p);
  await point(200,345);await p.waitForFunction(title);
  await a.bringToFront();await a.reload();await a.waitForFunction(title);
  await checkBook(a);await a.close();
  await p.reload();await p.waitForFunction(title);await checkBook(p);
  console.log(engine.name(),'PASS both tabs retained the book and double jump');

  await point(100,337);await point(100,253);
  await p.waitForFunction(()=>ig.game.track?.[0]==='ShadowArena');
  await p.keyboard.down('ArrowRight');
  // Lantern Fall catches the player where the old route led into a pit.
  // Check the new landing, then isolate the Game Over menu by triggering
  // the same death routine the hazards use once per remaining life.
  await p.waitForFunction(()=>{
    const g=ig.game,v=g.player;
    return v&&v.pos.x>=585&&v.pos.y>455&&v.pos.y<515&&v.standing;
  },undefined,{timeout:12000});
  assert.equal(await p.evaluate(()=>ig.game.gameState.deaths),0);
  const lives=await p.evaluate(()=>ig.game.gameState.lives);
  for(let i=0;i<=lives;i++){
    await p.waitForFunction(()=>ig.game.over||ig.game.player&&!ig.game.player._killed&&!ig.game.player.warping&&ig.game.allowInput);
    if(await p.evaluate(()=>!!ig.game.over))break;
    await p.evaluate(()=>ig.game.player.kill());
    await p.waitForTimeout(1400);
  }
  await p.waitForFunction(()=>ig.game.over,undefined,{timeout:6000});
  await p.keyboard.up('ArrowRight');
  await tap('#studioButton');await tap('button[value="close"]');
  await point(199,257);
  await p.keyboard.down('ArrowRight');
  await p.waitForFunction(()=>!ig.game.over&&ig.game.player?.pos.x>120&&ig.Timer.timeScale===1,undefined,{timeout:4500});
  await p.keyboard.up('ArrowRight');
  assert.deepEqual(errors,[]);
  console.log(engine.name(),'PASS Game Over → Studio → Retry → moved');
 }finally{await browser.close()}
}
(async()=>{for(const engine of [chromium,webkit])await run(engine)})().catch(e=>{console.error(e);process.exitCode=1});
