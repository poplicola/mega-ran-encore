const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
let b=await chromium.launch({channel:'chrome'});
try{
let p=await b.newPage();await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');await p.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);await p.keyboard.press('Space',{delay:70});await p.waitForFunction(()=>ig.game.done_loading);
let result=await p.evaluate(()=>{
let g=ig.game;ig.system.stopRunLoop();g.loadLevel(g.levels.LaserMan);
const blocks=g.getEntitiesByType(EntityLaserFadeBlock);
const failures=blocks.filter(b=>b.state===0?b.currentAnim!==b.anims.out||b.collides!==0:b.collides!==ig.Entity.COLLIDES.FIXED);
const checked=blocks.length;
g.loadLevel(g.levels.MirrorMan);const bridges=g.getEntitiesByType(EntityGlassBridge);
let cells=0,wrong=0;
for(const bridge of bridges){
 const old=bridge.displaySheet.drawTile;
 for(let i=0;i<bridge.numBlocks;i++){
   const xs=[];bridge.displaySheet.drawTile=(x,y,t)=>xs.push(x);
   bridge.health[i]=0;g.player.pos.x=bridge.blockStart+16*i+8-g.player.size.x/2;g.player.pos.y=bridge.pos.y-g.player.size.y;
   bridge.update();bridge.draw();
   if(bridge.collides!==0||xs.includes(bridge.blockStart+16*i-g._rscreen.x)||xs.length!==bridge.numBlocks+1)wrong++;
   bridge.health[i]=3;bridge.update();if(bridge.collides!==ig.Entity.COLLIDES.FIXED)wrong++;cells++;
 }
 bridge.displaySheet.drawTile=old;
}
return {checked,failed:failures.length,cells,wrong};
});
console.log(result);assert(result.checked>0&&result.cells>0&&result.failed===0&&result.wrong===0);
}finally{await b.close()}
})()
