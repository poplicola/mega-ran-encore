// Portable local saves. Only the campaign and game-specific records travel.
// Import from the title so a running game cannot write stale progress back.
window.SaveCase=(()=>{
  const id=k=>document.getElementById(k),campaign='gameState.state',ghost='megaRan.ghost.v1.';
  const zones=['SmokeMan','MirrorMan','LaserMan','ShadowArena','AfterHours'];
  const rush='megaRan.rush.seconds.v1',backup='megaRan.beforeImport.v1';
  const keys=[campaign,rush,'megaRan.pattern.v1','megaRan.duet.seconds.v1','megaRan.rhyme.best.v1','megaRan.finale.best.v1','megaRan.finale.clear.v1',...zones.map(k=>ghost+k),...['mixtape','nightshift'].flatMap(t=>['best','grade'].map(k=>'megaRan.'+t+'.'+k+'.v1'))];
  const fmt='Mega Ran • Encore',note=t=>{id('saveNote').textContent=t};
  let pending;
  function snapshot(){
    const data={};
    for(const k of keys){
      const v=localStorage.getItem(Campaign.slot(k));
      if(v!==null)data[k]=v;
    }
    return {format:fmt,version:1,layout:Campaign.name(),data};
  }
  function check(test){if(!test)throw Error('Invalid save')}
  function obj(o){return !!o&&typeof o==='object'&&!Array.isArray(o)}
  function num(n,min=0,max=1e9){return Number.isFinite(n)&&n>=min&&n<=max}
  function parse(s){
    return JSON.parse(s,(k,v)=>{
      check(k!=='__proto__'&&k!=='constructor'&&k!=='prototype');
      return v;
    });
  }
  function validate(raw,empty=false){
    const pack=parse(raw);
    check(pack?.format===fmt&&pack.version===1&&obj(pack.data));
    check((pack.layout||'ENCORE')===Campaign.name());
    check(empty||Object.keys(pack.data).length);
    for(const [key,value] of Object.entries(pack.data)){
      check(keys.includes(key)&&typeof value==='string');
      if(key===campaign){
        const s=parse(value);
        check(obj(s)&&s.key==='state'&&obj(s.clears)&&Array.isArray(s.books)&&obj(s.collectables)&&obj(s.constructions));
        for(const k of ['level','weaponRange','maxHealth','weaponPower'])check(num(s[k],1,1e6));
        for(const k of ['experience','statPoints','deaths','lives'])check(num(s[k],-1));
        if(s.beatHeal!==undefined)check(num(s.beatHeal,1,999));
        if(s.goldRecords)check(obj(s.goldRecords)&&Object.entries(s.goldRecords).every(([id,v])=>zones.slice(0,4).includes(id)&&v===true));
        if(s.bookmark)check(Bookmark.valid(s.bookmark));
        for(const b of s.books)check(obj(b)&&typeof b.name==='string'&&num(b.value));
        for(const [zone,r] of Object.entries(s.clears)){
          check(zones.includes(zone)&&obj(r)&&num(r.best,.001)&&num(r.count,1));
          if(r.splits)check(obj(r.splits)&&Object.values(r.splits).every(v=>num(v)));
        }
      }else if(key==='megaRan.pattern.v1')check(/^[01]{256}(?:X|G[1-9a-f])?$/.test(value));
      else if(key.startsWith(ghost)){
        const r=parse(value);
        check(num(r.seconds,.001)&&Array.isArray(r.frames)&&r.frames.length&&r.frames.length%3===0&&r.frames.length<=36000);
        check(r.frames.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(i%3===2?60:1e6)));
      }else if(key.includes('.grade.'))check(/^[SABC]$/.test(value));
      else check(num(Number(value)));
    }
    return pack;
  }
  function summary(pack){
    const data=pack.data;
    const s=parse(data[campaign]||'null');
    const clears=zones.slice(0,4).filter(k=>s?.clears?.[k]).length;
    const ghosts=zones.filter(k=>data[ghost+k]).length;
    return Campaign.name()+'  /  Level '+(s?.level||1)+'   /   '+clears+' of 4 cleared   /   '+ghosts+' ghost'+(ghosts===1?'':'s');
  }
  function write(pack){
    for(const k of keys)if(!(k in pack.data))localStorage.removeItem(Campaign.slot(k));
    for(const [k,v] of Object.entries(pack.data))localStorage.setItem(Campaign.slot(k),v);
    for(const k of keys)check(localStorage.getItem(Campaign.slot(k))===(pack.data[k]??null));
  }
  function reset(){
    BeatMatch.reset();
    pending=null;id('acceptSave').hidden=true;id('saveFile').value='';
    id('raceFile').value='';id('unload').hidden=!RunGhost.loaded;
    id('share').hidden=true;
    const title=ig.game instanceof StartScreen;
    id('saveActions').hidden=!title;
    id('undoSave').hidden=true;
    if(!title){note('Open Studio from the title to transfer a save.');return}
    try{
      const snap=snapshot();
      note(summary(snap)+(RunGhost.loaded?' • Guest active until reload.':''));
      id('share').hidden=!Object.keys(runs()).length;
      id('exportSave').disabled=!Object.keys(snap.data).length;
      id('undoSave').hidden=!localStorage.getItem(Campaign.slot(backup));
    }catch{note('This browser is blocking local saves.')}
  }
  id('exportSave').onclick=()=>{
    try{
      const raw=JSON.stringify(snapshot());validate(raw);
      const a=document.createElement('a');
      a.download='Mega Ran - '+Campaign.name()+' - '+new Date().toISOString().slice(0,19).replace(/[T:]/g,'-')+'.json';
      a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
      note('Load this file in Studio on the other title screen.');
    }catch{note('Could not export this save. Your data is unchanged.')}
  };
  function stage(pack){
    pending=pack;
    note(summary(pack)+' • Loading replaces this browser’s progress. You can undo it here.');
    id('acceptSave').hidden=false;
  }
  id('undoSave').onclick=()=>{
    try{stage(validate(localStorage.getItem(Campaign.slot(backup)),true))}
    catch{note('The previous save is unavailable.')}
  };
  id('chooseSave').onclick=()=>{reset();id('saveFile').click()};
  id('saveFile').onchange=async e=>{
    const file=e.target.files[0];
    if(!file)return;
    try{check(file.size<=3*1024*1024);stage(validate(await file.text()))}
    catch{pending=null;id('acceptSave').hidden=true;note('Choose a valid save for this campaign. Switch campaigns with V.')}
  };
  id('acceptSave').onclick=()=>{
    if(!pending||!(ig.game instanceof StartScreen))return;
    try{
      const prior=snapshot(),raw=JSON.stringify(prior);
      localStorage.setItem(Campaign.slot(backup),raw);
      check(localStorage.getItem(Campaign.slot(backup))===raw);
      try{write(pending)}catch(err){write(prior);throw err}
      location.reload();
    }catch{note('Could not load the save. Check local storage space.')}
  };
  // Challenge files carry poses, split times and finish times only. Never
  // hand a guest file to the save writer, even if someone renames it.
  const raceFormat='Mega Ran • Ghosts';
  function runs(){
    const data={};
    for(const zone of zones){
      const record=ig.game.profile?.clears?.[zone];
      const take=RunGhost.best(zone,record?.best);
      if(take)data[zone]={seconds:take.seconds,frames:take.frames,splits:record.splits||{}};
    }
    return data;
  }
  function raceData(raw){
    const f=parse(raw);
    check((f?.layout||'ENCORE')===Campaign.name());
    check(f?.format===raceFormat&&f.version===1&&obj(f.data)&&Object.keys(f.data).length);
    for(const [zone,take] of Object.entries(f.data)){
      check(zones.includes(zone)&&obj(take)&&num(take.seconds,.01,36000));
      const v=take.frames;
      check(Array.isArray(v)&&v.length>0&&v.length<=36000&&v.length%3===0);
      check(v.every((n,i)=>Number.isInteger(n)&&Math.abs(n)<=(i%3===2?60:1e6)));
      check(obj(take.splits)&&Object.entries(take.splits).every(([k,v])=>/^[-0-9.]+,[-0-9.]+$/.test(k)&&num(v,0,take.seconds+.1)));
    }
    return f.data;
  }
  id('share').onclick=()=>{
    try{
      const raw=JSON.stringify({format:raceFormat,version:1,layout:Campaign.name(),data:runs()});
      const n=Object.keys(raceData(raw)).length;
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}));
      a.download='Mega Ran - '+Campaign.name()+' Ghosts.json';a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),20000);
      note(n+' timed runs. Choose Race a ghost on another title screen to play.');
    }catch{note('Finish a stage to record a ghost.')}
  };
  id('race').onclick=()=>{reset();id('raceFile').click()};
  id('raceFile').onchange=async e=>{
    const file=e.target.files[0];if(!file)return;
    try{
      check(file.size<=3*1024*1024);
      const data=raceData(await file.text());
      if(!(ig.game instanceof StartScreen)||!id('studio').open)return;
      RunGhost.load(data);
      document.activeElement?.blur();id('studio').close();Encore.challenge(ig.game,Object.keys(data)[0]);
    }catch{note('Choose a ghost from this campaign. Switch campaigns with V.')}
  };
  id('unload').onclick=()=>{RunGhost.load({});reset();note('Guest removed. Local records kept.')};
  return {reset};
})();
