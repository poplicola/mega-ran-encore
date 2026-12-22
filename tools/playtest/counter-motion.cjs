// Real movement and Fire inputs. Inject a contact separately to check scoring on shield entry.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{const b=await chromium.launch();try{
 const p=await b.newPage({viewport:{width:1120,height:840}}),errors=[];
 p.on('pageerror',e=>{errors.push(e.message);console.log(e.message)});
 await p.goto(process.env.URL||'http://127.0.0.1:8173/');await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 for(const k of ['m','f','ArrowDown','ArrowDown','Enter']){await p.keyboard.press(k,{delay:65});await p.waitForTimeout(160)}
 await p.waitForFunction(()=>ig.game.practice?.beat&&ig.game.cadence?.bar===0,null,{timeout:13000});
 await p.evaluate(()=>{
  window.shots=[];
  const old=Cadence.update;
  Cadence.update=function(g){
    const s=g.cadence,tap=ig.input.pressed('fire'),player=g.player;
    old(g);
    if(tap&&s){
      const away=player.flip===(player.pos.x<s.b.pos.x);
      window.shots.push({bar:s.bar,away,air:!player.standing,dash:player.dashTime>0,hit:s.replied,projectiles:g.entities.filter(e=>e instanceof EntityProjectile&&!e._killed).length,ms:Math.round(Cadence.errorSeconds(s)*1000)});
    }
  };
 });
 const until=(i,t)=>p.waitForFunction(([i,t])=>ig.game.cadence.bar===i&&ig.game.cadence.t>=t,[i,t],{timeout:6500});
 for(let i=0;i<6;i++){
  await until(i,2.25);
  const dir=await p.evaluate(i=>{
    const g=ig.game,x=g.player.pos.x;
    const left=i%2?x>g.screen.x+150:x<g.boss.pos.x;
    return left?'ArrowLeft':'ArrowRight';
  },i);
  await p.keyboard.down(dir);

  await until(i,2.58);
  if(i===0){
    const check=await p.evaluate(()=>{const g=ig.game,s=g.cadence,a=g.practice.touched[s.bar];g.player.practiceContact(g.boss);return [Cadence.protectedTurn(s),a===g.practice.touched[s.bar]]});
    assert.deepEqual(check,[true,true]);
  }
  if(i===1)await p.evaluate(()=>{const loop=()=>{const s=ig.game.cadence;if(s.t<2.87)requestAnimationFrame(loop);else window.ready=ig.system.canvas.toDataURL('image/jpeg',.95)};loop()});
  if(i%2){await until(i,2.7);await p.keyboard.down('Space')}
  await until(i,2.91);
  if(i%2)await p.keyboard.down('c');
  await p.keyboard.press('Enter',{delay:44});await p.keyboard.up(dir);
  if(i%2){await p.keyboard.up('c');await p.keyboard.up('Space')}
  if(i===1){await p.locator('#canvas').screenshot({path:'response.jpg'});require('fs').writeFileSync('locked.jpg',Buffer.from((await p.evaluate(()=>window.ready)).split(',')[1],'base64'))}
 }
 await p.waitForFunction(()=>ig.game.win);const results=await p.evaluate(()=>window.shots);
 console.log(JSON.stringify(results));assert.equal(results.length,6);assert(results.every(x=>x.hit));assert(results.some(x=>x.away));assert(results.some(x=>x.air));assert(results.some(x=>x.dash));assert.deepEqual(errors,[]);
}finally{await b.close()}})().catch(e=>{console.error(e.stack);process.exit(1)})
