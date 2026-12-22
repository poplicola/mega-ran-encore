// Exercise movement on wall time, independent of the music. Set TOUCH=1 or QUIET=1 for the alternate runs.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const mobile=!!process.env.TOUCH;
 const p=await b.newPage({viewport:mobile?{width:430,height:850}:{width:1024,height:795},hasTouch:mobile}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 await p.goto(process.env.URL||'http://127.0.0.1:8173/');await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 for(const k of ['m','f','ArrowDown','ArrowDown','Enter']){await p.keyboard.press(k,{delay:65});await p.waitForTimeout(160)}
 await p.waitForFunction(()=>ig.game.practice?.beat&&ig.game.cadence?.bar===0,null,{timeout:13000});
 await p.evaluate(()=>{let g=window.first=ig.game,f=g.spawnEntity;window.stats={shots:0,moving:0,jumping:0,dash:0};
 g.spawnEntity=function(t,...a){if(t===EntityProjectile){stats.shots++;if(this.player.vel.x)stats.moving++;if(!this.player.standing)stats.jumping++}return f.call(this,t,...a)};
 const loop=()=>{if(g.player.dashTime>0)stats.dash++;if(!g.win)requestAnimationFrame(loop);else window.done=true};loop()});
 const client=await p.context().newCDPSession(p),points={};
 async function press(key,down){
 if(!mobile)return p.keyboard[down?'down':'up'](key);
 const name=({Enter:13,Space:32,c:67,ArrowRight:39,ArrowLeft:37})[key];
 const released=points[key];if(down){const a=await p.locator('[data-key="'+name+'"]').first().boundingBox(); points[key]={x:a.x+a.width/2,y:a.y+a.height/2,id:[13,32,67,39,37].indexOf(name)}}else delete points[key];
 await client.send('Input.dispatchTouchEvent',{type:down?'touchStart':'touchEnd',touchPoints:down?Object.values(points):[released]});
 }
 if(!process.env.QUIET)await press('Enter',true);
 for(let i=0;i<12&&!await p.evaluate(()=>window.done);i++){
 let dir=i%2?'ArrowLeft':'ArrowRight';await press(dir,true);await p.waitForTimeout(226);await press('Space',true);await p.waitForTimeout(192);await press('c',true);await p.waitForTimeout(119);await press('c',false);await press('Space',false);await p.waitForTimeout(344);await press(dir,false);
 if(i===2)await p.screenshot({path:(process.env.OUT||'fight')+'.jpg'});
 }
 await p.waitForFunction(()=>window.done);
 const r=await p.evaluate(()=>({...stats,total:first.practice.total,clean:6-first.practice.touched.filter(Boolean).length}));console.log(r,errors);assert.deepEqual(errors,[]);assert.equal(r.total,process.env.QUIET?0:6);if(!process.env.QUIET)assert(r.moving&&r.jumping&&r.dash);
}finally{await b.close()}})().catch(e=>{console.error(e);process.exit(1)})
