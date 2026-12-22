// Each boss leaves a sample. An accented fourth shot or an on-beat tap plays it.
window.Samples=(()=>{
  'use strict';
  const list=[
    {key:'dry',name:'ORIGINAL',color:'#ffcb37',effect:'DOUBLE DAMAGE'},
    {key:'SmokeMan',name:'SMOKE',color:'#ff7950',effect:'THREE WAY SHOT'},
    {key:'MirrorMan',name:'MIRROR',color:'#55f1ce',effect:'RETURN FIRE'},
    {key:'LaserMan',name:'LASER',color:'#ff84b4',effect:'LONG RANGE'},
    {key:'ShadowArena',name:'SHADOW',color:'#baa8ff',effect:'BLOCK SHOTS'}
  ];
  const available=g=>list.filter((v,i)=>!i||g.gameState.clears?.[v.key]);
  function allowed(g){
    return !g.rush&&!g.mixtape&&!g.over&&g.track?.[0]!=='AfterHours'&&available(g).length>1;
  }
  function equipped(g){
    return allowed(g)&&available(g).find(v=>g.gameState.sample===v.key)||list[0];
  }
  function unlock(g,key,old){
    g.newSample=null;
    if(old||g.rush||!list.some(v=>v.key===key))return;
    g.newSample=g.gameState.sample=key;
  }
  function cycle(g,delta){
    const all=available(g),i=all.indexOf(equipped(g));
    g.gameState.sample=all[(i+delta+all.length)%all.length].key;
    g.store.save(g.gameState);
    g.selectSFX.play();
  }
  function play(g,p,shot){
    if(!shot.accent)return;
    const sample=equipped(g);
    if(sample===list[0])return;
    shot.sample=sample;shot.born=ig.Timer.time;
    switch(sample.key){
      case 'SmokeMan':
        for(const side of [-1,1]){
          const a=g.spawnEntity(EntityProjectile,shot.origin,shot.pos.y+1,{flip:p.flip});
          a.sample=sample;a.born=ig.Timer.time;a.maxVel.y=190;a.vel.y=side*174;
          a.reach=shot.reach*.7;a.damage=Math.ceil(shot.power*.6);
        }
        break;
      case 'MirrorMan':{
        const echo=g.spawnEntity(EntityProjectile,p.pos.x+(p.flip?22:-5),shot.pos.y+1,{flip:!p.flip});
        echo.sample=sample;echo.born=ig.Timer.time;echo.reach=shot.reach;
        shot.bounces=echo.bounces=1;
        break;
      }
      case 'LaserMan':
        shot.reach=Math.max(340,shot.reach);
        shot.maxVel.x=620;shot.vel.x=shot.flip?-620:620;
        break;
      case 'ShadowArena':
        shot.guard=true;
        break;
    }
  }
  function sweep(s){
    for(const e of ig.game.entities){
      if(e._killed||!(e instanceof EntityEnemy)||Math.abs(s.pos.x+3-e.pos.x-e.size.x/2)>13+e.size.x/2||
        Math.abs(s.pos.y+5-e.pos.y-e.size.y/2)>13+e.size.y/2)continue;
      if(e instanceof EntityTinyturretprojectile||e instanceof EntityMissile||
         e instanceof EntitySmokemanbosscog||e instanceof EntityLasermanbossshot){
        e.kill();
        EncoreFeel.parry(e.pos.x,e.pos.y);
      }
    }
  }
  function reflect(s){
    s.bounces--;
    s.flip=!s.flip;
    s.currentAnim.flip.x=s.flip;s.offset.x=s.flip?0:29;
    s.vel.x=(s.flip?-1:1)*(s.accent?440:372);
    s.origin=s.pos.x;
    EncoreFeel.impact(s.pos.x+3,s.pos.y+5,s.flip?-1:1,false);
  }
  function draw(s){
    const c=ig.system.context,screen=ig.game.screen,age=ig.Timer.time-s.born;
    c.save();
    c.translate(ig.system.getDrawPos(s.pos.x+3-screen.x),ig.system.getDrawPos(s.pos.y+5-screen.y));
    c.scale((s.flip?-1:1)*ig.system.scale,ig.system.scale);
    c.fillStyle=s.sample.color;
    if(s.guard){
      for(let y=-12;y<=12;y+=3)c.fillRect(10-Math.round(y*y/20),y,3,3);
      c.fillStyle='#fcf3e1';c.fillRect(10,-3,2,8);
    }else if(s.sample.key==='LaserMan'){
      const w=Math.min(72,Math.round(age*620));
      c.fillRect(-w,-3,w+7,6);c.fillRect(-w+5,-6,w*.75,1);
      c.fillStyle='#fffde9';c.fillRect(-w,-1,w+9,2);
    }else if(s.sample.key==='SmokeMan'){
      for(let i=0;i<4;i++){
        const r=5-i,dx=8+i*6;
        c.globalAlpha=.85-i*.15;
        c.fillRect(-dx-r,-Math.round(dx*s.vel.y/372)-r,r*2,r*2);
      }
    }else{
      for(let i=0;i<3;i++){
        const dx=11+i*9;
        c.fillRect(-dx,-5,3,10);c.fillRect(-dx+3,-3,2,6);
      }
    }
    c.restore();
  }
  return {allowed,equipped,cycle,unlock,play,draw,sweep,reflect};
})();
