// Run from a fresh output directory with the source served on PORT 8173.
// node north.cjs [SmokeMan|MirrorMan] [gold|low|side|retry|resume]
// URL selects a packed build. Options include ENGINE=webkit, FULL=1 to
// render every tick, REDUCE=1 for reduced motion and TRACE=1 for portal shots.
// Only the clock is controlled. All moves, menus and exits use key events.
'use strict';
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),plans=require('./gold.plan.json');
const keys={r:'ArrowRight',l:'ArrowLeft',u:'ArrowUp',j:'Space',d:'c',f:'Enter',v:'v'};
const modes=['gold','low','side','retry','resume'];
const zones=process.argv[2]?[process.argv[2]]:['SmokeMan','MirrorMan'];
const cases=process.argv[3]?[process.argv[3]]:modes;
const url=process.env.URL||'http://127.0.0.1:'+(process.env.PORT||8173)+'/';

async function play(browser,zone,mode){
  assert(modes.includes(mode) && ['SmokeMan','MirrorMan'].includes(zone));
  const smoke=zone==='SmokeMan',top=smoke?1984:1664;
  const prefix=zone+'-'+mode;
  const page=await browser.newPage({viewport:{width:900,height:700},
    reducedMotion:process.env.REDUCE?'reduce':'no-preference'});
  const errors=[],report=[];
  let held=[],last;
  page.on('pageerror',e=>{errors.push(e.stack);console.warn(e)});
  const shot=async label=>{
    const data=await page.evaluate(()=>ig.system.canvas.toDataURL().split(',')[1]);
    fs.writeFileSync(prefix+'-'+label+'.png',Buffer.from(data,'base64'));
  };
  async function start(resume=false){
    for(const k of held)await page.keyboard.up(k);
    held=[];
    if(resume)await page.reload();else await page.goto(url);
    await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
    assert(await page.evaluate(()=>!!window.CutsNorth&&!Campaign.classic),'Encore routes unavailable');
    if(resume){
      assert(await page.evaluate(()=>ig.game.resume&&ig.game.bookmark?.zone), 'No saved run');
    }else{
      for(const key of ['ArrowDown','Space',...(smoke?[]:['ArrowDown'])]){
        await page.keyboard.press(key,{delay:70});await page.waitForTimeout(75);
      }
      await page.waitForFunction(()=>ig.game.selecting);
    }
    await page.evaluate(smoke=>{
      ig.system.stopRunLoop();
      window.original=JSON.stringify(smoke?LevelSmoke_level2:LevelMirrorMan);
    },smoke);
    await page.keyboard.down('Enter');
    await page.evaluate(()=>{ig.system.run();ig.system.stopRunLoop()});
    await page.keyboard.up('Enter');
    await page.waitForFunction(()=>ig.game.done_loading);
    await page.evaluate(trace=>{
      window.frame=0;
      window.pans={};window.traces={};
      window.advance=(count,target,land,full)=>{
        const g=ig.game;
        for(let i=0;i<count;i++){
          ig.system.tick=1/60;ig.Timer.time+=ig.system.tick;
          g.update();frame++;
          if(full)g.draw();
          else{if(!g.fader?.isFinished)g.fader?.draw();g.introTime-=1/60}
          ig.input.clearPressed();
          const p=g.player;
          const echo=g.namedEntities.northSet?.echo;
          if(echo&&ig.Timer.time-echo.at<.25) {
            const gate=echo.pair[0],pan=pans[gate]||=[];
            pan.push([frame,Math.round(g.screen.x),Math.round(p.pos.x)]);
            if(trace && (gate===955||gate===1934) && pan.length%2===1) {
              if(!full)g.draw();
              traces[gate+'-'+pan.length]=ig.system.canvas.toDataURL().split(',')[1];
            }
          }
          if(!p||p._killed||g.win||g.paused||g.clearAt)break;
          if(target!==null&&(target>0?p.pos.x>=target:p.pos.x<=-target))break;
          if(land&&p.standing&&p.dashTime<=0&&p.hurtTime<=0)break;
        }
        if(!full)g.draw();
        const p=g.player,set=g.namedEntities.northSet;
        return {zone:g.encoreZone,frame,x:Math.round(p?.pos.x),feet:Math.round(p?.pos.y+30),
          camera:g.screen.y,standing:p?.standing,health:p?.health,xp:g.gameState.experience,
          gate:g.gameState.bookmark?.gate,deaths:g.gameState.deaths,notes:set?.notes?.size,
          gold:Campaign.hasGold(g),stat:g.gameState.statPoints,miss:set?.miss,
          echo:set?.echo?.pair?.[0],bridges:set?.spans?.map(s=>s.tiles),bonus:set?.record,
          original:g.originalArt};
      };
    },!!process.env.TRACE);
  }
  // @ targets an X coordinate, ? waits for landing. A plain number is frames.
  async function run(input){
    for(const command of input.split(/\s+/)){
      const [,buttons,goal,num]=command.match(/^([rlujdfv-]*)([@?:]?)(\d*)$/);
      const next=Array.from(buttons,k=>keys[k]).filter(Boolean);
      for(const k of held)if(!next.includes(k))await page.keyboard.up(k);
      for(const k of next)if(!held.includes(k))await page.keyboard.down(k);
      held=next;
      const target=goal==='@'?Number(num)*(buttons.includes('l')?-1:1):null;
      last=await page.evaluate(args=>advance(...args),[target!==null?330:Number(num)||120,target,goal==='?',!!process.env.FULL]);
      report.push({command,...last});
      if(process.env.VERBOSE)console.log(prefix,command,last.frame,last.x,last.feet,last.health);
      assert.equal(last.zone,zone);
      assert(last.health>0 && last.deaths===0,'Died at '+command);
      if(target!==null)assert(target<0?last.x<=-target:last.x>=target,'Missed '+command);
      if(goal==='?')assert(last.standing,'Still airborne');
    }
  }
  try{
    await start();
    const sequence=plans[zone].split(' ');
    // Enter early on the retry run. At this height the visible sprite
    // overlaps the bottom of the ring but the old centre test missed it.
    const early=smoke&&mode==='retry';
    if(early)sequence.splice(1,2,'rf:90','rfj:9');
    let index=0;
    async function through(stop){
      await run(sequence.slice(index,stop+1).join(' '));index=stop+1;
    }
    await through(1);
    if(mode==='gold')await shot('gate');
    if(early){
      await through(2);
      assert.equal(last.feet,131);
      await shot('early');
    }
    await through(4);
    assert.equal(last.camera,top,'Missed the entrance');
    if(mode==='retry'){
      await run('v2 -26');assert(last.original);await shot('archive');
      await run('v2 -26');assert(!last.original);
      await run(smoke?'r@190 -33':'r@253 -33');
      assert(last.miss&&last.standing&&last.feet===top+192,'Missed recovery');
      await shot('recovered');
      await run('l@40 -5 u3 -28');
      assert.equal(last.camera,smoke?0:544,'Back door failed');
      assert.equal(last.gate,smoke?'274,146':'486,706');
      await start(true);await run('-100');
      assert(last.standing&&last.camera===(smoke?0:544),'Back door resume failed');
      await shot('returned');
    }else{
      if(mode==='gold')await shot('entry');
      await through(14);
      if(mode==='low'||mode==='side'){
        if(smoke)await run('rfj31 rf?');
        assert.equal(last.feet,top+176,'Missed the lower landing');
        if(mode==='side'){
          await run('rf@844 f10 u3 -30');
          assert.equal(last.camera,smoke?480:64,'Midpoint exit failed');
          assert.equal(last.gate,smoke?'48,496':'888,112');
        }else{
          await run(smoke?'rf@920 rfj20 rf? rf@1072 rfj28 rf?':'rf@895 rfd10 rf?');
          await shot('lower');
          await run(smoke?'rf@1250 rfj40 rf? rf@1552 rfj30 rf? rf@1715 rf22 f16':
            'rf@1180 rfj29 rf? rf@1301 rfj23 rfd10 rf? rf@1534 rfj25 rfd10 rf? rf@1726 rf25 f16');
          assert.equal(last.camera,smoke?960:784,'Missed the low route exit');
        }
        assert(!last.gold,'Collected gold from the lower arm');
      }else{
        await through(smoke?18:15);
        if(mode==='gold')await shot('fork');
        await through(smoke?22:19);
        assert(last.gold&&last.bonus&&last.stat===1&&last.notes>=5,'Gold reward missing');
        assert(await page.evaluate(z=>{
          const save=JSON.parse(localStorage.getItem('gameState.state'));
          return save?.goldRecords?.[z]===true && save.statPoints===1 && !!Bookmark.find(save);
        },zone),'Reward or midpoint was not saved');
        if(mode==='resume'){
          const gate=last.gate;
          await start(true);await run('-100');
          assert.equal(last.gate,gate);assert.equal(last.camera,top);assert(last.standing);
          await shot('continued');
          await run(smoke?'rf@897 rfj23 rfd10 rf? rf@1116':'rf@873 rfj23 rfd10 rf? rf@1156');
          assert(last.gold&&!last.bonus&&last.stat===1,'Replayed the permanent reward');
        }else{
          await shot('record');
          await through(sequence.length-1);
          assert.equal(last.camera,smoke?960:784,'Missed the high route exit');
          assert.equal(last.gate,smoke?'16,976':'1808,800');
          await shot('rejoin');
          if(smoke){
            await run('rf@61 rfj23 rfd10 rf? rf@326 rfj22 rfd10 rf? rf@556 rf@752');
            assert.deepEqual(last.bridges,[10,18]);
            assert(last.standing&&last.feet===1056,'Failed to cross the deployed bridge');
          }else{
            await run('rf@1868 rfd10 rf?');
            assert(last.echo===1934&&last.standing&&last.x>2176,'Missed the last prism');
            const {pans,traces}=await page.evaluate(()=>({pans,traces}));
            for(const [id,data] of Object.entries(traces))
              fs.writeFileSync(prefix+'-pan-'+id+'.png',Buffer.from(data,'base64'));
            fs.writeFileSync(prefix+'-pans.json',JSON.stringify(pans,null,2));
            for(const gate of [207,642,955,1380,1934]) {
              const pan=pans[gate];
              assert(pan?.length>=8,'Missed prism '+gate);
              const distance=pan[7][1]-pan[0][1];
              assert(process.env.REDUCE?distance<=40:distance>65,'Bad pan at '+gate);
            }
          }
          await shot('shortcut');
        }
      }
      assert(!last.miss,'Unexpected recovery during '+mode);
    }
    assert(await page.evaluate(z=>original===JSON.stringify(ig.game.levels[z]),zone),'Modified the original level');
    assert.deepEqual(errors,[]);
    console.log('PASS',prefix,JSON.stringify(last));
  }catch(e){
    console.error('FAIL',prefix,last,e);
    await shot('fail').catch(()=>{});
    process.exitCode=1;
  }finally{
    fs.writeFileSync(prefix+'.json',JSON.stringify({errors,report},null,2));
    await page.close();
  }
}
(async()=>{
  const browser=process.env.ENGINE==='webkit'?await webkit.launch():await chromium.launch({channel:'chrome'});
  try {for(const zone of zones)for(const mode of cases)await play(browser,zone,mode)}
  finally {await browser.close()}
})();
