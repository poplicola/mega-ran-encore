// Isolate the existing campaign gates. Use the same controls and boss
// drivers as clear.cjs. A separate pass checks the actual playing song.
const fs=require('node:fs'),path=require('node:path'),url=require('node:url');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const gates={
  SmokeMan:[650,1794,1680],MirrorMan:[3024,898,784],
  LaserMan:[5092,1346,1216],ShadowArena:[874,1670,1652]
};
const base=process.argv[2]?url.pathToFileURL(path.resolve(process.argv[2])).href:
  'http://127.0.0.1:'+(process.env.PORT||8173)+'/';
const out=fs.mkdtempSync(path.join(process.env.OUT||process.cwd(),'cadence-'));
const stages=process.env.STAGES?.split(',')||Object.keys(gates);
const run=process.env.CHECKS?.split(',')||['routes','score','modes','parry','death','live'];
const report={routes:{},score:{},modes:{},live:{},errors:[]};
console.log(out);
(async()=>{
  const browser=process.env.ENGINE==='webkit'?await webkit.launch():
    await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
  try{
    const page=await browser.newPage({viewport:{width:960,height:790},offline:base.startsWith('file:')});
    page.on('pageerror',e=>{report.errors.push(e.stack||e.message);console.error(e)});
    await page.goto(base);
    await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
    await page.keyboard.press('Space',{delay:85});
    await page.waitForFunction(()=>ig.game.done_loading);
    await page.evaluate(gates=>{
      ig.system.stopRunLoop();
      const g=ig.game;
      const start=JSON.stringify(g.gameState);
      let frames;
      window.observe=()=>{
        const p=g.player,b=g.boss,s=g.cadence;
        return {stage:g.track[0],frame:frames,x:p?.pos.x,y:p?.pos.y,s:p?.standing,h:p?.health,
          cd:p?.dashCooldown,flip:p?.flip,hit:p?.hurtTime,air:p?.airDashUsed,
          boss:b&&[b.name,b.pos.x,b.pos.y,b.health,b.actionState,b.stateTime,b.hidden],
          paused:g.paused,win:g.win,clear:g.gameState.clears?.[g.track[0]],
          doors:g.getEntitiesByType(EntityBossDoor).map(x=>x.active),
          projectiles:b?g.entities.filter(x=>x.column||x instanceof EntityMissile||
            x instanceof EntityLasermanbossshot||x instanceof EntitySmokemanbosscog)
            .map(x=>[x.name,x.pos.x,x.pos.y,x.age]):[],
          phase:s?.phase,move:s?.move,bar:s?.bar,t:s?.t,answers:s?.answers,
          time:ig.music.currentTrack?.currentTime,beat:s?.beat};
      };
      window.tick=(n,until)=>{
        const test=until&&new Function('g','return ('+until+')');
        for(let i=0;i<n;i++){
          ig.Timer.time+=ig.Timer.timeScale/60;ig.system.tick=ig.Timer.timeScale/60;
          g.update();frames++;
          if(!g.fader?.isFinished||i===n-1||g.paused||g.clearAt)g.draw();
          else g.introTime-=ig.system.tick;
          ig.input.clearPressed();
          if(test&&test(g)){g.draw();break}
          if(g.paused||g.player?._killed)break;
        }
        return observe();
      };
      window.prep=(stage,mode)=>{
        if(Campaign.classic!==(mode==='classic'))Campaign.flip();
        const [x,y,cy]=gates[stage];
        g.gameState=JSON.parse(start);
        g.paused=false;g.win=false;g.clearAt=0;g.allowInput=true;
        g.rush=mode==='rush'?Array(Object.keys(gates).indexOf(stage)).fill(0):null;
        ig.Timer.timeScale=1;frames=0;
        g.loadLevel(g.levels[stage]);tick(90);
        if(!g.rush){
          const p=g.player;
          p.pos={x,y};p.last={x,y};p.vel={x:0,y:0};g.screen.y=cy;
        }
        return observe();
      };
    },gates);
    let held=new Set(),state;
    const map={r:'ArrowRight',l:'ArrowLeft',f:'Enter',j:'Space',d:'c'};
    const step=async (keys,ticks,until)=>{
      const next=new Set([...keys].map(k=>map[k]));
      for(const k of held)if(!next.has(k))await page.keyboard.up(k);
      for(const k of next)if(!held.has(k))await page.keyboard.down(k);
      held=next;
      state=await page.evaluate(([n,u])=>tick(n,u),[ticks,until]);
      return state;
    };
    const pic=async label=>{
      const png=await page.evaluate(()=>ig.system.canvas.toDataURL('image/png').split(',')[1]);
      fs.writeFileSync(path.join(out,label+'.png'),Buffer.from(png,'base64'));
    };
    const prep=async (stage,mode='encore')=>{
      await step('',1);
      await page.evaluate(([s,m])=>prep(s,m),[stage,mode]);
      if(mode!=='rush')await step('r',15);
      await step('',mode==='rush'?8:55);
      assert.equal(state.stage,stage);
      assert(state.boss,'Gate missing at '+stage);
      if(mode==='encore')assert.equal(state.phase,1);
      return state;
    };
    if(run.includes('death'))for(const stage of stages){
      await prep(stage);
      await step('',400,'g.cadence?.t>3.5');
      const respawn=await page.evaluate(()=>{
        const g=ig.game,prev=g.gameState.deaths,player=g.player;
        if(g.cadence.t<3.5)throw Error('Missing final beat');
        player.kill();
        for(let j=0;j<95;j++)tick(1);
        return [g.gameState.deaths-prev,!!g.player,g.player!==player,!!g.boss,!!g.cadence];
      });
      assert.deepEqual(respawn,[1,true,true,false,false]);
      console.log('Respawn after late hit',stage);
    }
    if(run.includes('routes'))for(const stage of stages){
      await prep(stage);
      let moves=[],answers=0,minHP=state.h;
      await require(stage==='ShadowArena'?'./ShadowArena.cjs':'./fight.cjs')({
        step:async (keys,n)=>{
          const result=await step(keys,n);
          if(result.move&&result.move!==moves.at(-1))moves.push(result.move);
          minHP=Math.min(minHP,result.h||0);answers=Math.max(answers,result.answers||0);
          return result;
        },get:()=>state,run:async()=>{},pic:async()=>{}
      });
      assert(state.win&&state.clear&&state.doors.every(Boolean));
      report.routes[stage]={minHP,answers,moves,clear:state.clear.count,seconds:state.clear.best};
      console.log('Route',stage,report.routes[stage]);
      await pic(stage+'-clear');
    }
    if(run.includes('score'))for(const stage of stages){
      await prep(stage);
      await page.evaluate(()=>ig.game.player.makeInvincible(100));
      await pic(stage+'-intro');
      const results=[];
      for(let bar=0;bar<6;bar++){
        if(bar===3)await page.evaluate(()=>{ig.game.boss.health=ig.game.boss.maxHealth/2});
        for(const [label,t] of [['tell',.71],['strike',1.11],['fill',1.76],['hit',2.1],['answer',2.82]]){
          await step('',230,'g.cadence?.bar==='+bar+'&&g.cadence.t>='+t);
          assert.equal(state.bar,bar);
          assert.equal(state.phase,bar<3?1:2);
          await pic([stage,bar,state.move,label].join('-'));
        }
        results.push({bar,phase:state.phase,move:state.move,action:state.boss[4]});
        if(bar===0||bar===3){
          await step('',30,'g.cadence.t>=2.97');
          const before=state.boss[3],answers=state.answers;
          await step('f',1);
          assert.equal(state.answers,answers+1);
          assert(state.boss[3]<before);
          await step('',4);
          await pic(stage+'-'+bar+'-reply');
        }
      }
      report.score[stage]=results;
      console.log('Bars',stage,results.map(r=>r.move));
    }
    if(run.includes('modes'))for(const stage of stages){
      for(const mode of ['classic','rush']){
        await prep(stage,mode);
        await step('',110);
        const check=await page.evaluate(()=>{
          const g=ig.game,b=g.boss;
          return {encoreZone:g.encoreZone,native:b.attack===Object.getPrototypeOf(b).attack&&
            b.setNextAction===Object.getPrototypeOf(b).setNextAction,action:b.actionState};
        });
        assert(check.native&&!check.encoreZone);
        report.modes[stage+'-'+mode]=check;
      }
      console.log('Original attacks preserved',stage);
    }
    if(run.includes('parry')){
      await prep('SmokeMan');
      await step('',250,'g.cadence.t>=2.88');
      const setup=await page.evaluate(()=>{
        const g=ig.game,cog=g.entities.find(e=>e instanceof EntitySmokemanbosscog&&!e._killed);
        if(!cog)return;
        // Place the hero in parry range of the real first cog, and send
        // both buttons on the same frame as the mint reply.
        g.player.pos.x=cog.pos.x-25;
        g.player.last.x=g.player.pos.x;
        return {x:cog.pos.x,health:g.boss.health};
      });
      assert(setup);
      await step('rdf',1);
      const check=await page.evaluate(()=>{
        const g=ig.game;
        return {answers:g.cadence.answers,reflected:g.entities.filter(e=>e instanceof EntityProjectile&&e.reflected&&!e._killed).length,
          guard:g.player.parryGuard,health:g.boss.health,damage:g.gameState.weaponPower};
      });
      assert(check.guard>=.30);
      assert.equal(check.answers,1);
      assert.equal(check.reflected,1);
      assert.equal(check.health,setup.health-check.damage);
      await step('',4);
      await step('f',1);
      assert.equal(state.answers,1,'Second tap in one window');
      report.parry=check;
      console.log('Dash and answer',check);
      await pic('parry-answer');
    }
    if(run.includes('live'))for(const stage of stages){
      await prep(stage);
      await page.evaluate(()=>{
        const g=ig.game,ctx=ig.soundManager.audioContext;
        g.player.makeInvincible(100);
        const notes=[],attacks=[];
        const create=ctx.createBufferSource.bind(ctx),before=g.update;
        // Observe the live Web Audio graph, without replacing the track,
        // returning synthetic media time, or manually stepping the game.
        ctx.createBufferSource=function(){
          const src=create(),start=src.start.bind(src);
          src.start=function(...args){
            if(src.buffer?.sampleRate===24000&&src.buffer?.length===7440){
              const s=g.cadence;
              const p=Encore.pulse(g);
              const delta=args[0]-ctx.currentTime;
              notes.push({seconds:p.time,lead:delta,ms:Math.round(1000*(p.delta+delta)),
                bar:s.bar,t:s.t,peak:Math.max(...src.buffer.getChannelData(0))});
            }
            return start(...args);
          };
          return src;
        };
        g.update=function(){
          const shots=this.boss.shots,trace=this.boss.tracing;
          before.call(this);
          const b=this.boss,s=this.cadence;
          if(s?.bar===0&&(b.shots>shots&&b.shots<=s.hits.length||s.zone==='MirrorMan'&&!trace&&b.tracing)){
            const p=Encore.pulse(g);
            attacks.push({seconds:p.time,ms:Math.round(1000*p.delta),action:b.actionState,t:s.t});
          }
        };
        window.endLive=()=>{
          ig.system.stopRunLoop();
          ctx.createBufferSource=create;g.update=before;
          return {name:g.track[1],same:ig.music.currentTrack===ig.music.namedTracks[g.track[1]],
            notes,attacks,bpm:Encore.pulse(g).bpm,state:observe()};
        };
        ig.system.clock.reset();ig.system.clock.tick();ig.Timer._last=Date.now();
        ig.system.startRunLoop();
      });
      const until=async t=>page.waitForFunction(t=>ig.game.cadence?.t>=t,t,{timeout:6000});
      await until(.24);
      await page.keyboard.press('p',{delay:45});
      await page.waitForFunction(()=>ig.game.paused&&ig.music.currentTrack.paused);
      const a=await page.evaluate(()=>observe());
      await page.waitForTimeout(215);
      const b=await page.evaluate(()=>observe());
      assert.equal(a.beat,b.beat);
      assert(Math.abs(a.time-b.time)<.01);
      await page.keyboard.press('p',{delay:45});
      await page.waitForFunction(()=>!ig.game.paused&&!ig.music.currentTrack.paused);
      await until(2.42);
      await page.keyboard.press('Enter',{delay:40});
      assert.equal(await page.evaluate(()=>ig.game.cadence.answers),0,'Offbeat input accepted');
      await until(2.91);
      await page.keyboard.press('Enter',{delay:50});
      await page.waitForFunction(()=>ig.game.cadence.answers===1,null,{timeout:500});
      await pic(stage+'-live-answer');
      const record=await page.evaluate(()=>endLive());
      report.live[stage]=record;
      console.log('Media',stage,record.name,'attacks',record.attacks.map(e=>e.ms),
        'notes',record.notes.map(e=>e.ms));
      assert(record.same&&record.state.time>a.time+.7);
      assert(record.notes.length>=3&&record.notes[0].peak>.1);
      assert(Math.abs(record.notes[0].ms)<=45,'First scored sound out of time');
      assert(record.attacks.length>=1);
      assert(record.attacks.every(e=>Math.abs(e.ms)<70),'First bar attack out of time');
    }
    assert.deepEqual(report.errors,[]);
  }finally{
    fs.writeFileSync(path.join(out,'results.json'),JSON.stringify(report,null,2));
    await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
