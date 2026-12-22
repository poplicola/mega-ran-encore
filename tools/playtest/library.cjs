// Run with node routes.cjs in an empty output folder. Isolated Chrome, real key events,
// fixed 60 Hz update steps. Only marked setups move the player or alter health.
const { chromium } = require('playwright'), fs=require('fs');
(async()=>{
  const browser=await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
  const page=await browser.newPage({viewport:{width:900,height:700}});
  const report=[];
  page.on('pageerror',e=>{report.push({error:e.stack});console.error(e.stack);process.exitCode=1});
  try{
    await page.goto(process.env.URL||'http://127.0.0.1:8173/');
    await page.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
    await page.keyboard.press('Space',{delay:75});
    await page.waitForFunction(()=>ig.game.done_loading);
    await page.evaluate(()=>{
      ig.system.stopRunLoop();
      window.advance=n=>{
        for(let i=0;i<n;i++){
          ig.system.tick=ig.Timer.timeScale/60;ig.Timer.time+=ig.system.tick;
          ig.game.update();
          if(i===n-1)ig.game.draw();
          else {if(!ig.game.fader?.isFinished)ig.game.fader?.draw();ig.game.introTime-=1/60;}
          ig.input.clearPressed();
        }
      }
      advance(140);
    });
    const ev=fn=>page.evaluate(fn);
    const tick=n=>page.evaluate(n=>advance(n),n);
    async function press(key,frames=2){
      const keys=key.split(' ');
      for(const k of keys)await page.keyboard.down(k);
      await tick(frames);
      for(const k of keys)await page.keyboard.up(k);
      await tick(2);
    }
    async function show(label,shot=false){
      const r=await ev(()=>{
        const g=ig.game,s=g.gameState,p=g.player,b=g.boss,c=g.getEntityByName('EP1TeleporterControl');
        return {stage:g.track[0],at:[p?.pos.x,p?.pos.y].map(Math.round),screen:[g.screen.x,g.screen.y].map(Math.round),health:p?.health,canMove:g.allowInput,boss:b&&[b.name,b.health],lives:s.lives,doors:g.getEntitiesByType(EntityBossDoor).map(d=>d.active),control:c&&[c.options.length,c.selectedItem,c.activated,g.getEntityByName('SmokeZoneTeleporter').active],action:g.actionText,win:g.win,clears:Object.keys(s.clears||{}),saved:Object.keys(JSON.parse(localStorage.getItem('gameState.state')||'{}').clears||{}),items:Object.keys(s.collectables),built:Object.keys(s.constructions),arena:g.getEntityByName('EP1BossDoor')?.active,bridge:g.getEntityByName('Puzzle1')?.active};
      });
      console.log(label,JSON.stringify(r));report.push({label,...r});
      if(shot)await page.screenshot({path:label+'.png'});
      return r;
    }
    const warp=(x,y,camera)=>page.evaluate(({x,y,camera})=>{
      const p=ig.game.player;
      p.pos={x,y};p.last={x,y};p.vel={x:0,y:0};if(camera!=null)ig.game.screen.y=camera;
    },{x,y,camera});
    const stage=async name=>{await page.evaluate(name=>ig.game.loadLevel(ig.game.levels[name]),name);await tick(160)};
    await show('start');
    await press('ArrowRight',320);await show('lift',true);

    await press('ArrowUp',3);
    await tick(35);await show('guide',true);
    await tick(50);await show('guide2',true);
    await press('ArrowLeft',333);await show('exit',true);
    await press('ArrowUp');await tick(20);await show('inside',true);
    if(!await ev(()=>ig.game.displayLibrary&&Shelf.missing(ig.game).length===6))throw Error("Missed library");
    await press("Enter");if(!await ev(()=>ig.game.gameState.findBook==="Through the Looking-Glass"&&!ig.game.displayLibrary))throw Error("Pin failed");
    await show("pinned",true);console.log("PASS book directions");
  } finally { await browser.close() }
})();
