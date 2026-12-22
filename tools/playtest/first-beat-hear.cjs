const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
(async()=>{for(const touch of [false,true]){
const b=await(touch?webkit:chromium).launch();try{
 const p=await b.newPage({viewport:touch?{width:390,height:844}:{width:1200,height:880},hasTouch:touch,isMobile:touch});
 await p.goto((process.argv[2]||'http://127.0.0.1:8173/')+'#beats');await p.waitForFunction(()=>window.ig?.game?.desk?.awaitPlay,null,{timeout:14000});
 const hit=async(x,y)=>{let r=await p.locator('#canvas').boundingBox();await (touch?p.touchscreen.tap(r.x+x*r.width/640,r.y+y*r.height/480):p.mouse.click(r.x+x*r.width/640,r.y+y*r.height/480))};
 const volume=()=>p.evaluate(()=>{const a=window.analyzer,d=new Float32Array(a.fftSize);a.getFloatTimeDomainData(d);return Math.max(...d.map(Math.abs))});
 await hit(58,414);
 await p.waitForFunction(()=>ig.game.desk.node?.context.state==='running');
 await p.evaluate(()=>{const o=ig.game.desk.out;window.analyzer=o.context.createAnalyser();o.connect(analyzer);analyzer.fftSize=8192});
 await p.waitForTimeout(320);const playing=await volume();assert(playing>.002);
 await p.screenshot({path:(process.argv[3]||'audio')+'jump'+Number(touch)+'.jpg'});
 await hit(58,414);await p.waitForTimeout(360);let silent=await volume();assert.equal(silent,0);
 const before=await p.evaluate(()=>ig.game.desk.grid);
 await hit(39,187);await p.waitForTimeout(115);let sample=await volume();assert(sample>.002);
 assert.equal(before,await p.evaluate(()=>ig.game.desk.grid));
 await p.waitForTimeout(460);await hit(224,187);await p.waitForTimeout(125);const note=await volume();assert(note>.002);assert.equal(await p.evaluate(()=>ig.game.desk.grid[68]),'1');
 await p.locator('#mute').click();await p.waitForTimeout(460);await hit(39,187);await p.waitForTimeout(115);assert.equal(await volume(),0);
 console.log(touch?'Touch':'Desktop',{playing,silent,sample,note,muted:0});
}finally{await b.close()}}})().catch(e=>{console.log(e);process.exit(1)})
