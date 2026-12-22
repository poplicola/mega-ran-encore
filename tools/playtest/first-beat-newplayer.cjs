const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const base=process.argv[2]||'http://127.0.0.1:8173/',prefix=process.argv[3]||'user';
for(const mobile of [false,true]){
 const b=await (mobile?webkit:chromium).launch();try{
 const p=await b.newPage({viewport:mobile?{width:390,height:844}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});const errors=[];p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)});p.on('response',r=>{if(r.status()>=400)errors.push(r.status()+r.url())});
 const pic=async n=>{await p.waitForTimeout(300);await p.screenshot({path:prefix+n+Number(mobile)+'.jpg'})}
 const tap=async(x,y)=>{let a=await p.locator('#canvas').boundingBox();await (mobile?p.touchscreen.tap(a.x+x*a.width/640,a.y+y*a.height/480):p.mouse.click(a.x+x*a.width/640,a.y+y*a.height/480));await p.waitForTimeout(230)};
 const key=async k=>{await p.keyboard.press(k,{delay:70});await p.waitForTimeout(170)};
 const grid=()=>p.evaluate(()=>ig.game.desk.grid);
 const wait=fn=>p.waitForFunction(fn,null,{timeout:12000});
 await p.goto(base);await wait(()=>window.StartScreen&&ig.game instanceof StartScreen);if(mobile)await tap(87,460);else await key('m');
 await wait(()=>ig.game.desk?.node?.context.state==='running');await pic('start');const before=await grid();
 await tap(360,368);const after=await grid();assert.equal(after[232],'1');assert.notEqual(after,before);
 await tap(279,413);assert.equal(await grid(),before);
 await tap(360,368);await tap(433,23);assert(await p.evaluate(()=>ig.game.desk.legacy));await pic('game');
 await tap(55,410);await tap(39,179);assert.equal(await grid(),after);await tap(489,455);assert.equal(await p.evaluate(()=>ig.game.desk.bar),1);
 await tap(349,414);await tap(270,413);assert.equal(await grid(),after);
 await tap(600,22);await wait(()=>ig.game instanceof StartScreen);
 await p.goto(base+'#beats');await p.reload();await wait(()=>window.ig?.game?.desk?.awaitPlay);assert.equal(await grid(),after);
 await tap(55,410);await wait(()=>ig.game.desk?.node?.context.state==='running');
 await tap(95,458);await wait(()=>ig.game.desk.battle);await pic('boss');await tap(252,237);await wait(()=>ig.game.practice?.beat);assert.equal(await p.evaluate(()=>ig.game.practice.beat),after+'X');await p.close();
 const t=await b.newPage({viewport:mobile?{width:844,height:390}:{width:1280,height:900},isMobile:mobile,hasTouch:mobile});
 t.on('pageerror',e=>errors.push(e.message));await t.goto(base+'#beats');await t.waitForFunction(()=>window.ig?.game?.desk?.legacy,null,{timeout:12000});await t.waitForTimeout(400);await t.screenshot({path:prefix+'link'+Number(mobile)+'.jpg'});assert.deepEqual(errors,[]);console.log('PASS',mobile?'touch':'desktop','starter, add, undo, kit, bar, clear, restore, reload, boss, fresh link')
 }finally{await b.close()}
}})().catch(e=>{console.log(e.stack);process.exit(1)})
