const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
for(let engine of [chromium,webkit]){
let b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
try{let p=await b.newPage();p.on('pageerror',e=>console.log('error',e.message));await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');await p.waitForFunction(()=>window.StartScreen && ig.game instanceof StartScreen,{},{timeout:4500});await p.keyboard.press('Space',{delay:90});await p.waitForTimeout(1100);
let result=await p.evaluate(()=>['death','enemyHitA','enemyHitB','enemyHitC'].map(f=>ig.soundManager.clips['media/audio/'+f+'.*'].buffer.duration));console.log(engine.name(),result);assert(result[0]>1.9&&result.slice(1).every(t=>t>.73))
}finally{await b.close()}
}
})();
