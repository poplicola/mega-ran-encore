const {webkit,chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
const engine=process.argv[2]==='wk'?webkit:chromium;
const source=process.argv[3]||'8173', file=source==='file',touch=engine===webkit;
const b=await engine.launch(touch?{}:{channel:'chrome'}),tag=engine.name()+source;
try{
 const p=await b.newPage({viewport:touch?{width:844,height:390}:{width:1120,height:840},isMobile:touch,hasTouch:touch,offline:file});
 const errors=[];p.on('pageerror',e=>errors.push(e.message));
 await p.goto(file?require('node:url').pathToFileURL(process.env.PACK).href:'http://127.0.0.1:'+source+(['8173','8174'].includes(source)?'/':'/mega-ran/play/index.html'));
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen,undefined,{timeout:60000});
 async function tap(k){if(touch)await p.tap('[data-key="'+({ArrowDown:40,ArrowUp:38,Space:32}[k])+'"]');else await p.keyboard.press(k,{delay:55});await p.waitForTimeout(130)}
 for(const k of ['ArrowDown','Space','ArrowDown','ArrowDown','Space'])await tap(k);
 await p.waitForFunction(()=>ig.game.track?.[0]==='LaserMan'&&ig.game.player&&!ig.game.player.warping);
 await tap('ArrowUp');await p.waitForTimeout(1650);await tap('ArrowUp');await p.waitForTimeout(1850);
 assert.equal(await p.evaluate(()=>ig.game.track[0]),'LaserMan');
 await p.screenshot({path:tag+'-standing.png'});
 const button=p.locator('[data-key="38"]');
 if(touch){const pos=await button.boundingBox();await p.mouse.move(pos.x+15,pos.y+15);await p.mouse.down()}else await p.keyboard.down('ArrowUp');
 await p.waitForFunction(()=>ig.game.returnProgress>.28,undefined,{timeout:2500});await p.screenshot({path:tag+'-hold.png'});
 await p.waitForFunction(()=>ig.game.track[0]==='MegaBase',undefined,{timeout:4500});
 if(touch)await p.mouse.up();else await p.keyboard.up('ArrowUp');assert.deepEqual(errors,[]);console.log(tag,'PASS repeated taps stayed in Laser, hold returned to MegaBase')
}finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
