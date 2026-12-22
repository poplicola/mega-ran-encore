const {chromium}=require('playwright'),assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
const p=await b.newPage({viewport:{width:1100,height:840}});let errors=[];
p.on('pageerror',e=>{errors.push(e.message);console.log(e.message.slice(0,200))});
p.on('requestfailed',r=>errors.push('failed '+r.url().slice(0,90)));
p.on('request',r=>{if(/^http/.test(r.url()))errors.push(r.url())});
await p.context().setOffline(true);
await p.goto(pathToFileURL(process.argv[2]).href);
await p.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen,{},{timeout:4100});
const key=async k=>{await p.keyboard.press(k,{delay:80});await p.waitForTimeout(100)};
await p.waitForTimeout(360);await p.screenshot({path:'offline-menu.png'});
for(const k of ['ArrowDown','Space','Space'])await key(k);
await p.waitForFunction(()=>ig.game.track?.[0]==='SmokeMan',{},{timeout:2700});
await p.keyboard.down('ArrowRight');await p.keyboard.down('Enter');await p.waitForTimeout(1400);await key('Space');await key('c');await p.keyboard.up('ArrowRight');await p.keyboard.up('Enter');
await p.screenshot({path:'offline-play.png'});
let state=await p.evaluate(()=>[document.characterSet,ig.game.track[0],ig.game.player.pos.x,ig.music.currentTrack.currentTime,ig.soundManager.audioContext?.state]);
console.log(state);assert(state[2]>80 && state[3]>.1);
await key('p');await key('ArrowUp');await key('Space');
await p.waitForFunction(()=>ig.game instanceof StartScreen,{},{timeout:2200});
for(const k of ['ArrowDown','ArrowDown','Space'])await key(k);
await p.waitForTimeout(1000);
assert(await p.evaluate(()=>ig.game.mixtape));console.log('Side B offline');assert.deepEqual(errors,[]);
}finally{await b.close()}
})();
