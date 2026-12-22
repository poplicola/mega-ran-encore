// HOMECOMING / The Last Sample
// 150 beats. The edits at 16, 32, 48, 80, 96, 112 and 144 are the cuts
// in tools/homecoming.py. All choreography follows the playing audio.
window.Finale=(()=>{
  'use strict';

  const {round,floor,ceil,min,max,sin,cos,PI,abs,sign,sqrt}=Math;
  const clamp=(n,l=0,h=1)=>max(l,min(h,n)), ease=t=>{t=clamp(t);return t*t*(3-2*t)};
  const ink='#0b0a21',paper='#fff2d1',white='#fffde9',gold='#ffd04a',
    red='#ff4e42',teal='#53f6df',indigo='#2d224f',blue='#84c6ff';
  const samples=['SMOKE','MIRROR','LASER','SHADOW'];
  const powers=['THREE WAY','RETURN FIRE','LONG BEAM','SHIELD'];
  const colors=['#ff955c','#56fadb','#ff83c0','#bea1ff'];
  const need=[8,12,8,8],maxHP=70,full=150;
  const platforms=[[32,152,72],[216,152,72],[128,112,64]];
  const scoreKey='megaRan.finale.best.v1',clearKey='megaRan.finale.clear.v1';
  let high=0,complete=false,Mode;
  function best(){
    try{
      const n=Number(localStorage.getItem(scoreKey));
      if(Number.isSafeInteger(n))high=max(high,n);
    }catch{}
    return high;
  }
  function cleared(){
    try{complete=complete||localStorage.getItem(clearKey)==='1'}catch{}
    return complete;
  }
  function save(g){
    g.record=g.score>best();
    if(g.record)high=g.score;
    if(g.won)complete=true;
    try{
      if(g.record)localStorage.setItem(scoreKey,String(high));
      if(g.won)localStorage.setItem(clearKey,'1');
    }catch{g.sessionOnly=true}
  }

  const keys={jump:['SPACE','CTRL','Z'],fire:['ENTER','ALT','X'],up:['UP_ARROW','W'],
    down:['DOWN_ARROW','S'],left:['LEFT_ARROW','A'],right:['RIGHT_ARROW','D'],
    dash:['SHIFT','C'],pause:['P'],back:['ESC']};
  function bind(){
    ig.input.unbindAll();
    for(const action in keys)for(const code of keys[action])ig.input.bind(ig.KEY[code],action);
  }
  function hall(){
    const data=Array.from({length:30},(_,y)=>Array(40).fill(y>=25?1:0));
    for(const [x,y,w] of platforms)data[y/8].fill(12,x/8,(x+w)/8);
    return {entities:[{type:'EntityMegaran',x:149,y:140}],layer:[
      {name:'collision',tilesize:8,data},
      {name:'stage',tilesize:16,tilesetName:'media/laserman.png',distance:1,
        data:Array.from({length:15},()=>Array(20).fill(0))}
    ]};
  }
  function start(){
    if(!Mode)defineGame();
    ig.Timer.timeScale=1;
    ig.system.setGame(Mode);
  }
  function pause(g){
    if(!g.finale||g.paused)return;
    g.paused=true;g.cursor=0;g.finger=false;
    ig.Timer.timeScale=0;ig.music.pause();
  }
  function finish(g,won){
    pause(g);g.finished=true;g.won=won;g.resultAt=performance.now();
    if(won){
      g.score+=1500+10*g.player.health;
      g.powerUp.play();
    }
    save(g);
  }
  function choices(g){
    return g.won?['ROLL CREDITS','PLAY AGAIN','TITLE SCREEN']:
      g.finished?['TRY AGAIN','TITLE SCREEN']:['RESUME','RESTART','TITLE SCREEN'];
  }
  function choose(g,i){
    if(g.finished&&performance.now()-g.resultAt<730)return;
    const item=choices(g)[i];
    if(!item)return;
    g.selectSFX.play();ig.Timer.timeScale=1;
    if(item==='RESUME'){g.paused=false;ig.music.play()}
    else if(item==='TITLE SCREEN')ig.system.setGame(StartScreen);
    else if(item==='ROLL CREDITS')ig.system.setGame(Credits);
    else start();
  }
  function menu(g){
    const d=ig.input.pressed('down')?1:ig.input.pressed('up')?-1:0,n=choices(g).length;
    if(d){g.cursor=(g.cursor+d+n)%n;g.selectSFX.play()}
    if(ig.input.pressed('back'))choose(g,g.finished?n-1:0);
    else if(ig.input.pressed('pause')&&!g.finished)choose(g,0);
    else if(ig.input.pressed('jump')||ig.input.pressed('fire'))choose(g,g.cursor);
  }
  function tap(g,x,y){
    if(!g.finale)return;
    if(!g.paused){g.finger=true;return}
    if(x>=115&&x<=525&&y>=246&&y<390)choose(g,floor((y-246)/48));
  }

  // Musical cuts, in beats. The four lamp colors match the saved samples.
  const sections=[
    [0,'HOMECOMING','',-1],
    [16,'SOUND CHECK','',-1],
    [32,'SMOKE','JUMP THE SPREAD',0],
    [48,'MIRROR','NOTES BOUNCE BACK',1],
    [80,'LASER','DODGE RED LANES',2],
    [96,'SHADOW','JUMP THE SHOCKWAVE',3],
    [112,'ENCORE','GET THE REST BACK',4],
    [144,'HOMECOMING','',5]
  ];
  function active(g){
    return g.samples.findIndex((v,i)=>v<need[i]);
  }
  function target(g){
    return g.act===4?active(g):g.act;
  }
  function solo(g){
    const n=g.act===4?floor((g.beat-112)/8):g.act;
    return n>=0&&n<4&&g.samples[n]===need[n]?n:-1;
  }
  function rescued(g){
    return g.samples.reduce((s,v,i)=>s+(v===need[i]?1:0),0);
  }
  function heal(g,n){
    if(g.player._killed)return 0;
    const hp=g.player.health;
    g.player.health=min(maxHP,hp+n);
    if(g.player.health>hp){
      g.healed=g.player.health-hp;
      g.healAt=g.beat;
    }
    return g.player.health-hp;
  }
  function drive(g){
    const dt=ig.system.tick,clock=ig.music.currentTrack;
    const raw=clock?max(0,(clock.currentTime-.02)/.6):0;
    if(g.beat>148&&raw<2&&g.clock>148)g.beat=full;
    if(raw>g.clock){g.clock=raw;g.stalled=0}else g.stalled+=dt;
    if(g.stalled>.35)g.beat+=dt/.6;
    else g.beat=max(g.beat,raw);
    while(g.section+1<sections.length&&g.beat>=sections[g.section+1][0]){
      const [,,hint,act]=sections[++g.section];
      g.act=act;
      if(act>=0&&act<4){
        g.color=colors[act];
        g.cue={at:g.beat,word:samples[act],hint};
      }else if(act===4){
        g.color=gold;
        if(active(g)<0)heal(g,10);
        g.cue={at:g.beat,word:active(g)<0?'ALL FOUR BACK':'ENCORE',hint:active(g)<0?'STAY ALIVE':hint};
      }else if(act===5){
        g.allowInput=false;g.allowFire=false;g.notes=[];g.attacks=[];
        g.player.dashTime=0;
        g.player.vel.x=0;
      }
    }
  }

  // The player sends records back to the sampler. Each beat can earn one
  // hit. A fresh, accurate tap earns two. Holding Fire never feigns a tap.
  function timedBeat(g){
    return g.beat-(window.Soundcheck?.shift||0)/.6;
  }
  function send(g,pressed){
    const p=g.player,t=g.beat;
    if(!g.allowFire||p.warping||p.hurtTime>0||p._killed||t>=144)return;
    const judged=timedBeat(g),note=pressed?round(judged):floor(t);
    if(note<=g.lastNote||t-g.lastSend<.44)return;
    const precise=pressed&&abs(judged-note)<=.217;
    g.chain=precise?(note===g.lastNote+1?g.chain+1:1):0;
    g.longest=max(g.longest,g.chain);
    const special=precise&&g.chain%4===0;
    g.lastSend=t;g.lastNote=note;
    if(precise)g.perfect++;
    const dir=p.pos.x+11<160?1:-1;
    const high=p.pos.y<95,close=abs(p.pos.x+11-160)<54;
    g.swing={at:t,dir,precise,special,high,close};
    p.firePose=.225;p.fireBuffer=0;
    const channel=target(g),sample=solo(g);
    const play=sample>=0&&note%4===0;
    const color=play?colors[sample]:special?gold:channel>=0&&channel<4?colors[channel]:teal;
    const x=p.pos.x+11+dir*(close?13:17),y=p.pos.y+(high?7:close?-4:1);
    const q={at:t+.075,x,y,dir,channel,color,precise,special,
      power:1+Number(precise)+Number(high),duration:high ? .425 : .675,high};
    g.shots.push(q);
    if(play){
      g.playback={at:t,sample};
      // Replay the boss's own move on the first beat of a bar.
      if(sample===0)for(const side of [-1,1]){
        g.shots.push({...q,side,echo:true,duration:.79});
      }
      if(sample===1)g.shots.push({...q,x:320-x,dir:-dir,echo:true,mirror:true});
      if(sample===2){q.beam=true;q.duration=.26}
      if(sample===3)g.guardUntil=t+1.66;
    }
    [g.fireballA,g.fireballB,g.fireballC,g.fireballD][special?3:note%4].play();
    g.cueShot=play?powers[sample]:precise?(special?'CROWD ROAR':'ON BEAT'):pressed?'PLAYED':'AUTO';
    if(special){
      heal(g,5);g.pulse={at:t,x:p.pos.x+11,y:p.pos.y+14};
    }
  }
  function add(g,amount){
    g.score+=amount;g.scoreAt=g.beat;
  }
  function burst(g,x,y,color,r,kind='star',core=false){
    g.flashes.push({x,y,color,r,at:g.beat,kind,core});
  }
  function returnHit(g,q){
    const i=q.channel,slot=i>=0&&i<4;
    const [x,y]=speaker(g);
    if(q.echo){burst(g,x+16*q.dir,y-5,q.color,9,'star',true);add(g,50);return}
    g.hit={at:g.beat,dir:q.dir,strong:q.precise||q.reflect,muted:striking(g)};
    burst(g,x,y,q.color,q.special?25:q.precise?19:12,q.reflect?'reflect':'star',true);
    add(g,q.reflect?350:(q.precise?140+min(6,g.chain)*20:60)+(q.high?45:0));
    if(slot&&g.samples[i]<need[i]){
      g.samples[i]=min(need[i],g.samples[i]+q.power);
      if(g.samples[i]===need[i]){
        g.reclaim={at:g.beat,i,x,y};
        add(g,1000);heal(g,15);g.powerUp.play();
        g.cue={at:g.beat,word:samples[i]+' BACK',hint:powers[i]+' ON'};
        burst(g,x,y,colors[i],37,'capture',true);
      }
    }
    if((q.special||q.reflect)&&!g.hit.muted)EncoreFeel.impact(x,y,q.dir,true);
  }
  function parry(g,x,y){
    const p=g.player;
    if(g.beat-g.parried>.55)EncoreFeel.parry(x,y);
    p.airDashUsed=false;p.dashCooldown=.15;p.parryGuard=.36;
    g.parries++;g.parried=g.beat;g.gameItem.play();
    burst(g,x,y,teal,22,'reflect');
    g.shots.push({at:g.beat,x,y,dir:x<160?1:-1,channel:target(g),color:teal,
      precise:true,reflect:true,power:2,duration:.49});
    if(g.beat-g.parryHeal>1){heal(g,10);g.parryHeal=g.beat}
  }
  function contact(g,e,x,y){
    const p=g.player;
    if(e.spent||p._killed)return;
    if(p.dashTime>0||g.beat<g.guardUntil){
      e.spent=true;parry(g,x,y);return;
    }
    if(p.invincible||p.parryGuard>0)return;
    e.spent=true;
    g.source.pos.x=x-g.source.size.x/2;
    p.collideWith(g.source,'x');
    g.wound=g.beat;g.chain=0;
  }
  function recordPoint(g,q,f){
    const [u,v]=speaker(g),z=clamp(f),curve=sin(PI*z);
    const bend=q.side?46*q.side:q.dir*(q.high?12:21);
    return [round(q.x+(u-q.x)*z+bend*curve),
      round(q.y+(v-q.y)*z-curve*(q.high?17:22))];
  }
  function absorb(g,q){
    const t=g.beat;
    for(const a of g.shots){
      if(!(a.echo||a.beam)||t<a.at)continue;
      let hit=false;
      if(a.beam){
        const [x,y]=speaker(g),dx=x-a.x,dy=y-a.y;
        const f=clamp(((q.x-a.x)*dx+(q.y-a.y)*dy)/max(1,dx*dx+dy*dy));
        hit=Math.hypot(a.x+f*dx-q.x,a.y+f*dy-q.y)<14;
      }else{
        const [x,y]=recordPoint(g,a,(t-a.at)/a.duration);
        hit=Math.hypot(x-q.x,y-q.y)<17;
      }
      if(hit){
        q.spent=true;
        if(a.mirror)parry(g,q.x,q.y);
        else{burst(g,q.x,q.y,a.color,16);add(g,90)}
        return true;
      }
    }
    return false;
  }
  function interact(g){
    const p=g.player,t=g.beat,px=p.pos.x+11,py=p.pos.y+15;
    if(g.pulse){
      const w=g.pulse,u=(t-w.at)/.67;
      if(u>1)g.pulse=null;
      else for(const q of g.notes){
        if(!q.spent&&Math.hypot(q.x-w.x,q.y-w.y)<u*93){
          q.spent=true;burst(g,q.x,q.y,gold,11);add(g,80);
        }
      }
    }
    for(const q of g.shots)if(!q.landed&&t>=q.at+q.duration){
      q.landed=true;returnHit(g,q);
    }
    g.shots=g.shots.filter(q=>!q.landed);
    g.flashes=g.flashes.filter(f=>t-f.at<.89);
    for(const q of g.notes){
      if(q.spent)continue;
      const age=t-q.at;
      if(age<0)continue;
      const u=q.x0+q.dx*age;
      q.x=q.bounce?u<0?-u:u>320?640-u:u:u;
      q.y=q.y0+q.dy*age;
      if(q.arc)q.y-=sin(PI*clamp(age/q.life))*q.arc;
      if(age>q.life||q.x<-16||q.x>336||q.y<16||q.y>210){q.spent=true;continue}
      if(absorb(g,q))continue;
      const shield=p.dashTime>0?9:0;
      if(abs(q.x-px)<=12+shield&&abs(q.y-py)<=17+shield)contact(g,q,q.x,q.y);
    }
    g.notes=g.notes.filter(q=>!q.spent);
  }

  // Two beats of advance notice on every entrance. The Mirror groove
  // reprises its first phrase on the opposite side, an octave higher.
  function chart(){
    const score=[];
    function mark(at,kind,d=1,y=184){score.push({at,kind,d,y})}
    mark(10,'note');mark(15,'note',-1,132);
    mark(19,'note',-1);mark(23,'note');mark(25,'note',-1,94);
    mark(28,'note',1);mark(29.5,'note',-1,125);
    mark(34,'fan',1);mark(38,'fan',-1,134);
    mark(42,'fan',-1);mark(45,'fan',1,91);
    for(const d of [1,-1]){
      const at=d===1?48:64;
      mark(at+2,'mirror',d);
      mark(at+5,'mirror',-d,131);
      mark(at+7,'note',d,93);
      mark(at+10,'mirror',-d,d===1?184:133);
      mark(at+12,'mirror',d,d===1?133:184);
    }
    mark(82,'laser');mark(85,'laser',-1);
    mark(87,'note',1);mark(89,'laser');mark(92,'double',-1);
    mark(94,'note',-1,134);
    mark(98,'slam',-1);mark(102,'slam',1);mark(106,'slam',-1);
    mark(108,'note',1,133);mark(110,'slam',1);
    mark(114,'fan');mark(116,'mirror',-1,132);mark(119,'laser',-1);
    mark(122,'slam',1);mark(124,'mirror',1,94);
    mark(127,'double');mark(129,'fan',-1);mark(131,'mirror',1,132);
    mark(134,'slam',-1);mark(137,'laser',-1);
    mark(139,'fan',1);mark(141,'slam',1);
    return score;
  }
  const column=e=>e.kind==='laser'||e.kind==='double'||e.kind==='slam';
  function note(g,x,y,vx,vy,kind,range,arc=0){
    g.notes.push({at:g.beat,x,y,x0:x,y0:y,dx:vx,dy:vy,kind,
      life:range,arc,bounce:kind==='mirror'});
  }
  function release(g,e){
    const {kind,d,y}=e,x=d===1?6:314;
    if(column(e)){
      const slam=kind==='slam';
      for(const lane of e.lanes){
        const u=lane.x;
        if(slam&&!Studio.motion.matches){
          EncoreFeel.heavy({pos:{x:u-13,y:176},size:{x:26,y:27}},d);
        }else burst(g,u,196,slam?colors[3]:colors[2],18,slam?'slam':'star');
        if(slam)for(const s of [-1,1])note(g,u,190,s*105,0,'wave',2.68);
      }
      if(slam)g.fireballD.play();
      return;
    }
    if(kind==='fan'){
      for(const n of [-1,0,1]){
        const arc=y>164?(n+1)*29:n*51;
        note(g,x,y,d*(90-n*4),0,kind,3.8,arc);
      }
    }else if(kind==='mirror'){
      note(g,x,y,d*111,0,kind,5.45);
    }else note(g,x,y,d*103,0,kind,3.3);
    burst(g,x,y,red,11);
  }
  function conduct(g){
    const p=g.player,px=p.pos.x+11;
    g.attacks=[];
    for(const e of g.chart){
      const age=g.beat-e.at;
      if(age<-2)break;
      if(age>1)continue;
      if(!e.lanes){
        e.lanes=[];
        if(column(e)){
          const x=clamp(round(px),22,298);
          e.lanes.push({x});
          if(e.kind==='double')e.lanes.push({x:x+(x<160?95:-95)});
        }
      }
      g.attacks.push(e);
      if(age<0)continue;
      if(!e.sent){e.sent=true;release(g,e)}
      if(column(e)&&age<.51){
        const radius=e.kind==='slam'?23:17;
        for(const lane of e.lanes)if(abs(lane.x-px)<radius)
          contact(g,lane,lane.x,p.pos.y+15);
      }
    }
  }
  function defineGame(){
    Mode=MyGame.extend({
      mixtape:true,finale:true,done_loading:true,beat:0,clock:-1,stalled:0,
      section:-1,act:-1,score:0,scoreAt:-1,perfect:0,parries:0,chain:0,longest:0,
      lastNote:-1,lastSend:-4,parried:-2,wound:-2,healAt:-2,parryHeal:-2,guardUntil:-1,color:gold,
      init(){
        bind();
        this.track=['Homecoming','homecoming','THE LAST SAMPLE'];
        this.gameState={...this.defaultGameState,lives:1,maxHealth:maxHP,has_double_jump:1};
        ig.Game.prototype.loadLevel.call(this,hall());
        this.player=this.getEntitiesByType(EntityMegaran)[0];
        const p=this.player;
        p.onDeath=()=>{};
        p.makeInvincible(1.4);p.invincibleDelayNormal=1.38;
        p.fire=()=>send(this,p.fireBuffer>0);
        this.source=new EntityEnemy(0,0,{spawner:false});
        this.chart=chart();this.samples=[0,0,0,0];
        this.shots=[];this.notes=[];this.flashes=[];this.attacks=[];
        ig.music.stop();Encore.music(this.track[1]);
      },
      update(){
        if(this.paused){menu(this);return}
        if(ig.input.pressed('pause')||ig.input.pressed('back')){pause(this);return}
        drive(this);
        const p=this.player;
        if(this.beat>=full-.05){finish(this,active(this)<0&&!p._killed);return}
        if(this.finger){this.finger=false;send(this,true)}
        ig.Game.prototype.update.call(this);
        p.pos.x=clamp(p.pos.x,5,293);
        if(p.pos.y<34){p.pos.y=34;p.vel.y=max(0,p.vel.y)}
        if(this.act!==5)conduct(this);
        interact(this);
        if(p._killed)finish(this,false);
      },
      draw(){draw(this,ig.system.context)}
    });
  }

  // The show is painted on the same 320 x 240 pixel grid as the actors.
  // Only the text is set at output resolution.
  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function line(c,x,y,u,v,color,w=1){
    x=round(x);y=round(y);u=round(u);v=round(v);
    const n=max(1,abs(u-x),abs(v-y)),a=floor(w/2);
    c.fillStyle=color;
    for(let k=0;k<=n;k++)c.fillRect(round(x+(u-x)*k/n)-a,round(y+(v-y)*k/n)-a,w,w);
  }
  function disc(c,x,y,r,color){
    r=round(r);x=round(x);y=round(y);c.fillStyle=color;
    for(let j=-r;j<=r;j++){
      const w=round(sqrt(r*r-j*j));
      c.fillRect(x-w,y+j,2*w+1,1);
    }
  }
  function loop(c,x,y,r,color,thickness=1){
    r=round(r);
    if(r<1)return;
    const a=max(0,r-thickness),u=round(x),v=round(y);
    for(let j=-r;j<=r;j++){
      const w=round(sqrt(r*r-j*j));
      const z=round(sqrt(max(0,a*a-j*j)));
      box(c,u-w,v+j,w-z+1,1,color);
      box(c,u+z,v+j,w-z+1,1,color);
    }
  }
  function bevel(c,x,y,w,h,cut,color){
    for(let j=0;j<cut;j++){
      box(c,x+cut-j,y+j,w-2*cut+2*j,1,color);
      box(c,x+cut-j,y+h-j-1,w-2*cut+2*j,1,color);
    }
    box(c,x,y+cut,w,h-2*cut,color);
  }
  function poly(c,points,color){
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of points)c.lineTo(round(x),round(y));
    c.closePath();c.fill();
  }
  function gem(c,x,y,r,color){
    for(let i=-r;i<=r;i++)box(c,x+abs(i)-r,y+i,2*(r-abs(i))+1,1,color);
  }
  function glint(c,x,y,r,color){
    r=round(r);
    if(r<1)return;
    box(c,x-r,y,2*r+1,1,color);box(c,x,y-r,1,r*2+1,color);
    if(r>3)gem(c,x,y,floor(r/3),color);
    box(c,x,y,1,1,white);
  }
  const lights=new Map();
  function glow(c,x,y,r,color,strength=.8){
    if(r<=0)return;
    if(!lights.has(color)){
      const pad=document.createElement('canvas');pad.width=pad.height=80;
      const ctx=pad.getContext('2d'),a=ctx.createRadialGradient(40,40,0,40,40,40);
      a.addColorStop(0,color);a.addColorStop(.4,color+'74');a.addColorStop(1,color+'00');
      box(ctx,0,0,80,80,a);lights.set(color,pad);
    }
    const prev=c.globalAlpha;
    c.globalAlpha=prev*strength;
    c.drawImage(lights.get(color),round(x-r),round(y-r),round(2*r),round(2*r));
    c.globalAlpha=prev;
  }
  function text(c,s,x,y,size,color=paper,w=640,align='center',font='Bits'){
    c.font=size+'px '+font;c.fillStyle=color;c.textAlign=align;
    c.textBaseline='alphabetic';c.fillText(s,x,y,w);
  }

  // The streetlights go out one district at a time until the last chorus
  // puts the whole skyline back in color.
  const skies=[
    ['#1b1242','#a9406c','#ffac57','#ffda79','#653061','#251738','#ffa171'],
    ['#100f31','#904061','#f87944','#ffe9a7','#783453','#231536','#fa7959'],
    ['#080e31','#295882','#37ccb9','#9bffec','#215173','#121931','#5cddcc'],
    ['#190e38','#833c97','#fc5c9a','#ffbf8d','#742c74','#241033','#f894db'],
    ['#060927','#302669','#8d59cb','#c287f4','#352067','#140f34','#a98bfb'],
    ['#25164b','#be446e','#ffc651','#fff3a8','#883557','#231535','#ffc56e']
  ];
  const scenes=[];
  // These are the same measured Homecoming envelopes as the Sound Room.
  // Interpolate between bins instead of jumping at the sector boundary.
  function level(t){
    const a=window.TrackWaves?.homecoming;
    if(!a)return .6;
    const u=clamp(t/full)*(a.length-1),i=floor(u);
    return (a[i]+((a[i+1]??a[i])-a[i])*(u-i))/20;
  }
  function skyline(index){
    const [night,mid,air,shine,far,near,rim]=skies[index];
    const scenery=document.createElement('canvas');
    scenery.width=320;scenery.height=216;
    const c=scenery.getContext('2d');
    const grad=c.createLinearGradient(0,14,0,163);
    grad.addColorStop(0,night);grad.addColorStop(.44,mid);
    grad.addColorStop(.86,air);grad.addColorStop(1,shine);
    box(c,0,0,320,216,grad);
    for(let k=0;k<195;k++){
      const x=(k*47+(k%13)*9)%320,y=20+(k*23)%111;
      box(c,x,y,1,1,shine+(k%6?'69':'bf'));
    }
    // Lit clouds and the skyline going into the lake.
    for(let k=0;k<35;k++){
      const x=(k*139+27)%353-24,y=49+(k*43)%77;
      const w=15+k*31%48,h=2+k%4;
      box(c,x,y,w,h,far+'32');
      box(c,x+7,y-h,w*.38,h,far+'32');
      box(c,x-4,y+h,w*.89,1,shine+'38');
      box(c,x+w+2,y+h,4,1,shine+'38');
    }
    const moon=index===2?255:index===3?76:index===4?160:index===5?160:61;
    const my=index===4?60:index===5?79:71;
    const radius=index===4||index===5?54:24;
    glow(c,moon,my,2.1*radius,rim,.66);
    disc(c,moon,my,radius,shine);
    if(index===4){
      disc(c,moon-2,my-2,radius-3,night);
      loop(c,moon,my,radius+4,shine+'59');
    }else if(index===2)disc(c,moon-7,my-7,radius-4,'#284777');
    else for(let j=1;j<7;j++)box(c,moon-radius,my+floor(j*radius/8),radius*2,1+(j>4?1:0),air+'9a');
    for(let k=0;k<43;k++){
      const x=k*8-2,y=107+(k*29)%34;
      box(c,x,y,10,149-y,far+'d8');box(c,x+1,y-3,5,4,far+'c1');
      for(let j=0;j<7;j++){
        const u=x+2+(j%2)*4,v=y+3+floor(j/2)*4;
        if(v<145)box(c,u,v,2,1,(j+k)%3?shine+'62':near+'60');
      }
    }
    for(let k=0;k<19;k++){
      const x=k*18-5,y=111+(k*37)%27;
      box(c,x,y,16,151-y,near);box(c,x+3,y-5,10,5,near);
      box(c,x+14,y,2,150-y,far);
      for(let n=0;n<15;n++){
        const v=y+2+floor(n/3)*4;
        if(v<148)box(c,x+2+(n%3)*4,v,2,2,(n*5+k*3)%7<2?rim+'9a':far+'b2');
      }
    }
    // The stepped Sears Tower and the cross bracing on the Hancock.
    for(const [x,y,type] of [[32,70,0],[251,87,1],[81,99,0],[209,106,1]]){
      const w=type?17:20;
      if(type)poly(c,[[x,y],[x+w,y],[x+w+5,149],[x-4,149]],near);
      else{
        box(c,x,y,w,149-y,near);box(c,x-5,y+18,6,131-y,near);
        box(c,x+w,y+30,7,119-y,near);box(c,x+5,y-5,w-8,7,near);
      }
      for(const d of [4,w-4]){
        box(c,x+d,y-18,1,20,near);
        box(c,x+d,y-19,1,2,'#fc737e');
      }
      for(let n=0;n<8;n++)for(let a=0;a<4;a++){
        if(y+n*6>143)continue;
        box(c,x+2+a*4,y+3+n*6,2,3,(n+a+(n%2)*(a%3))%4?far+'90':rim+'91');
      }
      if(type)for(let j=y;j<133;j+=17){
        line(c,x,j,x+16,j+16,night,2);line(c,x+16,j,x,j+16,night,2);
        line(c,x,j,x+16,j+16,far);
      }
    }
    box(c,0,149,320,40,near);
    for(let k=0;k<130;k++){
      const u=k*37%318,v=150+(k*23)%31;
      box(c,u,v,k%9+2,1,k%3?far+'a2':air+'73');
    }
    // A restrained wash leaves the travelling shots in front.
    const veil=c.createLinearGradient(0,43,0,200);
    veil.addColorStop(0,night+'11');veil.addColorStop(.46,ink+'51');veil.addColorStop(1,ink+'dd');
    box(c,0,38,320,164,veil);
    for(const d of [-1,1]){
      c.save();c.translate(d<0?320:0,0);c.scale(d,1);
      // Steel rigging and suspended line arrays.
      for(let k=0;k<12;k++){
        const x=10+k*10,y=29+round(26*sin(k*.22));
        box(c,x,y,2,4,ink);box(c,x,y+3,2,2,k%3?rim:shine);
        line(c,x,y,x+10,29+round(26*sin((k+1)*.22)),ink);
      }
      for(let k=0;k<4;k++){
        box(c,5,24+k*15,10,1,mid);
        line(c,5,24+k*15,14,38+k*15,mid,2);
        line(c,14,24+k*15,5,38+k*15,far,2);
      }
      box(c,1,20,4,159,ink);box(c,14,20,3,159,ink);
      for(let k=0;k<3;k++){
        const x=k*2-2,y=72+k*22;
        bevel(c,x,y,22,24,3,ink);bevel(c,x+2,y+1,17,20,3,far);
        disc(c,x+10,y+10,8,ink);disc(c,x+10,y+10,6,near);
        loop(c,x+10,y+10,5,far);disc(c,x+10,y+10,2,rim);
        box(c,x+2,y+19,14,1,mid);
      }
      box(c,0,18,62,3,ink);
      for(let k=0;k<9;k++)box(c,2+k*7,21,5,1,k%3?mid:rim);
      c.restore();
    }
    return scenery;
  }
  function audience(g,c,t,accent){
    const phase=t%1,hit=1-phase,cheer=g.act===5&&active(g)<0;
    for(let row=0;row<2;row++)for(let k=0;k<31;k++){
      const x=k*11-3+row*5;
      const jump=round((cheer?6:2)*sin(PI*(phase*.8+.1*k)));
      const y=177+row*11+jump+(k*23)%6;
      const fill=row?ink:'#21152f';
      const color=k%5?accent+'88':paper+'a7';
      box(c,x-4,y+3,9,23,fill);disc(c,x,y,4,fill);
      box(c,x-2,y-4,4,1,color);
      if(k%3===row||cheer||g.chain>7&&k%2===0){
        const d=k%2?1:-1,hand=y-5-floor(hit*(4+row*3));
        line(c,x+d*3,y+5,x+d*6,hand,fill,3);
        box(c,x+d*6-1,hand-2,3,4,fill);
        if(k%4===0)box(c,x+d*6,hand-7,1,6,color);
      }
    }
  }
  function backdrop(g,c,t){
    const i=g.act<0?0:min(5,g.act+1),accent=skies[i][6];
    if(!scenes[i])scenes[i]=skyline(i);
    c.drawImage(scenes[i],0,0);
    const volume=level(t),impact=(1-t%1)**3;
    // Coloured window reflections in the water.
    for(let n=0;n<24;n++){
      const x=(23*n+6*t)%320,y=151+n%9;
      box(c,x,y,3+n%5,1,n%2?accent+'4e':paper+'30');
    }
    if(i===5){
      const k=clamp((g.beat-144)/1.4);
      for(let j=-4;j<=4;j++){
        const x=160+j*52+28*cos(j+t*.16);
        poly(c,[[160,143],[x-13,19],[x+13,19]],k>.45?'#ffe89933':'#ffe89918');
      }
    }
    // The roof arrays flex to the level of the master, while their
    // indicator lamp accents stay on the kick.
    for(const d of [-1,1])for(let k=0;k<3;k++){
      const x=160+d*(152-k*2),y=82+k*22,r=2+round(impact*2+volume);
      disc(c,x,y,r,ink);loop(c,x,y,r,accent+'9f');disc(c,x,y,2,accent);
      if(impact>.06)glow(c,x,y,10,accent,impact*.55);
    }
    for(let j=0;j<12;j++){
      const x=17+(j*79)%282,y=28+(j*47)%118;
      if(sin(t*.81+3*j)>.72)glint(c,x,y,2,accent);
    }
    for(const d of [-1,1]){
      for(let j=0;j<2;j++){
        const x=160+d*(130-j*16),u=160+d*(38+round(80*sin(t*.28+j*2+d)));
        poly(c,[[x-3,19],[x+3,19],[u+30,174],[u-30,174]],accent+(j?'1b':'26'));
        box(c,x-6,19,12,5,ink);box(c,x-4,23,8,2,accent);
        glow(c,x,25,17,accent,.58);
      }
    }
    audience(g,c,t,accent);
  }

  // Give the descending hand priority over simultaneous record hits.
  // Only the presentation changes. Both still count on the same tick.
  function striking(g){
    return g.attacks.some(e=>e.kind==='slam'&&g.beat>e.at-.62&&g.beat<e.at+.46);
  }
  // The rival is a live sampler. Separate joints let a hand cue the next
  // entrance while the head and both shoulder plates react to a return.
  function recoil(g,delay=0){
    if(!g.hit||Studio.motion.matches)return 0;
    const age=g.beat-g.hit.at-delay;
    if(age<0||age>.61)return 0;
    // The head trails the breastplate, hits a stop, then overshoots.
    const a=age<.09?ease((age+.016)/.106):age<.18?1:
      age<.4?1-1.35*ease((age-.18)/.22):-.35*(1-ease((age-.4)/.21));
    return a*g.hit.dir*(g.hit.strong?1:.76)*(g.hit.muted?.26:1);
  }
  function speaker(g){
    const still=Studio.motion.matches,t=still?0:g.beat;
    const kick=recoil(g);
    const wind=g.act===5&&active(g)<0?sin(PI*clamp((t-144)/4)):0;
    const swing=g.act===1?19:g.act===2?13:g.act===4?16:9;
    const x=160+round(swing*sin(t*.34)+5*kick);
    const y=78+round(2*cos(t*PI)-abs(kick)+wind*5);
    return [x,y];
  }
  function vinyl(c,x,y,r,color,a){
    disc(c,x,y,r+1,ink);disc(c,x,y,r,'#503567');
    disc(c,x,y,r-1,'#171332');
    if(r>7)loop(c,x,y,r-3,'#30284d');
    for(const s of [-1,1]){
      const v=r*.5;
      line(c,x+s*v*cos(a),y+s*v*sin(a),x+s*(r-1)*cos(a),y+s*(r-1)*sin(a),'#9888bc',2);
    }
    disc(c,x,y,max(2,r*.38),color);disc(c,x,y,1,ink);
  }
  function armPose(g,d,t,x,y){
    const b=g.beat;
    let u=x+d*51,v=y-4,cue=0,mode='mix',slam=false,age=-3,press=0,stretch=0;
    // A wrist makes a small arc above the deck before striking a pad.
    const scratch=t*PI+d*1.65;
    const phase=(t+(d<0?0:1))%2;
    const push=1-ease(phase/.42)+ease((phase-1.73)/.27);
    u+=round(9*cos(scratch)+d*sin(2*scratch)*4);
    v=round(67+push*15+3*cos(scratch));
    const jerk=recoil(g,.064);
    u+=round(4*jerk);v+=round(6*d*jerk);
    for(const e of g.attacks){
      if(-e.d!==d)continue;
      age=b-e.at;mode=e.kind;slam=mode==='slam';
      const lift=ease((age+2)/1.2)*(1-ease(slam?(age-.38)/.6:(age-.21)/.76));
      cue=lift;
      const aim=column(e)?e.lanes[0].x:160+d*107;
      const rise=slam?v-44:22;
      u+=(aim-u)*lift;
      v-=lift*rise;
      if(slam){
        if(Studio.motion.matches){
          const hit=ease((age+.32)/.32)*(1-ease((age-.23)/.58));
          v+=(183-v)*hit;
        }else{
          // The knuckles meet the deck on the downbeat. The plate
          // buckles while the arm bunches, then springs free.
          const drop=clamp((age+.36)/.36);
          const lift=clamp((age-.38)/.36);
          press=ease(age/.096)*(1-ease((age-.32)/.12));
          stretch=sin(PI*drop)+sin(PI*lift);
          v+=round((183-v)*drop*drop*(1-lift)**2+7*press
            -10*sin(PI*lift)+11*sin(PI*clamp((age-.74)/.26)));
        }
      }else if(!column(e))v+=10*ease((age+.3)/.3)*(1-ease(age/.7));
      break;
    }
    if(g.act===5&&active(g)<0){
      const rise=ease((b-144)/1.5);
      u=x+d*(61+round(rise*15));v-=29*rise;
      mode='salute';
    }
    return {x:round(u),y:round(v),d,mode,cue,slam,push,age,press,stretch};
  }
  function cable(c,x,y,h){
    const d=h.d,knotX=x+32*d+(h.x-x)*.46,knotY=max(y,h.y)+16;
    let l=x,v=y;
    for(let j=1;j<=12;j++){
      const u=j/12,z=1-u;
      const a=round(x*z*z+2*knotX*z*u+h.x*u*u);
      const b=round(y*z*z+2*knotY*z*u+h.y*u*u);
      line(c,l,v,a,b,ink,7);
      line(c,l,v-1,a,b-1,j%2?'#704875':'#473059',4);
      line(c,l,v-2,a,b-2,j%2?'#c1768a':'#79526f');
      if(h.slam&&h.cue>.85)line(c,l-1,v,a-1,b,j%2?'#ffb244':'#ce553d');
      if(j===4||j===9){
        disc(c,a,b,5,ink);disc(c,a,b,4,'#7f4b70');
        disc(c,a,b,3,'#281f43');disc(c,a,b,1,h.cue>.56?red:'#ffbf75');
        box(c,a-2,b-3,3,1,'#edaa7d');
      }
      l=a;v=b;
    }
  }
  // Rasterise hinged parts at native scale before turning or stretching
  // them. The one-pixel edges stay sharp all the way through a recoil.
  const pieces={};
  function part(name,w,h){
    let c=pieces[name];
    if(!c){
      const pad=document.createElement('canvas');pad.width=w;pad.height=h;
      c=pieces[name]=pad.getContext('2d');
    }
    c.clearRect(0,0,w,h);return c;
  }
  function glove(view,h,color){
    const {x,y,d,mode,cue}=h;
    const light=cue>.45?red:color;
    const punch=mode==='slam';
    const hot=punch&&h.age>-.81&&h.age<.54;
    const shade=punch?'#95333b':'#442e57',tone=punch?'#df6239':'#b96559',rim=punch?'#ffb344':'#ffcf84';
    const c=part('glove',44,44);
    c.save();c.translate(22,22);
    if(punch){
      // A hot leading edge makes the four impact plates read as a
      // single hammer even against the deck and the warning stripe.
      bevel(c,-17,-10,36,27,6,ink);
      bevel(c,-14,-18,29,15,4,ink);
      bevel(c,-16,-9,34,26,6,ink);bevel(c,-14,-7,29,21,5,shade);
      bevel(c,-13,-17,27,14,4,ink);bevel(c,-11,-15,23,10,3,tone);
      box(c,-10,-14,20,2,hot?paper:rim);box(c,-10,-10,20,3,ink);
      for(const s of [-1,1]){
        box(c,s*11-1,-12,2,5,rim);
        box(c,s*14-1,-6,2,8,hot?gold:rim);
        box(c,s*10-1,-5,2,6,ink);
        box(c,s*7-1,-6,2,6,tone);
      }
      line(c,-4,-6,0,-3,gold,2);line(c,4,-6,0,-3,gold,2);
      for(let j=0;j<3;j++)box(c,-8+j*7,-10,4,2,light);
      for(let j=0;j<4;j++){
        const u=-15+8*j,v=abs(j-1.5)>1?0:2;
        bevel(c,u,v,9,15,2,ink);bevel(c,u+1,v+1,7,12,2,tone);
        box(c,u+1,v+4,7,5,shade);box(c,u+2,v+2,5,2,rim);
        box(c,u+1,v+8,7,4,hot?gold:rim);
        box(c,u+2,v+9,5,3,hot?white:paper);
        box(c,u+2,v+12,5,1,hot?gold:red);
        box(c,u+1,v+4,1,6,rim);
      }
      bevel(c,-18,-3,10,13,3,ink);bevel(c,-17,-2,8,10,2,tone);
      box(c,-16,0,6,2,rim);box(c,-17,2,2,5,hot?paper:gold);
      if(hot){
        line(c,-15,11,-11,15,gold,2);
        line(c,-11,15,12,15,gold,2);
        line(c,12,15,16,11,gold,2);
        box(c,-11,15,24,1,white);
      }
    }else{
      bevel(c,-10,-7,22,16,4,ink);bevel(c,-8,-5,18,11,3,tone);
      box(c,-5,-5,12,3,rim);box(c,0,-2,10,6,shade);
      box(c,-5,-5,9,1,paper);
      bevel(c,7,-8,11,14,3,ink);bevel(c,9,-6,7,10,2,shade);
      box(c,11,-5,2,8,light);
      for(let j=0;j<3;j++){
        const u=-10+j*6,v=mode==='mix'?(j===0?8+round(3*h.push):j===1?8:6):7;
        const start=v<0?v:0;
        bevel(c,u,start,7,abs(v)+3,2,ink);
        bevel(c,u+1,start+1,5,abs(v),1,j===1?rim:tone);
        box(c,u+1,start+2,5,2,rim);
        box(c,u+2,start+4,3,2,shade);box(c,u+2,start+abs(v),3,1,gold);
      }
      if(mode==='salute'){
        for(const s of [-1,1]){
          line(c,-3+s*2,-4,-3+s*7,-16,ink,7);
          line(c,-3+s*2,-4,-3+s*7,-16,rim,5);
          line(c,-3+s*2,-4,-3+s*4,-10,tone,4);
          box(c,-3+s*7-1,-18,3,2,paper);
        }
      }
      bevel(c,-14,-4,8,9,2,ink);bevel(c,-13,-3,6,7,2,rim);
      if(cue>.5){
        glow(c,-9,8,15,light,.5);
        gem(c,-10,9,5,ink);gem(c,-10,9,3,light);gem(c,-10,9,1,paper);
      }
    }
    c.restore();
    if(hot){
      glow(view,x,y+11,29,'#ff8024',.69);
      if(!Studio.motion.matches&&h.age>-.36&&h.age<0){
        const trail=round(5+36*clamp((h.age+.36)/.36));
        for(const s of [-1,1]){
          box(view,x+14*s-2,y-trail,4,trail,'#ffa03680');
          box(view,x+14*s,y-trail,1,trail,gold);
        }
      }
    }
    view.save();view.translate(x,y);view.scale(d,1);
    if(punch&&(h.press||h.stretch)){
      // Anchor the bottom of the fist against the sprung plate.
      view.translate(0,17);view.scale(1+.31*h.press-.045*h.stretch,1-.34*h.press+.31*h.stretch);
      view.translate(0,-17);
    }
    view.drawImage(c.canvas,-22,-22);view.restore();
  }
  function helmet(g,view,x,y,t,color){
    const bow=g.act===5&&active(g)<0;
    const kick=recoil(g,.035),hit=abs(kick);
    const nod=round((1-t%1)**3*3+sin(t*PI/2)*1.5+4*hit+(bow?5:0));
    const c=part('helmet',64,54);
    c.save();c.translate(32,27);
    const metal='#693e68',under='#31254b',rim='#c57979',brass='#ffbd77';
    // Double-arched headphones and a short pointed cowl.
    for(const [r,hue] of [[24,ink],[22,metal],[20,under],[18,ink]]){
      for(let k=-r;k<=r;k++){
        const dy=round(sqrt(r*r-k*k));
        box(c,k,-dy,1,dy+2,hue);
      }
    }
    for(let i=-16;i<=16;i++){
      const top=-18+floor(i*i/58);
      box(c,i,top,1,25-top,under);
      box(c,i,top,1,2,i<4?rim:metal);
    }
    bevel(c,-20,-9,41,28,7,ink);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);
      // Copper ear cup, outer teeth and luminous level strip.
      bevel(c,16,-9,13,23,4,ink);bevel(c,18,-7,9,19,3,metal);
      box(c,19,-5,2,15,rim);box(c,21,-6,3,16,under);
      box(c,24,-5,2,11,color);box(c,23,-6,2,3,brass);
      box(c,27,-1,3,7,ink);box(c,27,0,1,4,metal);
      for(let j=0;j<3;j++)box(c,18,1+j*3,4,1,ink);
      // Cheek guard.
      line(c,15,8,8,17,metal,3);line(c,15,8,9,14,rim);
      c.restore();
    }
    bevel(c,-16,-7,33,16,5,'#4c3055');
    bevel(c,-15,-6,31,14,4,'#090922');
    bevel(c,-11,-12,23,5,2,ink);
    box(c,-9,-11,18,1,metal);box(c,-4,-15,9,2,metal);
    gem(c,0,-11,4,ink);gem(c,0,-11,2,color);box(c,0,-12,1,2,paper);
    const blink=t>0&&t%7>.1&&t%7<.25;
    for(const d of [-1,1]){
      // The eyelids narrow before a cast. On the last chord the rival
      // closes both eyes and bows.
      const gaze=round(clamp((g.player.pos.x-149)/55,-2,2));
      const ex=d*8+gaze;
      if(bow){
        line(c,ex-3,2,ex,0,gold,2);line(c,ex,0,ex+3,2,gold,2);
      }else if(blink||hit>.73)box(c,ex-3,2,7,1,paper);
      else{
        line(c,ex-3*d,2,ex+4*d,-1,color,3);
        line(c,ex-3*d,2,ex+2*d,0,paper);
        box(c,ex,1,2,3,paper);
      }
    }
    bevel(c,-10,8,21,11,3,ink);
    for(let k=-2;k<=2;k++){
      const a=round((1.1+.78*cos(k*2+t*PI))*3);
      box(c,k*3-1,12-a/2,2,a,k===0?paper:color);
    }
    box(c,-4,18,9,1,metal);
    c.restore();
    view.save();view.translate(x+round(2*sin(t*.77)+kick*9),y+nod);
    view.rotate(kick*.22);
    view.drawImage(c.canvas,-32,-27);view.restore();
  }
  function consoleDeck(g,c,x,y,t,color){
    // Four sample pads stay where the rival put them. Empty pads retain
    // their color as a rim when a record flies back to the player.
    bevel(c,92,86,137,23,6,ink);bevel(c,94,87,133,18,5,'#744462');
    bevel(c,96,89,129,13,4,'#211735');box(c,99,87,122,1,'#ffb76f');
    for(const d of [-1,1]){
      const u=160+52*d;
      vinyl(c,u,95,9,color,d*PI*t*.45);
      line(c,u+5*d,87,u+4*d,94,paper,2);
      line(c,u+4*d,94,u+d,96,paper);
      for(let k=0;k<6;k++){
        const h=1+round((3.5+level(t+k*.17)*2.5)*abs(sin(t*1.76+k*2)));
        const a=160+(32+k*2)*d;
        box(c,a,100-h,1,h,color);
      }
    }
    for(let k=0;k<4;k++){
      const u=134+k*14,hue=colors[k],empty=g.samples[k]===need[k]||g.beat<4.2+k;
      bevel(c,u,92,11,9,2,ink);bevel(c,u+1,93,9,6,1,hue);
      if(empty)box(c,u+2,94,7,4,ink);
      else box(c,u+1,94,9,4,target(g)===k?hue:'#493254');
      if(target(g)===k)box(c,u+1,92,9,2,paper);
    }
    for(let k=0;k<31;k++)box(c,100+4*k,104,3,1,k%4===floor(t)%4?color:'#503153');
    // The exact return point doubles as the vibrating bass driver.
    const r=9+round((1-t%1)**3*2+level(t));
    disc(c,x,y,r+3,ink);disc(c,x,y,r+1,'#ab626f');disc(c,x,y,r,ink);
    loop(c,x,y,r-2,color);
    gem(c,x,y,5,color);gem(c,x,y,2,white);
  }
  function regalia(g,c,x,y,t){
    // Each record changes the shape of the sampler. During the encore,
    // recovered instruments return in eight-beat phrases.
    const i=g.act===4?solo(g):g.act;
    if(i<0||i>3)return;
    const hue=colors[i],beat=(1-t%1)**3;
    for(const d of [-1,1]){
      c.save();c.translate(x,y);c.scale(d,1);
      if(i===0){
        for(let j=0;j<2;j++){
          const u=25+j*11,v=-37+5*j;
          for(let k=0;k<3;k++){
            const a=(k+t*.8)%3;
            disc(c,u+3+a*2,v-a*7,3+a,'#ffc18829');
          }
          box(c,u,v,9,23,ink);box(c,u+2,v+2,5,21,'#733c51');
          box(c,u+2,v+1,2,19,'#d3775d');
          box(c,u-1,v,11,5,ink);box(c,u,v+1,9,2,hue);
        }
      }else if(i===1){
        for(let j=0;j<3;j++){
          const u=34+j*10,v=-39+j*5+round(3*sin(t*1.4+j*.86));
          const h=19-j*3;
          poly(c,[[u,v-5],[u+6,v+4],[u+1,v+h],[u-6,v+8]],ink);
          poly(c,[[u,v-2],[u+4,v+4],[u,v+h-2],[u-4,v+8]],'#4c7ab1');
          line(c,u,v-2,u-3,v+8,hue);
          line(c,u-2,v+6,u+2,v+3,paper);
        }
      }else if(i===2){
        const u=38,v=-30+round(beat*2);
        line(c,u-8,v+12,u,v+5,ink,8);
        disc(c,u,v,10,ink);disc(c,u,v,8,'#773764');
        disc(c,u,v,6,ink);disc(c,u,v,4,hue);disc(c,u,v,2,white);
        line(c,u+1,v-6,u+5,v-3,'#f6a275',2);
        if(g.attacks.some(e=>column(e))){
          glow(c,u,v,15,hue,.74);
          glint(c,u,v,5+round(beat*3),white);
        }
      }else{
        for(let j=0;j<3;j++){
          const u=58+9*j,v=-43+j*10+round(beat*3);
          poly(c,[[20,-25],[u,v],[u-13,v+17],[23,-9]],ink);
          line(c,24,-23,u-5,v+3,'#64418e',2);
          line(c,36,-22,u-8,v+5,'#a67adb');
          box(c,u-8,v+4,3,2,hue);
        }
      }
      c.restore();
    }
  }
  function rival(g,c,t){
    const [x,y]=speaker(g),color=g.color;
    const shrug=recoil(g,.012);
    const off=Studio.motion.matches?0:round(76*(1-ease(g.beat/3.7)));
    c.save();c.translate(0,-off);
    const arms=[-1,1].map(d=>armPose(g,d,t,x,y));
    // The arm pulls on the near shoulder, then the grounded fist
    // sends a second impulse back up the cable into the head and cape.
    const hammer=arms.find(h=>h.slam);
    const weight=delay=>{
      if(!hammer||Studio.motion.matches)return 0;
      const a=hammer.age-delay;
      return -.38*sin(PI*clamp((a+.5)/.46))
        +ease((a+.07)/.18)*(1-ease((a-.17)/.17))
        -.62*sin(PI*clamp((a-.3)/.31))+.15*sin(PI*clamp((a-.61)/.22));
    };
    const load=weight(0),tilt=hammer?load*hammer.d:0;
    const shoulder=d=>round(8*shrug*d+5*load+9*tilt*d);
    for(const h of arms)cable(c,x+27*h.d+round(5*shrug),y-10+shoulder(h.d),h);
    regalia(g,c,x,y,t);
    // Silk cape and brass shoulder plates.
    for(const d of [-1,1]){
      c.save();c.translate(x+round(6*shrug+4*tilt),y+shoulder(d));c.scale(d,1);
      const k=round(4*sin(t*.96+d)-6*d*shrug-4*tilt*d);
      poly(c,[[6,-24],[33,-21],[62,9+k],[89,13+k],[71,19+k],[42,14],[16,21],[5,1]],ink);
      poly(c,[[24,-17],[64,10+k],[47,8],[54,13],[21,2]],'#432650');
      line(c,36,-12,62,8+k,'#8b4670',2);line(c,63,8+k,77,11+k,'#8b4670');
      bevel(c,13,-22,27,23,5,ink);bevel(c,15,-20,23,18,4,'#734266');
      bevel(c,15,-16,23,13,3,'#31204a');box(c,19,-20,15,2,'#ec9e73');
      if(hammer&&hammer.d===d){
        // Keep a lit seam visible as the plate plunges behind the deck.
        line(c,31,-20,38,-20,gold,2);line(c,38,-20,43,-15,gold,2);
        box(c,40,-14,4,10,ink);box(c,40,-13,2,8,'#d6734f');
        box(c,33,-18,5,3,'#c66841');box(c,34,-20,3,1,white);
      }
      for(let j=0;j<3;j++)box(c,22+j*4,-13,2,7,j===floor(t)%3?paper:color);
      c.restore();
    }
    bevel(c,x-24,y-22,49,35,7,ink);bevel(c,x-18,y-18,37,28,5,'#4d3151');
    helmet(g,c,x+round(5*tilt),y-32+round(7*weight(.075)),t,color);
    consoleDeck(g,c,x,y,t,color);
    if(striking(g))disc(c,x,y,15,'#17112bb2');
    for(const h of arms)if(!h.slam)glove(c,h,color);
    c.restore();
    return arms;
  }

  function theft(g,c,t){
    const b=g.beat;
    if(b>8||b<.7||Studio.motion.matches)return;
    // All four records leave their sleeves and drop onto the rival's
    // deck, one per kick. Each later reclaim reverses this journey.
    for(let k=0;k<4;k++){
      const start=1+k*.26,land=4.2+k;
      if(b<start||b>land+.46)continue;
      const scale=ease((b-start)/.5),z=ease((b-land+1.23)/1.23);
      const x=160+(k-1.5)*(64-50*z),y=round(153-32*scale-26*z+5*sin(t*PI+k));
      if(z<1){
        const v=round(scale*(11-6*z));
        glow(c,x,y,21,colors[k],.9);
        loop(c,x,y,v+2,colors[k]);vinyl(c,x,y,v,colors[k],t*3+k*.7);
        glint(c,x+v-2,y-v+3,3,paper);
      }else glint(c,x,96,7*(1-(b-land)/.46),colors[k]);
    }
  }

  function stage(g,c,t){
    const accent=g.color;
    for(const [x,y,w] of platforms){
      const center=y===112,glowColor=center?gold:teal;
      bevel(c,x+5,y+2,w-10,center?9:13,3,ink);
      bevel(c,x,y,w,10,3,ink);
      box(c,x+1,y,w-2,1,paper);box(c,x+2,y+1,w-4,2,glowColor);
      box(c,x+2,y+3,w-4,1,center?'#c77552':'#3f838a');
      if(center){
        for(const d of [-1,1])for(let j=0;j<4;j++){
          const u=160+d*(4+j*6);
          box(c,u-2,y+5,4,2,abs(3-j)===floor(t)%4?paper:gold);
        }
        for(const v of [x+4,x+w-7])box(c,v,y+6,3,2,'#7e536d');
      }else{
        box(c,x+9,y+10,w-18,2,'#53365f');
        for(let k=0;k<13;k++){
          const h=1+round(3*abs(sin(t*2+k*.8)));
          box(c,x+11+4*k,y+9-h,2,h,k%3===0?glowColor:'#697aa3');
        }
        for(const u of [x+6,x+w-7]){
          disc(c,u,y+7,3,'#9c6275');disc(c,u,y+7,2,ink);
          box(c,u,y+6,1,2,paper);
        }
      }
    }
    box(c,0,200,320,19,ink);
    box(c,0,200,320,2,'#bf765d');box(c,0,200,320,1,paper);
    box(c,0,203,320,2,'#643451');
    for(let k=0;k<20;k++){
      const x=16*k,h=1+round(4*abs(sin(t*1.2+k)));
      box(c,x,204,14,1,'#ad5974');
      box(c,x+1,207,12,6,'#3e2850');box(c,x+2,208,10,4,ink);
      box(c,x+3,212-h,8,h,k%4===floor(t)%4?accent:'#744460');
    }
  }

  function floorImpact(g,c,arms){
    if(Studio.motion.matches)return;
    for(const h of arms){
      if(!h.slam||h.age<-.25||h.age>.94)continue;
      const {x,y,age,press}=h;
      if(age<0){
        for(const d of [-1,1])for(let j=0;j<3;j++){
          const u=x+d*(8+5*j);
          box(c,u,y-14-j*5,2,12+j*6,colors[3]+'ac');
        }
        continue;
      }
      const bounce=sin(PI*clamp((age-.41)/.215));
      const sag=7*press-3*bounce;
      if(abs(sag)>.25)for(let i=-45;i<=45;i++){
        const j=round(sag*clamp((45-abs(i))/22));
        if(!j)continue;
        const u=x+i;
        box(c,u,196,1,17,ink);
        box(c,u,200+j,1,3,'#c06958');
        box(c,u,200+j,1,1,paper);
        box(c,u,204+j,1,2,'#763455');
        if(abs(i)%8===2)box(c,u,201+j,1,2,ink);
      }
      // Copper chips and two low impact fans. Only the travelling red
      // notes are dangerous after the blow.
      const z=clamp(age/.88),r=10+37*(1-(1-z)**3);
      for(const d of [-1,1]){
        if(age<.43){
          const f=1-age/.43;
          const edge=x+d*(24+42*(1-f*f));
          // Two low crescents frame the contact under the travelling notes.
          const rise=round(27*sin(PI*(1-f))**.65);
          const tip=x+d*(33+20*(1-f));
          poly(c,[[x+d*16,200],[tip,198-rise],[tip-5*d,199-rise/2],[edge,199-5*f],[x+d*28,199]],'#ec6837');
          line(c,x+d*18,200,tip,198-rise,gold,3);
          line(c,x+d*18,200,tip-d*3,199-rise,white);
          poly(c,[[x+d*11,199],[edge,199-12*f],[x+d*24,199],[edge+d*7,200]],'#ffac38');
          line(c,x+d*14,199,edge,199-8*f,white,2);
          line(c,x+d*15,198,x+d*29,198-21*f,gold,2);
          glow(c,x+d*18,196,18*f,'#ffb439',.85);
        }
        for(let j=0;j<7;j++){
          const u=round(x+d*(14+z*(13+7*j)));
          const v=round(199-sin(PI*z)*(12+(j*17)%24));
          const size=j%3===0?4:2;
          if(z<.84){
            box(c,u-1,v-1,size+2,size+2,ink);
            box(c,u,v,size,size,j%3===0?'#c57870':gold);
            box(c,u,v,size,1,white);
          }
          if(j<3&&z<.7){
            const a=x+d*(r+j*7);
            disc(c,a,198,4-j,'#89647d');
            box(c,a-3,195+j,5,1,paper);
          }
        }
      }
    }
  }

  // Red means dangerous. A thin lane tracks the countdown, then becomes
  // solid only for the half beat during which it can deal damage.
  function lanes(g,c,t){
    for(const e of g.attacks){
      const age=g.beat-e.at,a=clamp((age+2)/2),d=e.d;
      if(column(e)){
        for(const lane of e.lanes){
          const x=lane.x,slam=e.kind==='slam',r=slam?17:10;
          if(age<0){
            const w=round(a*2*r);
            box(c,x-r,20,r*2,180,'#f72b2e38');
            for(const s of [-1,1])box(c,x+s*r,20,1,180,'#f06b6dd1');
            box(c,x-r,198,r*2,2,'#51254a');box(c,x-r,198,w,2,gold);
            for(let n=0;n<8;n++){
              const y=26+n*22+round(16*(t%1));
              for(const s of [-1,1])line(c,x+s*5,y,x,y+3,'#ff847ba1',2);
            }
            const cue=slam?x+(x<160?28:-28):x;
            bevel(c,cue-10,20,21,14,3,ink);bevel(c,cue-9,21,19,12,3,red);
            box(c,cue-1,23,3,5,paper);box(c,cue-1,29,3,2,paper);
          }else if(age<.75&&!slam&&!lane.spent){
            const power=clamp((.75-age)/.24),r=round(10*power);
            box(c,x-r-3,20,2*r+6,180,'#ff54296e');
            box(c,x-r,20,r*2,180,red);
            box(c,x-r+2,20,max(1,2*r-4),180,'#ffac45');
            box(c,x-r/2,20,r,180,white);
            glow(c,x,194,31,'#ff6828');
            for(let k=0;k<10;k++){
              const u=round((k*29+25*t)%153);
              box(c,x+(k%2?1:-1)*(r+3+k%4),29+u,1,7,paper);
            }
          }
        }
      }else if(age<0){
        const x=d===1?9:311,y=e.y;
        bevel(c,x-9,y-9,18,18,3,ink);box(c,x-7,y+6,round(a*14),2,red);
        for(let j=0;j<2;j++){
          const u=x+d*(5*j-4);
          line(c,u,y-4,u+d*4,y,j?paper:red,2);
          line(c,u,y+4,u+d*4,y,j?paper:red,2);
        }
        if(e.kind==='fan'){
          for(const k of [-1,1])line(c,x+d*5,y+k*6,x+d*12,y+k*10,'#ff8868',2);
        }
      }
    }
  }
  function threats(g,c,t){
    for(const q of g.notes){
      const x=round(q.x),y=round(q.y),age=g.beat-q.at;
      const d=sign(q.dx)*(q.bounce&&(q.x0+q.dx*age<0||q.x0+q.dx*age>320)?-1:1);
      const shade=q.kind==='mirror'?teal:q.kind==='wave'?colors[3]:'#ffb350';
      if(!Studio.motion.matches){
        for(let i=3;i>0;i--)disc(c,x-d*(4+i*4),y+sin(t*11+i)*2,4-i,shade+'a1');
      }
      if(q.kind==='wave'){
        for(let j=0;j<4;j++){
          const u=x-d*j*4,h=15-j*3;
          box(c,u-2,200-h,4,h,colors[3]);box(c,u-2,200-h,4,2,paper);
        }
      }
      glow(c,x,y,11,'#ee3d38',.6);
      if(q.kind==='mirror'){
        gem(c,x,y,10,ink);gem(c,x,y,9,shade);
        gem(c,x,y,7,red);gem(c,x,y,4,'#ff9752');
        line(c,x-d*2,y-3,x+d,y,paper,2);line(c,x-d*2,y+3,x+d,y,paper,2);
      }else{
        disc(c,x,y,8,ink);disc(c,x,y,7,red);disc(c,x,y,5,'#ff9641');
        disc(c,x,y,3,'#ffe6af');box(c,x-3,y-4,3,2,white);
        box(c,x+2,y+3,3,1,'#f65023');
      }
    }
  }
  function outgoing(g,c,t){
    const [u,v]=speaker(g);
    for(const q of g.shots){
      const z=clamp((g.beat-q.at)/q.duration);
      if(g.beat<q.at)continue;
      if(q.beam){
        line(c,q.x,q.y,u,v,ink,9);line(c,q.x,q.y,u,v,q.color,7);
        line(c,q.x,q.y,u,v,paper,3);
        if(!striking(g))glint(c,u,v,10,white);continue;
      }
      const path=a=>recordPoint(g,q,a);
      const [x,y]=path(z);
      if(!Studio.motion.matches){
        let px=x,py=y;
        for(let j=1;j<=6;j++){
          const [a,b]=path(z-.067*j);
          line(c,px,py,a,b,q.color+(j<3?'da':'75'),7-j);
          if(j<4)line(c,px,py,a,b,paper,2);
          px=a;py=b;
        }
      }
      const r=q.echo?4:q.special?9:q.precise||q.reflect?7:5;
      glow(c,x,y,r+8,q.color,.65);
      disc(c,x,y,r+1,white);vinyl(c,x,y,r-1,q.color,t*9);
      glint(c,x+q.dir*(r-1),y-r+2,q.special?5:2,white);
    }
    if(g.guardUntil>g.beat){
      const x=g.player.pos.x+11,y=g.player.pos.y+14;
      for(let i=0;i<6;i++){
        const a=i*PI/3+t*.8;
        const point=f=>[x+23*cos(a+f),y+23*sin(a+f)];
        line(c,...point(.06),...point(.97),colors[3],2);
        line(c,...point(.1),...point(.9),paper);
      }
    }
    if(g.pulse){
      const pulse=g.pulse,f=clamp((g.beat-pulse.at)/.67),r=round(f*93);
      c.save();c.globalAlpha=clamp(1.6-1.7*f);
      if(Studio.motion.matches)loop(c,pulse.x,pulse.y,22,gold);
      else{
        loop(c,pulse.x,pulse.y,r,gold,2);loop(c,pulse.x,pulse.y,r-4,paper);
        for(let i=0;i<12;i++)glint(c,pulse.x+r*cos(i*PI/6),pulse.y+r*sin(i*PI/6),2,paper);
      }
      c.restore();
    }
  }
  function flashes(g,c,t){
    const dim=striking(g);
    for(const f of g.flashes){
      const z=clamp((g.beat-f.at)/.86),{x,y,r,color,kind}=f;
      if(dim&&f.core){
        if(z<.38)loop(c,x,y,9,color+'85');
        continue;
      }
      if(Studio.motion.matches){
        if(z<.4)glint(c,x,y,5,color);
        continue;
      }
      if(z<.32){
        const u=round(r*(1-z/.32));
        glow(c,x,y,r*1.55,color,.76);
        for(let k=0;k<8;k++){
          const a=k*PI/4+(k%2 ? .24 : 0),v=u*(k%2 ? .78 : 1.12);
          line(c,x,y,x+v*cos(a),y+v*sin(a),color,3);
          line(c,x,y,x+v*cos(a),y+v*sin(a),white);
        }
        disc(c,x,y,u*.38,white);
      }
      const m=kind==='capture'?18:kind==='slam'?12:7;
      for(let k=0;k<m;k++){
        const a=PI*2*k/m+.52,v=r*(1+(k%3)*.27);
        const s=v*(1-(1-z)**3),dx=s*cos(a),dy=s*sin(a);
        const u=x+dx,w=y+(kind==='slam'?-abs(dy)*1.7:dy)+24*z*z;
        if(z<.6)line(c,u,w,u+cos(a)*5*(1-z),w+sin(a)*5*(1-z),k%2?color:paper,2);
        if(z<.86)glint(c,u,w,round(2*(1-z)),k%2?gold:color);
      }
      if(kind==='capture'||kind==='reflect'){
        c.save();c.globalAlpha=clamp(1-z);
        loop(c,x,y,round(r*1.5*(1-(1-z)**2)),color,2);
        c.restore();
      }
    }
    if(g.reclaim){
      const {at,x,y,i}=g.reclaim,z=clamp((g.beat-at)/2.2);
      if(z<1){
        const n=ease(z),u=x+(121+26*i-x)*n,v=y+(21-y)*n;
        const q=Studio.motion.matches?u:u+sin(z*PI)*(i<2?-47:47);
        glow(c,q,v,22,colors[i]);vinyl(c,q,v,11-6*n,colors[i],t*4);
        glint(c,q+7,v-6,3,paper);
      }
    }
  }

  // A private copy of the running and jumping cels gives the throw a
  // raised forearm and a visible release, without modifying the atlas
  // shared with the rest of the game.
  function throwSheet(p){
    const base=p.animSheet,source=base.image,s=ig.system.scale;
    const sheet=Object.create(base),image=Object.create(source);
    const frames=[
      // body, sleeve, elbow, fingers, optional bent wrist
      [58,17,24,24,21,27,13],[58,17,24,23,18,24,9],
      [32,19,18,25,15,27,9],[32,19,18,25,13,26,5],
      [54,20,21,25,18,27,11],[54,20,21,25,15,25,7],
      [39,18,21,22,24,23,18,1],[32,19,18,23,21,25,16,1],
      [58,17,24,21,28,23,21,1],[32,19,18,21,22,24,18,1]
    ];
    const view=document.createElement('canvas');
    view.width=frames.length*32*s;view.height=40*s;
    const c=view.getContext('2d');c.imageSmoothingEnabled=false;
    const dark='#050505',skin='#855b02';
    const limb=(x,y,u,v,r,col)=>{
      for(let k=0;k<=9;k++)disc(c,x+(u-x)*k/9,y+(v-y)*k/9,r,col);
    };
    for(let j=0;j<frames.length;j++){
      const [tile,x,y,u,v,h,k,bent]=frames[j];
      c.save();c.scale(s,s);c.translate(j*32,0);
      const sx=tile%10*32*s,sy=floor(tile/10)*40*s;
      c.drawImage(source.data,sx,sy,32*s,40*s,0,0,32,40);
      c.clearRect(x+2,y-4,30-x,9);
      for(const edge of [1,0]){
        const col=edge?dark:skin;
        limb(x,y,u,v,2+edge,col);limb(u,v,h,k,1+edge,col);
        disc(c,h,k,3+edge,col);
      }
      disc(c,x,y,2,'#5b5b5b');
      c.drawImage(source.data,sx,sy,(x+2)*s,40*s,0,0,x+2,40);
      box(c,h-2,k-2,4,1,'#b77904');
      box(c,h-2,k,2,2,'#603709');
      if(!bent){
        box(c,h-1,k-3,2,1,'#d79313');
        box(c,h+1,k-1,1,2,'#bc7e0e');
        box(c,h-2,k+2,2,1,'#462b0b');
      }
      c.restore();
    }
    image.width=32*frames.length;image.height=40;image.data=view;
    image.path=source.path+'#homecoming';sheet.image=image;
    return sheet;
  }
  function player(g,c){
    const p=g.player;
    if(p._killed)return;
    const move=!Studio.motion.matches;
    const s=g.swing,z=s?(g.beat-s.at)*.6:2;
    const strike=z<.229&&p.dashTime<=0&&p.hurtTime<=0;
    const celebrate=g.act===5&&active(g)<0;
    const alt=strike||celebrate;
    const pose=alt?Object.create(p):p;
    c.save();
    if(alt){
      const dir=celebrate?(p.flip?-1:1):s.dir,scale=ig.system.scale;
      pose.currentAnim=Object.create(p.currentAnim);
      pose.offset=dir<0?p.offsetLeft:p.offsetRight;
      pose.currentAnim.flip={x:dir<0,y:false};
      if(celebrate)pose.currentAnim.tile=move&&g.beat%1>.74?20:9;
      else{
        // Draw back, drive through the rim of the record, then recover.
        const wind=z<.044,hold=z<.114;
        const back=move&&!hold?sin(PI*clamp((z-.114)/.115)**.62):0;
        if(p.anims.pose58&&move){
          if(!g.releaseSheet)g.releaseSheet=throwSheet(p);
          pose.animSheet=pose.currentAnim.sheet=g.releaseSheet;
          const run=p.standing&&abs(p.vel.x)>50;
          pose.currentAnim.tile=wind?(p.standing?6:7):hold?
            (run?4:p.standing?0:2)+Number(s.close):p.standing?8:9;
        }else pose.currentAnim.tile=wind?29:hold?(p.standing?10:32):back>.6?20:p.standing?26:23;
        if(move){
          const lean=dir*(wind ? .14 : hold ? -.11 : back*.23);
          const dx=dir*(wind?-3:hold?1:-5*back);
          c.translate(round(dx)*scale,round(wind?2:-2*back)*scale);
          c.transform(1,0,lean,1,-lean*(p.pos.y+28)*scale,0);
        }
      }
    }
    if(p.hurtTime<=0)EncoreFeel.outline(pose,strike&&s.precise?gold:p.dashTime>0?teal:white,1);
    pose.draw();
    c.restore();
  }
  function curtainCall(g,c,t){
    if(g.act!==5||active(g)>=0)return;
    const u=g.beat-144,px=clamp(g.player.pos.x+11,19,301),py=max(83,g.player.pos.y+14);
    const still=Studio.motion.matches;
    // Four individual masters meet over the player's raised hands.
    for(let j=0;j<4;j++){
      const k=clamp((u-j*.42)/3);
      const a=2*PI*j/4+(still?0:k*3.4);
      const r=(1-ease((k-.68)/.32))*29;
      const x=(1-k)*(84+51*j)+k*px+cos(a)*r;
      const y=70*(1-k)+(py-42)*k+sin(a)*r;
      if(k<1){glow(c,x,y,17,colors[j]);vinyl(c,x,y,7,colors[j],t*4)}
    }
    if(u>3.7){
      const z=ease((u-3.7)/.83),y=py-42;
      glow(c,px,y,48*z,gold,.95);vinyl(c,px,y,round(14*z),gold,t*3);
      glint(c,px+10,y-8,6,white);
    }
    if(still)return;
    for(let j=0;j<8;j++){
      const z=(u-j*.51)/1.73;
      if(z<0||z>1)continue;
      const x=[50,260,105,216,36,189,73,280][j],y=36+(j*37)%60;
      const r=37*(1-(1-z)**3);
      for(let i=0;i<19;i++){
        const a=i*PI*2/19;
        glint(c,x+cos(a)*r,y+sin(a)*r+18*z*z,round(2*(1-z)),i%2?paper:colors[j%4]);
      }
    }
    for(let j=0;j<72;j++){
      const v=(u-j*.035)*42;
      if(v<0)continue;
      const x=(j*47+13*sin(j+v*.07))%320,y=v%187+20;
      box(c,x,y,2,j%3+1,j%3?colors[j%4]:gold);
    }
  }
  function ribbon(c,x,y,w,h,color){
    poly(c,[[x+9,y],[x+w,y],[x+w-9,y+h],[x,y+h]],color);
  }
  function beatGuide(g,c){
    const b=g.beat,t=timedBeat(g),p=t-floor(t),k=round(t);
    const hot=abs(t-k)<.217;
    box(c,0,424,640,56,ink);
    box(c,0,424,640,2,'#734564');
    if(g.act===5){
      const victory=active(g)<0;
      text(c,victory?'HOMECOMING':'SET OVER',18,461,28,victory?gold:red,187,'left','Poster');
      text(c,g.perfect+' ON BEAT',324,459,16,paper,178);
      text(c,g.parries+' PARRIES',615,459,16,teal,168,'right');
      return;
    }
    const word=b<8?'100 BPM':sections[g.section]?.[1]||'LIVE';
    text(c,word,17,450,18,g.color,147,'left');
    const status=b-g.parried<.74?'PARRY':b-g.wound<.58?'HURT':
      b-g.lastSend<.8?g.cueShot:'TAP FIRE';
    text(c,status,17,470,15,status==='HURT'?red:paper,145,'left');
    text(c,rescued(g)+' / 4',620,450,19,teal,116,'right');
    text(c,'SAMPLES',620,470,14,paper,120,'right');
    box(c,172,449,296,3,'#553351');
    for(let j=-3;j<=3;j++){
      const x=320+round((j-p)*42),accent=(floor(t)+j)%4===0;
      const r=accent?8:5;
      gem(c,x,451,r,accent?gold:teal);
      box(c,x-1,449,3,3,paper);
    }
    for(const d of [-1,1]){
      box(c,319+d*13,436,3,30,hot?paper:'#84536d');
      box(c,317+d*11,436,7,3,hot?gold:'#84536d');
      box(c,317+d*11,463,7,3,hot?gold:'#84536d');
    }
    if(hot)gem(c,320,451,7,white);
    if(g.chain>1)text(c,'x'+g.chain,484,457,18,gold,58);
  }
  function banner(g,c){
    const b=g.beat,won=active(g)<0;
    let title='',hint='',color=g.color,large=false,at=0;
    if(b<4){
      title='HOMECOMING';hint='WIN BACK ALL FOUR SAMPLES';large=true;
    }else if(b<8.5){
      title='FIRE ON BEAT';hint='HOLD FOR AUTO';at=4;
    }else if(b<11.5){
      title='RED NOTES';hint='DASH TO PARRY';at=8.5;
    }else if(b>=144){
      title=won?'ONE MORE TIME':'TAPE RAN OUT';
      hint=won?'ALL FOUR BACK':'GET ALL FOUR';at=144;
    }else if(g.cue&&b-g.cue.at<2.65){
      title=g.cue.word;hint=g.cue.hint;at=g.cue.at;
      if(title.endsWith(' BACK'))color=gold;
    }else if(b>15.8&&b<19){
      title='HIGH GROUND';hint='BOOSTS YOUR SHOTS';at=15.8;
    }else if(b>63.8&&b<66.8){
      title='FOUR ON BEAT';hint='HEAL AND BLAST';at=63.8;
    }
    if(!title)return;
    const y=large?54:50,w=large?403:218;
    const shift=Studio.motion.matches?0:round(24*(1-ease((b-at)/.24)));
    const x=large?118:12-shift,cx=x+w/2;
    ribbon(c,x-3,y+4,w,large?79:56,color);
    ribbon(c,x,y,w,large?79:56,ink);
    text(c,title,cx,y+(large?47:29),large?46:27,paper,w-30,'center','Poster');
    text(c,hint,cx,y+(large?69:47),15,color,w-27);
  }
  function hud(g,c){
    box(c,0,0,640,39,ink);
    const healed=g.beat-g.healAt<.85;
    text(c,healed?'+'+g.healed:'HP',10,26,16,healed?teal:paper,31,'left');
    for(let k=0;k<7;k++){
      const x=44+k*16;
      box(c,x,11,13,17,'#50304c');
      box(c,x,11,round(13*clamp((g.player.health-k*10)/10)),17,g.player.health>20?teal:red);
    }
    const seconds=max(0,ceil((full-g.beat)*.6));
    text(c,seconds+'s',186,26,16,gold,50);
    for(let k=0;k<4;k++){
      const x=228+k*52,color=colors[k],fullPad=g.samples[k]===need[k],live=k===target(g);
      const playing=g.playback&&g.playback.sample===k&&g.beat-g.playback.at<.94;
      bevel(c,x,5,45,29,4,playing?paper:fullPad?color:live?paper:'#472e4e');
      bevel(c,x+2,7,41,25,3,fullPad?color:ink);
      text(c,['SMK','MIR','LAS','SHD'][k],x+22,24,13,fullPad?ink:color,35);
      if(fullPad&&solo(g)===k)box(c,x+7,27,31,2,paper);
      if(!fullPad){
        box(c,x+6,27,33,3,'#4c3354');
        box(c,x+6,27,33*g.samples[k]/need[k],3,color);
      }
    }
    const flash=g.beat-g.scoreAt<.23&&!Studio.motion.matches;
    text(c,String(g.score).padStart(6,'0'),625,28,flash?25:23,flash?gold:paper,168,'right');
    box(c,0,38,640,2,'#633b5d');box(c,0,38,640*clamp(g.beat/full),2,g.color);
    beatGuide(g,c);banner(g,c);
  }
  function goldRecord(c,elapsed){
    const still=Studio.motion.matches;
    const scale=still?1:.74+.26*ease(elapsed/.21)+.1*sin(PI*clamp(elapsed/.43));
    const angle=still?-.52:elapsed*.8;
    c.save();c.translate(473,121);c.scale(scale,scale);
    glow(c,0,0,58,'#f9a02b',.69);
    disc(c,0,3,36,'#552747');disc(c,0,0,36,paper);disc(c,0,0,34,gold);
    for(let j=17;j<=33;j+=4)loop(c,0,0,j,'#d9822f');
    for(const d of [-1,1]){
      for(let k=0;k<2;k++){
        const a=angle+.18*k;
        line(c,14*d*cos(a),14*d*sin(a),33*d*cos(a),33*d*sin(a),paper,k?1:4);
      }
    }
    disc(c,0,0,15,ink);
    for(let k=0;k<4;k++){
      const a=k*PI/2;
      gem(c,9*cos(a),9*sin(a),4,colors[k]);
      glint(c,43*cos(a+.69),43*sin(a+.69),still?2:3+2*sin(6*elapsed+k),paper);
    }
    disc(c,0,0,3,paper);disc(c,0,0,1,ink);
    c.restore();
  }
  function overlay(g,c){
    const won=g.won,done=g.finished,color=won?gold:done?red:teal;
    const elapsed=done&&!Studio.motion.matches?(performance.now()-g.resultAt)/1000:1;
    box(c,0,0,640,480,'#09071ec6');
    ribbon(c,67,44,499,405,color);ribbon(c,74,38,499,405,ink);
    const heading=won?'HOME AGAIN':done?'SET OVER':'PAUSED';
    if(won)goldRecord(c,elapsed);
    text(c,'HOMECOMING   /   THE LAST SAMPLE',won?279:320,84,16,color,won?262:385);
    text(c,heading,won?274:320,145,62,paper,won?273:372,'center','Poster');
    const shown=round(g.score*(1-max(0,1-elapsed/.48)**3));
    text(c,'SCORE '+shown+'   '+(g.record?'NEW BEST':'BEST '+best()),320,179,18,teal,382);
    text(c,g.perfect+' ON BEAT    '+g.parries+' PARRIES    '+g.longest+' STREAK',320,204,14,paper,377);
    const tip=won?'ALL FOUR SAMPLES BACK':done&&active(g)>=0&&!g.player._killed?
      'HOLD FIRE TO RECOVER THE SAMPLES':'DASH THROUGH RED NOTES TO PARRY';
    text(c,tip,320,228,14,color,370);
    choices(g).forEach((label,i)=>{
      const y=246+i*48,on=g.cursor===i;
      if(on)ribbon(c,115,y,410,43,gold);
      text(c,(on?'>  ':'    ')+label,138,y+33,33,on?ink:paper,354,'left','Poster');
    });
    text(c,g.sessionOnly?'SAVED FOR THIS SESSION':'↑ ↓  CHOOSE    JUMP / FIRE  SELECT',320,418,14,gold,370);
  }
  let plate;
  function draw(g,ctx){
    if(!plate){
      plate=document.createElement('canvas');plate.width=320;plate.height=240;
    }
    const c=plate.getContext('2d'),t=Studio.motion.matches?0:g.beat;
    c.imageSmoothingEnabled=false;
    c.save();c.beginPath();c.rect(0,19,320,195);c.clip();
    backdrop(g,c,t);
    const arms=rival(g,c,t);
    stage(g,c,t);
    lanes(g,c,t);
    floorImpact(g,c,arms);
    theft(g,c,t);
    const hammer=arms.find(h=>h.slam);
    if(!hammer)threats(g,c,t);
    outgoing(g,c,t);flashes(g,c,t);
    if(hammer){
      glove(c,hammer,g.color);
      threats(g,c,t);
    }
    curtainCall(g,c,t);
    c.restore();
    EncoreFeel.shake(g,ctx);
    ctx.imageSmoothingEnabled=false;
    ctx.drawImage(plate,0,0,640,480);
    player(g,ctx);
    EncoreFeel.draw(g,ctx);
    hud(g,ctx);
    if(g.paused)overlay(g,ctx);
  }
  return {start,best,cleared,pause,tap};
})();
