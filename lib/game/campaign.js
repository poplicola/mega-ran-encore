// A layout is chosen on the title screen, never while a map is running.
// The pre-50 slot stays with Encore. Classic gets its own campaign and ghosts.
window.Campaign=(()=>{
  'use strict';
  const pref='megaRan.layout.v1',zones=['SmokeMan','MirrorMan','LaserMan','ShadowArena'];
  let classic=false;
  try{classic=localStorage.getItem(pref)==='classic'}catch{}
  const name=()=>classic?'CLASSIC':'ENCORE';
  const slot=k=>classic&&(k==='gameState.state'||k.startsWith('megaRan.ghost.')||k==='megaRan.pattern.v1'||k==='megaRan.beforeImport.v1')?'classic.'+k:k;
  function flip(){
    classic=!classic;
    try{localStorage.setItem(pref,classic?'classic':'encore')}catch{}
    RunGhost.load({});
  }
  function prepare(g,level){
    g.encoreZone=null;g.cut=null;
    if((classic&&!g.practice?.guest)||g.school||g.rush)return level;
    const zone=zones.find(key=>g.levels[key]===level);
    if(!zone)return level;
    g.encoreZone=zone;
    g.cut=zones.indexOf(zone)<2?window.CutsNorth:window.CutsSouth;
    if(!g.cut)return level;
    // Keep the editor data pristine, including entity settings and tile arrays.
    const copy=JSON.parse(JSON.stringify(level));
    g.cut.build(zone,copy);
    return copy;
  }
  function update(g){
    if(!g.encoreZone||g.clearAt||g.paused||g.displayLibrary||g.levelup.displayed)return;
    g.cut?.update(g);
    window.Cadence?.update(g);
  }
  function draw(g){
    if(!g.encoreZone)return;
    g.cut?.draw(g);
    window.Cadence?.draw(g);
  }
  const owned=(state,id)=>state?.goldRecords?.[id]===true;
  const hasGold=g=>owned(g.gameState,g.encoreZone);
  const mask=state=>zones.reduce((bits,id,i)=>bits|(owned(state,id)?1<<i:0),0);
  const count=state=>zones.filter(id=>owned(state,id)).length;
  function gold(g){
    const key=g.encoreZone;
    if(!zones.includes(key)||classic||g.practice||g.school||g.rush||hasGold(g))return false;
    const s=g.gameState;
    s.goldRecords={...s.goldRecords,[key]:true};
    s.statPoints++;
    g.store.save(s);
    return true;
  }
  return {get classic(){return classic},name,slot,flip,prepare,update,draw,gold,hasGold,owned,count,mask};
})();
