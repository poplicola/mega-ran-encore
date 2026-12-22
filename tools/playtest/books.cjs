const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 for(const engine of [chromium,webkit]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{
 const p=await b.newPage({viewport:{width:980,height:720}});
 const errors=[];
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});
 const key=async k=>{await p.keyboard.press(k,{delay:58});await p.waitForTimeout(100)};
 const tap=async k=>{await p.keyboard.down(k);await p.waitForTimeout(75);await p.keyboard.up(k)};
 const load=async level=>{
   await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
   await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
   for(const k of ['ArrowDown','Space',...Array(level-1).fill('ArrowDown'),'Space'])await key(k);
   await p.waitForFunction(()=>ig.game.done_loading&&ig.game.allowInput&&ig.game.player?.standing&&!ig.game.player.warping);
   await p.waitForTimeout(400);
 };
 const shot=t=>p.screenshot({path:engine.name()+'-'+t+'.png'});
 await load(2);
 await p.keyboard.down('ArrowLeft');await p.waitForTimeout(780);await p.keyboard.up('ArrowLeft');
 assert.equal(await p.evaluate(()=>ig.game.gameState.books.length),1);
 await key('b');await key('Enter');await key('Escape');
 assert(await p.evaluate(()=>ig.game.gameState.has_double_jump));
 await load(4);
 await tap('Space');await p.waitForTimeout(206);await p.keyboard.down('Space');await p.waitForTimeout(52);
 console.log('DOUBLE',await p.evaluate(()=>[ig.game.player.jumpCount,ig.game.player.vel.y]));
 assert(await p.evaluate(()=>ig.game.player.jumpCount===2&&ig.game.player.vel.y<0));await p.keyboard.up('Space');
 await p.waitForTimeout(700);
 await p.keyboard.down('ArrowRight');
 await p.waitForFunction(()=>ig.game.player.pos.x>=94);
 await p.keyboard.down('Space');await p.waitForTimeout(391);await tap('c');
 await p.waitForTimeout(210);await p.keyboard.up('ArrowRight');await p.keyboard.up('Space');
 await shot('sky');
 const list=await p.evaluate(()=>ig.game.gameState.books.map(b=>b.name));
 console.log(list);assert.equal(list.length,2);
 await key('b');await key('Enter');await shot('shelf');await key('Escape');
 assert(await p.evaluate(()=>ig.game.gameState.has_wall_buster));
 await load(2);await p.keyboard.down('ArrowLeft');await p.waitForTimeout(800);
 assert(await p.evaluate(()=>ig.game.gameState.books.length===2&&ig.game.getEntitiesByType(EntityPickupBook).length===0));
 await p.keyboard.up('ArrowLeft');await load(1);await p.keyboard.down('ArrowLeft');await p.waitForTimeout(650);
 await p.keyboard.down('Space');await p.waitForTimeout(150);await p.keyboard.up('Space');await p.waitForTimeout(56);
 await p.keyboard.down('Space');await p.waitForTimeout(70);
 console.log('WALL',await p.evaluate(()=>[ig.game.player.wallSpent,ig.game.player.vel.x,ig.game.player.vel.y]));
 assert(await p.evaluate(()=>ig.game.player.wallSpent&&ig.game.player.vel.x>0&&ig.game.player.vel.y<0));
 await shot('kick');assert.deepEqual(errors,[]);console.log(engine.name(),'PASS');
 }finally{await b.close()}
 }
})()
