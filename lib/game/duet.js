// Two people, one screen. The DJ follows the stage music on F and G.
// Live inside Boss Rush's disposable game state, never inside a campaign save.
window.Duet=(()=>{
  'use strict';
  const kit=['kick','rim'],colors=['#52f4ce','#ffbc42'],dark='#120f24',white='#fff2cc';
  const patterns=['FGFGFGFG','FFGGFGFG','FGGFFGFG','FGFFGGFG'];
  const note=(g,i)=>patterns[g.round-1][(i+8)%8]==='G'?1:0;
  const beat=g=>Encore.pulse(g,(ig.music.currentTrack?.currentTime||0)-Soundcheck.shift);
  function begin(g){
    if(!g.duo)return;
    g.dj={chain:0,last:-99,hit:-99,guard:false,power:0,until:0,message:'P2   /   F + G',pad:false,flashes:[0,0]};
    ig.input.bind(70,'kick');
    ig.input.bind(71,'rim');
  }
  function feedback(d,message,success){
    d.until=ig.Timer.time+.38;d.message=message;d.ok=success;
  }
  function update(g){
    const d=g.dj,track=ig.music.currentTrack;
    if(!d||g.clearAt||g.paused||g.lost||g.win||!track||track.paused||!g.player||g.player._killed)return;
    const b=beat(g),i=b.index;
    if(d.time>b.time+.25){d.hit=d.last=-99;d.chain=0}
    d.time=b.time;
    if((i>d.last+1||i===d.last+1&&b.delta>.116)&&d.chain)d.chain=0;
    const a=ig.input.pressed('kick'),z=ig.input.pressed('rim');
    if(!(a||z))return;
    const k=z?1:0;
    d.flashes[k]=ig.Timer.time+.105;
    g[kit[k]].play();
    if(i<2||i===d.hit)return;
    if(Math.abs(b.delta)>.116){
      d.chain=0;
      feedback(d,b.delta<0?'EARLY':'LATE',false);
      return;
    }
    d.hit=i;
    if(k!==note(g,i)||a&&z){d.chain=0;feedback(d,'OTHER PAD',false);return}
    d.chain++;d.last=i;g.duo.hits++;
    g.duo.best=Math.max(g.duo.best,d.chain);
    d.power=1;
    if(d.chain%4===0){
      d.guard=true;
      g.gameItem.play();
      feedback(d,'GUARD UP',true);
    }else feedback(d,(Math.abs(b.delta)<.052?'PERFECT':'GROOVE')+'  '+d.chain,true);
  }
  function accent(g){
    if(!g.dj?.power)return false;
    g.dj.power=0;return true;
  }
  function block(g,p){
    if(!g.dj?.guard)return false;
    g.dj.guard=false;g.duo.blocks++;
    p.makeInvincible(.72);
    EncoreFeel.impact(p.pos.x+11,p.pos.y+14,p.flip?-1:1,true);
    g.gameItem.play();
    feedback(g.dj,'BLOCK!',true);
    return true;
  }
  function draw(g){
    const c=ig.system.context,d=g.dj,b=beat(g),t=ig.Timer.time;
    const hot=Math.abs(b.delta)<=.116;
    const r=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const type=(s,x,y,size,col,width=150)=>{c.font=size+'px Bits';c.textAlign='center';c.fillStyle=col;c.fillText(s,x,y,width)};
    c.save();
    r(218,6,196,71,dark);r(218,6,196,2,d.guard?white:'#503850');
    for(let k=0;k<2;k++){
      const x=k?371:222,lit=d.flashes[k]>t;
      r(x,13,39,36,colors[k]);if(!lit)r(x+2,15,35,31,dark);
      type(d.pad?['A','B'][k]:['F','G'][k],x+20,38,22,lit?dark:colors[k]);
    }
    c.save();c.beginPath();c.rect(263,10,106,42);c.clip();
    r(278,12,2,38,white);
    const now=b.index+b.delta*b.bpm/60;
    for(let i=Math.max(2,b.index-1);i<=b.index+3;i++){
      const k=note(g,i),x=Math.round(279+34*(i-now)),on=i===b.index&&hot;
      const col=d.hit===i?(d.last===i?white:'#b14155'):colors[k];
      r(x-13,on?14:18,26,on?34:26,col);
      type(d.pad?['A','B'][k]:['F','G'][k],x,37,16,dark);
    }
    c.restore();
    for(let j=0;j<4;j++)r(223+j*10,57,8,11,d.chain%4>j?'#58e8ca':'#53394c');
    type(t<d.until?d.message:b.index<2?'P2 READY':'P2  ×'+d.chain,316,67,13,t<d.until&&!d.ok?'#ff8360':white,101);
    type(d.guard?'GUARD':d.power?'SHOT':' / ',391,67,11,d.guard?colors[0]:colors[1],42);
    c.restore();
    if(d.guard&&g.player&&!g.player._killed){
      const p=g.player;
      const x=Math.round((p.pos.x+11-g._rscreen.x)*2),y=Math.round((p.pos.y+15-g._rscreen.y)*2);
      c.save();c.strokeStyle=colors[0];c.lineWidth=3;
      for(let j=0;j<4;j++){const a=j*Math.PI/2;c.beginPath();c.arc(x,y,40,a+.19,a+1.38);c.stroke()}
      c.restore();
    }
  }
  return {begin,update,draw,block,accent};
})();
