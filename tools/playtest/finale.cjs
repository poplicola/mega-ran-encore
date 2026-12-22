const test=require('./finale-title.cjs'),{capture,save}=require('./record.cjs'),fs=require('node:fs');
const mode=process.argv[2]||'stageFull';
const auto=mode.includes('auto'),idle=mode.includes('idle'),loose=mode.includes('loose'),record=mode.includes('clip'),stand=mode.includes('stand');
test(mode,async({p,tap,key,snap,status,when,campaign,assert})=>{
  await p.evaluate(()=>window.dispatchEvent(new Event('blur')));
  const frozen=await status();assert(frozen.paused);
  await p.waitForTimeout(170);assert.equal((await status()).beat,frozen.beat);await campaign();
  await snap('paused');
  if(record)await capture(p);
  await key('Escape');
  await p.evaluate(()=>{
    const frame=()=>{
      const g=ig.game;
      window.framesUnderTest.push([performance.now(),+g.beat.toFixed(3),Math.round(g.player.pos.x),Math.round(g.player.pos.y),g.player.health,g.score,g.perfect,g.parries,g.samples.join('-')]);
      if(!g.finished)requestAnimationFrame(frame)
    };
    window.framesUnderTest=[];frame();
  })
  const before=performance.now(),songTime=await p.evaluate(()=>ig.music.currentTrack.currentTime);
  const epoch=(before+performance.now())*.5-songTime*1000+20;
  const plan=[];
  const press=(beat,k,d)=>{plan.push([beat,'down',k]);plan.push([beat+d,'up',k])};
  const walk=(at,duration,d)=>press(at,d>0?'ArrowRight':'ArrowLeft',duration);
  const jump=(n,d=.67)=>press(n,'Space',d);
  const dash=n=>press(n,'c',.16);
  if(!idle){
    if(auto)press(1.25,'Enter',142.45);
    else for(let n=1;n<144;n++){
      if(loose&&n%13===7)continue;
      const wiggle=loose?.245*Math.sin(n*3.69):.013*Math.sin(n*5.4);
      press(n+wiggle,'Enter',.13)
    }
  }
  if(!(idle||stand)){
    for(let bar=0;bar<144;bar+=8){
      const d=(bar/8)%2===0?-1:1;
      const lag=loose?.11*Math.cos(2.2*bar):0;
      walk(bar+.3+lag,1.12,d);
      jump(bar+.5+lag);jump(bar+1.29+lag,.52);
      walk(bar+2.25+lag,1.15,-d);
      dash(bar+2.62+lag);
      walk(bar+4.1+lag,1.18,-d);
      jump(bar+4.24+lag);
      walk(bar+6.2+lag,1.29,d);
      dash(bar+6.46+lag);
    }
    for(const n of [11.2,19.83,35.33,43.61,51.5,67.5,87.33,98.44,102.32,110.28,115.44,122.51,134.38,142.3])jump(n,.24);
  }
  const snaps=[1,5,10.5,14,17,21,25,28,33.5,35.5,37.4,42,49.5,53.25,56.3,68,76,82.1,85.1,92.3,97.5,98.1,102.04,106.12,112,115,119,122,127,128.75,132,134,137,140,141.1,143.5,144.3,146,148.7,149.6,150.98];
  for(const at of snaps)plan.push([at,'snap']);
  plan.sort((a,b)=>a[0]-b[0]);
  const held=new Set();
  const delay=t=>new Promise(r=>setTimeout(r,Math.max(0,t)));
  for(const [beat,kind,k] of plan){
    await delay(epoch+beat*600-performance.now());
    if(await p.evaluate(()=>ig.game.finished))break;
    if(kind==='snap'){
      const s=await status();
      console.log(JSON.stringify(s));await campaign();
      if(!record||[1,17,35.5,53.25,82.1,98.1,127,149.6].includes(beat))await snap(beat);
      if(s.paused)break;
    }else{
      if(kind==='down'){if(!held.has(k))await p.keyboard.down(k);held.add(k)}
      else {await p.keyboard.up(k);held.delete(k)}
    }
  }
  for(const k of held)await p.keyboard.up(k);
  await when(151);
  const s=await status();
  console.log('RESULT',JSON.stringify(s));
  fs.writeFileSync(mode+'-trace.json',await p.evaluate(()=>JSON.stringify(window.framesUnderTest)));
  await p.waitForTimeout(980);await snap('result');
  if(record)await save(p,mode);
  assert(s.paused);if(!idle&&!loose)assert(s.won);assert.equal(s.score,s.best);assert.equal(s.clear,s.won);await campaign();
  if(s.won){
    await key('Enter');await p.waitForFunction(()=>ig.game instanceof Credits);
    await key('Escape');await p.waitForFunction(()=>ig.game instanceof StartScreen);
  }else{
    await key('Enter');await p.waitForFunction(()=>ig.game.finale&&!ig.game.paused);
    await key('p');await key('ArrowUp');await key('Enter');await p.waitForFunction(()=>ig.game instanceof StartScreen);
  }
  await p.reload();await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
  await campaign();assert.equal(await p.evaluate(()=>Finale.best()),s.score);
  assert.equal(await p.evaluate(()=>Finale.cleared()),s.won);assert(await p.evaluate(()=>ig.game.concert));
  if(s.won){for(let i=0;i<3;i++)await key('ArrowDown');await snap('star')}
}).catch(e=>{console.error(e);process.exitCode=1})
