// PORT=8173 node bookhunt.cjs [bookhunt.plan] [output-directory]
// ENGINE=webkit selects WebKit. Chrome is the default. QUICK=1 skips intermediate draws.
// The menu chooses each stage. Gameplay uses keyboard events and a 60 Hz clock.
// The script never assigns player coordinates, grants items or writes to storage.
'use strict';
const {chromium, webkit}=require('playwright');
const fs=require('node:fs'), path=require('node:path'), assert=require('node:assert/strict');
const route=process.argv[2]||path.join(__dirname,'bookhunt.plan');
const out=process.argv[3]||'bookhunt-'+Date.now();
const url=process.env.URL||'http://127.0.0.1:'+(process.env.PORT||8173)+'/';
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const stages=['MegaBase','SmokeMan','MirrorMan','LaserMan','ShadowArena'];
const keys={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',o:'ArrowDown',f:'Enter',j:'Space',d:'c',b:'b',e:'Escape'};
const titles=['Through the Looking-Glass','Journey to the West','The Grapes of Wrath',"Machinery's Handbook",'The Art of War','The Tree of Life'];

(async()=>{
  const commands=fs.readFileSync(route,'utf8').replace(/#.*/g,'').trim().split(/\s+/);
  fs.mkdirSync(out,{recursive:true});
  console.log('OUTPUT',out,engine.name(),url);
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  const page=await browser.newPage({viewport:{width:960,height:720}});
  const events=[],errors=[];
  let held=[],frame=0,state,stage,finished=false;
  page.on('pageerror',e=>{errors.push(String(e));console.error(e)});
  const picture=name=>{
    assert(/^[\w-]+$/.test(name));
    return page.screenshot({path:path.join(out,name+'.png')});
  };
  const write=(name,value)=>fs.writeFileSync(path.join(out,name+'.json'),JSON.stringify(value,null,2));
  async function hold(sequence){
    const next=[...sequence].filter(k=>k!=='-').map(k=>keys[k]);
    assert(next.every(Boolean),'Unknown key in '+sequence);
    for(const k of held)if(!next.includes(k))await page.keyboard.up(k);
    for(const k of next)if(!held.includes(k))await page.keyboard.down(k);
    held=next;
  }

  async function step(sequence,count,until=''){
    await hold(sequence);
    const result=await page.evaluate(({count,until,quick})=>{
      const game=ig.game;
      // Limit route predicates to position, grounding and hit recovery.
      const criteria=until?until.split('&&').map(term=>{
        if(term==='s')return p=>p.standing;
        if(term==='hit<=0')return p=>p.hurtTime<=0;
        const [,axis,op,n]=term.match(/^([xy])(<=|>=)(\d+)$/);
        return p=>op==='>='?p.pos[axis]>=+n:p.pos[axis]<=+n;
      }):[];
      let ok=!criteria.length,i=0,drawn=false;
      while(i<count){
        ig.system.tick=ig.Timer.timeScale/60;
        ig.Timer.time+=ig.system.tick;
        game.update(); i++;
        drawn=!quick||game.paused||game.displayLibrary||!game.fader?.isFinished||game.introTime>0;
        if(drawn)game.draw();
        ig.input.clearPressed();
        if(game.player?._killed||game.paused)break;
        if(criteria.length&&criteria.every(fn=>fn(game.player))){ok=true;break}
      }
      if(!drawn)game.draw();
      const p=game.player,s=game.gameState;
      return {i,ok,x:p?.pos.x,y:p?.pos.y,standing:p?.standing,hp:p?.health,wall:p?.wallSpent,
        dead:!p||!!p._killed||p.health<=0,stage:game.track[0],action:game.actionText,
        library:!!game.displayLibrary,selected:game.library.currentBook,
        books:s.books.map(b=>[b.name,b.read]),pin:s.findBook,deaths:s.deaths,
        camera:[game.screen.x,game.screen.y],checkpoint:[game.respawnPosition.x,game.respawnPosition.y]};
    },{count,until,quick:process.env.QUICK==='1'});
    frame+=result.i;state=result;
    events.push({frame,sequence,until,...state});
    if(process.env.VERBOSE)console.log(stage,frame,sequence,result.i,Math.round(state.x),Math.round(state.y),state.hp);
    assert(!state.dead,stage+' died at frame '+frame);
    assert.equal(state.stage,stage);
    assert(state.ok,stage+' missed '+until+' at frame '+frame);
  }
  async function tap(k){await step(k,2);await step('-',2)}
  async function select(n){
    await hold('-');frame=0;stage=stages[n];
    await page.goto(url);
    await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
    const press=async key=>{await page.keyboard.press(key,{delay:60});await page.waitForTimeout(80)};
    await press('ArrowDown');await press('Space');
    await page.waitForFunction(()=>ig.game.selecting);
    for(let i=1;i<n;i++)await press('ArrowDown');
    // The regular menu loop consumes Enter. Stop before the browser can schedule
    // a variable number of gameplay frames between the menu and the first input.
    await page.evaluate(()=>ig.system.stopRunLoop());
    await page.keyboard.down('Enter');
    await page.evaluate(()=>{ig.system.run();ig.system.stopRunLoop()});
    await page.keyboard.up('Enter');
    assert(await page.evaluate(()=>ig.game.done_loading),'Stage did not start');
    events.push({load:stage,url:await page.evaluate(()=>document.styleSheets[0]?.href)});
    console.log('STAGE',stage);
    await step('-',70);
  }
  async function pin(n){
    await tap('b');
    const missing=await page.evaluate(()=>Shelf.missing(ig.game).map(b=>b.name));
    const index=missing.indexOf(titles[n-1]);
    assert(index>=0,'Book already collected');
    for(let j=0;j<index;j++)await tap('o');
    await picture(n+'-hint');
    await tap('f');
    assert.equal(state.pin,titles[n-1]);
    assert(!state.library);
  }
  async function read(n){
    const name=titles[n-1];
    assert(state.books.some(([t,r])=>t===name&&!r),'Missing unread book '+name);
    assert(!state.pin,'Pin failed to clear at '+name);
    await picture(n+'-pickup');
    await tap('b');await picture(n+'-library');
    assert(state.library&&state.books[state.selected][0]===name,'Wrong selection');
    await tap('f');await picture(n+'-read');
    const saved=await page.evaluate(()=>JSON.parse(localStorage.getItem('gameState.state')));
    assert(saved.books.some(b=>b.name===name&&b.read),'Read did not persist for '+name);
    await tap('e');
    console.log('READ',name,stage,frame);
  }
  async function verify(){
    const result=await page.evaluate(()=>({live:ig.game.gameState,
      saved:JSON.parse(localStorage.getItem('gameState.state')),missing:Shelf.missing(ig.game)}));
    write('final',result);
    for(const s of [result.live,result.saved]){
      assert.deepEqual(s.books.map(b=>b.name).sort(),[...titles].sort());
      assert(s.books.every(b=>b.read&&s.collectables['book:'+b.name]));
      assert(s.has_double_jump&&s.has_wall_buster);
      assert.equal(s.deaths,0);
      assert.equal(s.maxHealth,140);
      assert.equal(s.weaponPower,10);
    }
    assert.deepEqual(result.missing,[]);
    await page.context().storageState({path:path.join(out,'storageState.json')});
    await tap('b');assert(state.library);await picture('complete');
    finished=true;
  }
  async function play(token){
    const [key,n,expr]=token.split(':');
    if(key==='stage')await select(+n);
    else if(key==='pin')await pin(+n);
    else if(key==='read')await read(+n);
    else if(key==='shot')await picture(n);
    else if(key==='finish')await verify();
    else if(key==='tap')await tap(n);
    else if(key==='wait'){if(frame<+n)await step('-',+n-frame)}
    else if(key==='to')await step(n,300,expr);
    else if(key==='gl'||key==='gr')await step(key[1]+'f',380,(key==='gl'?'x<=':'x>=')+n);
    else if(key[0]==='J'||key[0]==='L'){
      const dir=key.slice(1);
      if(key[0]==='J'){await step(dir+'fj',+n||29);if(+n)await step(dir+'fd',10)}
      await step(dir+'f',150,'s&&hit<=0');
    }else await step(key,+n||1);
  }
  try{
    for(const command of commands)await play(command);
    assert(finished,'Missing final reload check');
    assert.deepEqual(errors,[]);
    console.log('PASS all six books collected, read and restored with zero deaths');
  }catch(e){
    console.error(e,state);await picture('failed');process.exitCode=1;
  }finally{
    write('trace',{engine:engine.name(),errors,events});await browser.close();
  }
})().catch(e=>{console.error(e);process.exitCode=1});
