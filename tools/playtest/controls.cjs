const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const b=await chromium.launch({channel:'chrome'});
try{
for(const [width,height] of [[390,844],[844,390],[1280,800]]){
const touch=width!==1280;
const p=await b.newPage({viewport:{width,height},hasTouch:touch,isMobile:touch});
let errors=[];p.on('pageerror',e=>errors.push(e.message));
if(!touch)await p.addInitScript(()=>{window.buttons=Array.from({length:18},()=>({pressed:false}));navigator.getGamepads=()=>[{connected:true,buttons,axes:[0,0]}]});
await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
await p.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen);
const canvas=p.locator('canvas#canvas'),box=await canvas.boundingBox();
const point=async(x,y)=>p.touchscreen.tap(box.x+x/640*box.width,box.y+y/480*box.height);
const pause=ms=>p.waitForTimeout(ms);
async function pad(i,ms=90){await p.evaluate(i=>buttons[i].pressed=true,i);await pause(ms);await p.evaluate(i=>buttons[i].pressed=false,i);await pause(80)}
await pause(280);
await p.screenshot({path:'title'+width+'.png'});
if(touch){await point(110,350);await pause(190);await point(86,170)}
else {await pad(13);await pad(0);await pad(0)}
await p.waitForFunction(()=>ig.game.track?.[0]==='SmokeMan',{},{timeout:2200});
await pause(1100);
if(touch){await p.locator('[data-key="32"]').tap();await pause(130)}
else await pad(0,160);
console.log(width,await p.evaluate(()=>[ig.game.player.pos,ig.game.track[0],document.documentElement.scrollWidth,document.documentElement.scrollHeight,EncoreControls.pad]),errors);
await p.screenshot({path:'touch'+width+'.png'});
if(touch)await p.locator('[data-key="80"]').tap();else await pad(9);
await pause(110);assert.equal(await p.evaluate(()=>ig.game.paused),true);
if(touch)await point(200,255);else await pad(0);
await pause(100);assert.equal(await p.evaluate(()=>ig.game.paused),false);
await p.close();
}
}finally{await b.close()}
})();
