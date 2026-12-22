const {chromium}=require('playwright'), assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1000,height:780}});let errors=[];
p.on('pageerror',e=>errors.push(e.message));
await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
await p.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
for(let k of ['ArrowDown','Space','Space']){await p.keyboard.press(k,{delay:70});await p.waitForTimeout(90)}
await p.waitForFunction(()=>ig.game.track?.[0]==='SmokeMan',{},{timeout:3000});
await p.waitForTimeout(950);
await p.screenshot({path:'beat-test.png'});
await p.evaluate(()=>ig.game.player.health=70);
for(let i=0;i<4;i++){
 await p.waitForFunction(()=>{let b=Encore.pulse(ig.game);return b.delta>=-.042 && b.delta<=.012 && b.index!==ig.game.lastBeat},{},{timeout:1800});
 await p.keyboard.press('Enter',{delay:48});
 console.log(await p.evaluate(()=>[ig.game.rhythm,ig.game.player.health,ig.game.getEntitiesByType(EntityProjectile).map(s=>s.damage)]));
 await p.waitForTimeout(175);
}
await p.screenshot({path:'rhythm.png'});
assert.equal(await p.evaluate(()=>ig.game.bestChain),4);
assert.equal(await p.evaluate(()=>ig.game.player.health),75);
assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
