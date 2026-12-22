// A checkpoint only becomes a resume point when the player reaches solid ground.
// The timer and the first part of the ghost travel with the bookmark.
window.Bookmark=(()=>{
  const zones=['SmokeMan','MirrorMan','LaserMan','ShadowArena'];
  let selected=null;
  function valid(r){
    return r&&zones.includes(r.zone)&&typeof r.gate==='string'&&
      Number.isFinite(r.x)&&Number.isFinite(r.y)&&Number.isFinite(r.camera)&&
      Number.isFinite(r.hp)&&r.hp>0&&Number.isFinite(r.seconds)&&r.seconds>0&&r.seconds<86400&&
      r.splits&&Object.entries(r.splits).every(([k,n])=>/^\d+,\d+$/.test(k)&&Number.isFinite(n)&&n>0)&&
      r.splits[r.gate]&&Array.isArray(r.frames)&&r.frames.length%3===0&&r.frames.length<=36000&&
      r.frames.every((v,i)=>Number.isInteger(v)&&Math.abs(v)<=(i%3===2?60:100000));
  }
  function find(profile){
    const r=profile?.bookmark;
    return valid(r)?r:null;
  }
  function stable(g,x,y){
    const map=g.collisionMap;
    return x>=0&&y>=0&&x+22<=map.width*map.tilesize&&y+30<map.height*map.tilesize&&
      (map.getTile(x+5,y+31)||map.getTile(x+17,y+31))&&
      !map.getTile(x+4,y+8)&&!map.getTile(x+17,y+25);
  }
  function record(g){
    const gate=g.pendingBookmark,p=g.player;
    if(!gate||!p||g.paused||g.clearAt||g.rush||p._killed||p.warping||!p.standing||
       p.hurtTime>0||p.dashTime>0||!stable(g,p.pos.x,p.pos.y))return;
    g.gameState.bookmark={
      zone:g.track[0],gate,x:p.pos.x,y:p.pos.y,camera:g.screen.y,
      hp:p.health,flip:!!p.flip,seconds:ig.Timer.time-g.startTime,
      splits:{...g.splits},frames:(g.tape||[]).slice()
    };
    g.pendingBookmark=null;
    g.store.save(g.gameState);
  }
  function restore(g){
    const r=selected;selected=null;g.pendingBookmark=null;
    if(!r||g.rush||r.zone!==g.track[0]||!stable(g,r.x,r.y))return;
    const gates=g.getEntitiesByType(EntityCheckpoint);
    const name=e=>e.pos.x+','+e.pos.y;
    if(!gates.some(e=>name(e)===r.gate))return;
    const p=g.player;
    p.pos={x:r.x,y:r.y};p.last={...p.pos};p.flip=!!r.flip;
    p.health=Math.min(g.gameState.maxHealth,r.hp);
    g.screen.x=Math.max(0,r.x-160);
    g.screen.y=Math.max(0,Math.min(g.collisionMap.height*g.collisionMap.tilesize-240,r.camera));
    g.respawnPosition={...p.pos};
    g.splits={...r.splits};g.tape=r.frames.slice();
    for(const e of gates)if(g.splits[name(e)])e.visited=true;
    g.startTime=ig.Timer.time-r.seconds;
    g.introTime=0;
    g.splitCard={at:ig.Timer.time,seconds:r.seconds,delta:null,resumed:true,left:false};
  }
  return {valid,find,record,restore,select(r){selected=r;return zones.indexOf(r.zone)+1}};
})();
