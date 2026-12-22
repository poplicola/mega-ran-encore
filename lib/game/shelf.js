// Read the catalog from the level definitions so the guide follows map edits.
window.Shelf=(()=>{
 const hints={
  'Through the Looking-Glass':['MIRROR','TURN LEFT AT SPAWN.','CHECK THE CORNER.'],
  'Journey to the West':['SHADOW','DASH TO THE HIGH','LEDGE OVER GAP ONE.'],
  'The Grapes of Wrath':['SMOKE','CLIMB THE STEPS.','↑ AT THE STOCK DOOR.'],
  "Machinery's Handbook":['SMOKE','CHECK THE FAR SIDE','OF THE LOWER SHAFT.'],
  'The Art of War':['LASER','TAKE THE LEFT DROP.','DASH LEFT BELOW BEAMS.'],
  'The Tree of Life':['LASER','ON THE LOWER ROUTE,','CHECK ABOVE YOU.']
 };
 function missing(g){
  const names=g.gameState.books.map(b=>b.name);
  const list=[];
  for(const zone of ['MirrorMan','ShadowArena','SmokeMan','LaserMan']){
   for(const e of g.levels[zone].entities){
    if(e.type!=='EntityPickupBook'||names.includes(e.settings.name))continue;
    const name=e.settings.name;
    list.push({name,zone,notes:hints[name]||[zone,'EXPLORE THE ZONE.',''],x:e.x,y:e.y});
   }
  }
  return list;
 }
 function target(g){
  const id=g.gameState.findBook;
  if(!id)return;
  if(g.bookTarget?.name!==id)g.bookTarget=missing(g).find(e=>e.name===id);
  return g.bookTarget;
 }
 function mark(g){
  const b=missing(g)[g.library.currentBook-g.gameState.books.length];
  if(!b)return;
  g.gameState.findBook=g.gameState.findBook===b.name?null:b.name;
  g.store.save(g.gameState);
  g.displayLibrary=false;ig.Timer.timeScale=1;
 }
 function draw(g){
  if(!g.gameState.findBook||g.boss||g.clearAt||g.rush||g.mixtape||!g.player||g.track[0]==='AfterHours')return;
  const b=target(g);
  if(!b)return;
  const p=g.player,c=ig.system.context;
  const inks=['#110e23','#ffd343','#53ebcc'];
  c.save();
  if(g.track[0]!==b.zone){
    if(g.track[0]==='MegaBase'&&g.introTime<=0){
     c.fillStyle=inks[0];c.fillRect(15,59,183,26);
     c.font='13px Bits';c.textAlign='left';c.fillStyle=inks[1];c.fillText('BOOK  /  '+b.notes[0]+' ZONE',24,77,164);
    }
    c.restore();return;
  }
  const e=g.getEntitiesByType(EntityPickupBook).find(e=>e.name===b.name);
  // This stockroom is disconnected from the rest of Smoke. Point at
  // its entrance until the warp puts us inside the sealed chamber.
  const door=b.name==='The Grapes of Wrath'&&g.getEntityByName('SecretRoomA');
  const exit=door&&g.getEntityByName('SecretRoomB');
  const outside=exit&&(p.pos.x<exit.pos.x-268||p.pos.x>exit.pos.x+206||
    p.pos.y<exit.pos.y-52||p.pos.y>exit.pos.y+128);
  const x=2*((outside?door.pos.x+16:(e?.pos.x??b.x)+8)-g._rscreen.x);
  const y=2*((outside?door.pos.y+16:(e?.pos.y??b.y)+8)-g._rscreen.y);
  if(outside&&Math.abs(door.pos.x+5-p.pos.x)<32&&Math.abs(door.pos.y-p.pos.y)<32){c.restore();return}
  const dx=x-(p.pos.x+11-g._rscreen.x)*2,dy=y-(p.pos.y+15-g._rscreen.y)*2;
  const visible=x>=12&&x<628&&y>=12&&y<468;
  const a=visible?Math.PI/2:Math.atan2(dy,dx);
  const sx=Math.round(Math.max(28,Math.min(612,x)));
  const sy=Math.round(Math.max(92,Math.min(430,y-(outside?91:45))));
  c.translate(sx,sy);
  c.fillStyle=inks[0];c.fillRect(-20,-18,40,36);
  c.strokeStyle=inks[1];c.lineWidth=2;c.strokeRect(-19,-17,38,34);
  c.fillStyle=inks[2];c.fillRect(-12,-10,10,18);c.fillRect(1,-10,10,18);
  c.fillStyle=inks[0];c.fillRect(-10,-6,6,2);c.fillRect(3,-6,6,2);
  c.rotate(a);c.fillStyle=inks[1];c.beginPath();c.moveTo(21,-7);c.lineTo(30,0);c.lineTo(21,7);c.fill();
  c.restore();
 }
 return {missing,mark,draw,count:g=>g.gameState.books.length+missing(g).length};
})();
