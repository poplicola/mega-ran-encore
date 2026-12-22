// Rhyme Lab — draw twelve cards without replacement. There is one answer
// on each card. The third word is a meaning or spelling distractor.
window.RhymeLab=(()=>{
 'use strict';
 const cards=[
  'NIGHT LIGHT MOON','SOUND GROUND MUSIC','BEAT STREET DRUM','TRAIN RAIN TRACK',
  'FLOW SHOW RIVER','STAGE PAGE SHOW','TIME RHYME CLOCK','RIDE TIDE ROAD',
  'BLUE SHOE RED','FIRE WIRE FLAME','BOOK LOOK PAGE','HEART ART BEAT',
  'SONG LONG WORD','WALL CALL BRICK','WAVE BRAVE SEA','JUMP PUMP LEAP',
  'KEY TREE LOCK','DREAM STREAM SLEEP','AIR CHAIR SKY','GOLD TOLD RING',
  'TOWN CROWN CITY','SPACE FACE STAR','CLASS GLASS SCHOOL','WRITE KITE PEN',
  'ROAD CODE CAR','CLOUD LOUD SKY','ROOM BOOM DOOR','FLOOR MORE TILE',
  'HAND BAND GLOVE','KICK QUICK FOOT','VERSE NURSE POEM','CHAIN PLANE LINK',
  'COOL SCHOOL ICE','SKY FLY SUN','CHASE PLACE SPEED','DRUM HUM STICK',
  'INK THINK PEN','BELL SPELL RING','GLOW SNOW SUN','FOOD MOOD GOOD',
  'TOUCH MUCH COUCH','HEIGHT WRITE WEIGHT','SWEET FEET SUGAR','LAKE BREAK TALK',
  'MOVE GROOVE LOVE','ONE SUN GONE','GREAT SKATE TREAT','LATE EIGHT HAT'
 ].map(s=>s.split(' '));
 const ink='#19162e',paper='#ffedc1',gold='#ffca28',red='#f44d38',blue='#2760bc',mint='#4bf4c3';
 const key='megaRan.rhyme.best.v1';
 const {abs,round,min,max,floor,PI,sin,cos}=Math;
 const clamp=n=>max(0,min(1,n));
 let Mode,session=0,again=null;
 function best(){
  try{session=max(session,Number(localStorage.getItem(key))||0)}catch{}
  return session;
 }
 function deck(){
  const pool=cards.slice(),out=[];
  let last=-1,run=0;
  for(let i=0;i<12;i++){
    const which=run>=2?1-last:Math.random()<.5?0:1;
    const [word,yes,no]=pool.splice(floor(Math.random()*pool.length),1)[0];
    out.push({word,yes,choices:which?[no,yes]:[yes,no],which,start:i<4?4+8*i:i<8?36+(i-4)*6:60+(i-8)*4});
    run=last===which?run+1:1;last=which;
  }
  return out;
 }
 function controls(){
  ig.input.unbindAll();
  const actions={jump:['SPACE','Z','CTRL'],fire:['X','ENTER','ALT'],left:['A','LEFT_ARROW'],right:['D','RIGHT_ARROW'],up:['W','UP_ARROW'],down:['S','DOWN_ARROW'],dash:['C','SHIFT'],pause:['P'],back:['ESC']};
  for(const [act,keys] of Object.entries(actions))for(const k of keys)ig.input.bind(ig.KEY[k],act);
 }
 const box=(c,x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h))};
 function disk(c,x,y,r,color){
  c.fillStyle=color;c.beginPath();c.arc(x,y,r,0,PI*2);c.fill();
 }
 function line(c,x,y,u,v,col,w=2){
  c.strokeStyle=col;c.lineWidth=w;c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke();
 }
 function txt(c,s,x,y,sz,color,font='Bits',w=610,align='center'){
  c.font=sz+'px '+font;c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';
  c.fillText(s,round(x),round(y),w);
 }
 function sticker(c,x,y,w,h,color,edge=ink){
  c.beginPath();c.moveTo(x+7,y);c.lineTo(x+w,y);c.lineTo(x+w-7,y+h);c.lineTo(x,y+h);c.closePath();
  c.fillStyle=color;c.fill();c.lineWidth=3;c.strokeStyle=edge;c.stroke();
 }
 function sheet(){
  const el=document.createElement('canvas');el.width=640;el.height=480;
  const c=el.getContext('2d');
  box(c,0,0,640,480,paper);
  let seed=669;function rand(n){seed=(seed*16807)%2147483647;return floor(seed/2147483647*n)}
  for(let i=0;i<6400;i++)box(c,rand(640),rand(480),1+rand(3),1,i%2?'#fffcdf73':'#90332b11');
  for(let y=3;y<480;y+=23)line(c,0,y,640,y,'#7299c96b',1.5);
  line(c,58,0,58,480,'#df56497a');line(c,62,0,62,480,'#df564954',1);
  for(let i=0;i<7;i++){
    disk(c,14,i*64+68,9,'#a78a72');disk(c,14,i*64+69,7,ink);
    line(c,-3,i*64+69,14,i*64+67,'#fcfbec',4);
  }
  // Linocut skyline with hand-hatched shadows and antennae.
  for(let i=0,x=18;i<38;i++){
    const w=14+rand(27),y=232+rand(75);
    box(c,x,y,w,360-y,'#e2d5b7');box(c,x,y,w,3,'#656187');box(c,x+w-3,y,3,360-y,'#656187');
    for(let k=y+6;k<350;k+=8)line(c,x+1,k,x+w*.45,k-6,'#81799a',1);
    for(let j=x+w*.52;j<x+w-3;j+=6)for(let k=y+9;k<357;k+=10)if(rand(5))box(c,j,k,3,4,'#8c849e');
    if(i%3===0){line(c,x+w/2,y,x+w*.53,y-28,'#656187');line(c,x+w/2-6,y-18,x+w/2+8,y-19,'#656187')}
    x+=w;
  }
  for(const dir of [-1,1]){
    c.save();c.translate(dir*246+320,137);c.scale(dir,1);
    for(const [x,y] of [[-6,-25],[28,2],[-53,29]]){
      disk(c,x,y,9,blue);line(c,x+7,y,x+7,y-35,blue,5);line(c,x+7,y-34,x+23,y-27,blue,5);
    }
    for(let i=-1;i<2;i++)line(c,-55,65+i*9,-85,65+i*20,red,4);
    c.restore();
  }
  box(c,0,360,640,120,ink);
  for(let i=0;i<34;i++){
    box(c,i*20+2,364,17,24,i%7===0?gold:paper);
    if(![2,6].includes(i%7))box(c,i*20+16,364,9,17,ink);
  }
  return el;
 }
 function record(c,x,y,r,t,color){
  disk(c,x+4,y+5,r+2,'#301d2d44');disk(c,x,y,r+2,paper);disk(c,x,y,r,ink);
  for(let j=0;j<5;j++){
   c.beginPath();c.arc(x,y,r-4-j*3,t+j*.08,t+1.5);c.strokeStyle='#755987';c.lineWidth=1.5;c.stroke();
   c.beginPath();c.arc(x,y,r-4-j*3,t+j*.08+PI,t+4.65);c.stroke();
  }
  disk(c,x,y,r*.41,color);disk(c,x,y,3,paper);
 }
 function speaker(c,x,word,side,beat,state,age){
  const pulse=Studio.motion.matches?0:Math.pow(1-beat%1,4);
  const bad=state==='bad',hit=state==='hit',picked=hit||bad;
  const accent=bad?red:hit?mint:side?gold:paper;
  c.save();c.translate(x,360);
  if(!Studio.motion.matches&&picked)c.rotate((side?1:-1)*.15*sin(PI*clamp(age/.3)));
  box(c,-52,-79,104,79,ink);box(c,-47,-74,94,70,side?'#483363':'#2355a1');
  box(c,-47,-74,94,4,side?red:mint);
  record(c,0,-38,30+pulse*4,Studio.motion.matches?0:beat*.65,accent);
  for(const dx of [-41,41])for(const dy of [-64,-11])disk(c,dx,dy,2,paper);
  const rise=picked||state==='correct'?8:0;
  c.translate(0,-rise);
  c.rotate(side?.036:-.036);
  sticker(c,-90,-137,180,51,picked?accent:state==='correct'?mint:paper);
  txt(c,word,0,-98,39,ink,'Poster',157);
  c.restore();
 }
 function answer(g,i,technique){
  const q=g.q;
  if(!q||q.done||g.finished)return;
  q.done=true;q.at=g.clock;q.chosen=i;
  const success=i===q.which;
  if(success){
    g.right++;g.chain++;g.longest=max(g.longest,g.chain);
    const on=technique==='fire'?g.clock-(g.firedAt??-1)<.88&&g.onTime:abs(Encore.pulse(g,g.clock-Soundcheck.shift).delta)<=.105;
    q.tech=technique==='drop'?'NEEDLE DROP':technique==='dash'?'DASH':on?'ON BEAT':'RHYME';
    q.points=100+25*min(g.chain-1,8)+(technique==='drop'?200:technique==='dash'?75:on?50:0);
    g.score+=q.points;g.gameItem.play();
  }else{
    g.chain=0;q.tech=i<0?'TIME':'MISS';g.selectSFX.play();
  }
  if(i>=0){
    const x=i?265:55;
    EncoreFeel.impact(x,160,i?-1:1,true);
    for(let j=0;j<14;j++)g.confetti.push({x:x*2,y:305,t:g.clock,vx:(Math.random()-.5)*378,vy:-80-Math.random()*270,col:[red,gold,blue,mint][j%4]});
  }
 }
 function load(g,i){
  for(const e of g.entities)if(e instanceof EntityProjectile)e.kill();
  g.q=g.cards[i];g.round=i;
  g.armed=!ig.input.state('fire');g.allowFire=g.armed;
  g.player.fireBuffer=0;
 }
 function judge(g){
  const p=g.player;
  const i=g.cards.findLastIndex(q=>q.start<=g.beat);
  if(i!==g.round)load(g,i);
  if(!g.q)return;
  if(g.q.done){
   const q=g.q;
   if(q.chosen===q.which&&!q.bonus&&g.clock-q.at>.16&&
      abs(p.pos.x+11-(q.which?265:55))<22&&p.pos.y<124){
     q.bonus=true;g.score+=100;q.points+=100;
     g.powerUp.play();EncoreFeel.pickup(p,'+100');
   }
   return;
  }
  if(!ig.input.state('fire'))g.armed=true;
  g.allowFire=g.armed;
  if(g.aim!==undefined){
   const aim=g.aim;delete g.aim;
   p.flip=aim===0;p.fireDelay=0;p.fireBuffer=.115;p.fire();
   if(g.q&&!g.q.done)answer(g,aim,'fire');
  }
  for(const [n,x] of [55,265].entries()){
   const dx=p.pos.x+11-x;
   if(p.dashTime>0&&n===(p.flip?0:1)&&(n?dx>-32:dx<32)&&p.pos.y>109){answer(g,n,'dash');break}
   for(const s of g.entities){
    if(s instanceof EntityProjectile&&!s._killed&&n===(s.flip?0:1)&&
       (n?s.pos.x+3>=x-29:s.pos.x+3<=x+29)&&s.pos.y>132&&s.pos.y<180){
     s.burst();answer(g,n,'fire');break;
    }
   }
  }
  if(g.beat>=(g.cards[i+1]?.start||76)-1)answer(g,-1);
 }
 let pattern=null;
 function start(grid=null){
  pattern=grid;
  if(!Mode){
   const Pad=EntityEnemy.extend({
    size:{x:42,y:36},collides:ig.Entity.COLLIDES.NEVER,checkAgainst:0,type:0,gravityFactor:0,wordPad:true,spawner:false,
    takeShot(){answer(ig.game,this.number,'drop')},draw(){},update(){}
   });
   Mode=MyGame.extend({
    mixtape:true,rhyme:true,done_loading:true,allowInput:true,allowFire:false,
    init(){
     controls();
     this.track=['RhymeLab','8bitFly','RHYME LAB'];this.gameState={...this.defaultGameState,weaponRange:320};
     ig.Game.prototype.loadLevel.call(this,{entities:[{type:'EntityMegaran',x:149,y:65}],layer:[{name:'collision',tilesize:8,data:Array.from({length:30},(_,j)=>Array(40).fill(j>=23?1:0))}]});
     this.player=this.getEntitiesByType(EntityMegaran)[0];
     this.spawnEntity(Pad,34,144,{number:0});this.spawnEntity(Pad,244,144,{number:1});
     this.cards=again||deck();again=null;this.round=-1;this.score=this.chain=this.right=this.longest=0;
     this.page=sheet();this.high=best();this.cursor=0;
     this.rhythm=this.bestChain=0;this.lastBeat=null;this.flashBeat=-10;
     this.clock=this.beat=0;this.confetti=[];this.stall=0;
     ig.music.stop();
     this.pattern=pattern;
     if(pattern)Plant.accompany(pattern);else Encore.music('8bitFly');
    },
    spawnEntity(type,x,y,settings){
     const actor=this.parent(type,x,y,settings);
     if(type===EntityProjectile){
       this.firedAt=this.clock||0;
       if(this.q&&!this.q.done&&((settings.flip&&x<=84)||(!settings.flip&&x>=236))&&y>=132){
        this.onTime=abs(Encore.pulse(this,this.firedAt-Soundcheck.shift).delta)<=.105;
        answer(this,settings.flip?0:1,'fire');
       }
       this.onTime=abs(Encore.pulse(this,this.firedAt-Soundcheck.shift).delta)<=.105;
     }
     return actor;
    },
    update(){
     if(this.paused){menu(this);return}
     if(ig.input.pressed('pause')||ig.input.pressed('back')){pause(this);return}
     const t=ig.music.currentTrack;
     const n=t?.currentTime||0;
     this.stall=n===this.clock?this.stall+ig.system.tick:0;
     if(this.stall>.85||this.silent){this.silent=true;this.clock+=ig.system.tick}
     else this.clock=n;
     this.beat=max(0,(this.clock-.02)/.6);
     if(this.beat>=76){
      this.finished=true;this.newBest=this.score>this.high;
      if(this.newBest){session=this.score;try{localStorage.setItem(key,session)}catch{}}
      pause(this);return;
     }
     judge(this);
     ig.Game.prototype.update.call(this);
     const p=this.player;
     p.pos.x=max(0,min(298,p.pos.x));
     this.confetti=this.confetti.filter(a=>this.clock-a.t<.6);
    },
    draw(){draw(this,ig.system.context)}
   });
  }
  ig.Timer.timeScale=1;ig.system.setGame(Mode);
 }
 function pause(g){
  if(g.paused)return;
  g.paused=true;ig.Timer.timeScale=0;g.cursor=0;ig.music.pause();
 }
 function choose(g){
  ig.Timer.timeScale=1;g.paused=false;
  if(g.cursor===2)ig.system.setGame(StartScreen);
  else if(g.finished||g.cursor===1){
   if(g.finished&&g.cursor===0)again=g.cards.map(({word,yes,choices,which,start})=>({word,yes,choices,which,start}));
   start(g.pattern);
  }
  else ig.music.play();
 }
 function menu(g){
  if(ig.input.pressed('up'))g.cursor=(g.cursor+2)%3;
  if(ig.input.pressed('down'))g.cursor=(g.cursor+1)%3;
  if(ig.input.pressed('back')||ig.input.pressed('pause')){
   g.cursor=g.finished?2:0;choose(g);
  }else if(ig.input.pressed('fire')||ig.input.pressed('jump'))choose(g);
 }
 function tap(g,x,y){
  if(g.paused){
   const i=floor((y-244)/44);
   if(i>=0&&i<3&&x>120&&x<526){g.cursor=i;choose(g)}
  }else if(y>183&&y<369&&abs(x-320)>85&&g.q&&!g.q.done)g.aim=x<320?0:1;
 }
 function draw(g,c){
  c.save();c.drawImage(g.page,0,0);
  const q=g.q,age=q?.done?g.clock-q.at:0,hit=q?.chosen===q?.which&&q?.done;
  sticker(c,18,8,159,46,ink);
  txt(c,'RHYME LAB',97,42,32,gold,'Poster');
  txt(c,'BAR '+String(max(0,g.round+1)).padStart(2,'0')+' / 12',318,40,19,ink);
  sticker(c,459,9,170,45,ink);
  txt(c,String(g.score).padStart(6,'0'),544,41,23,mint);
  const label=q?.done?hit?'+'+q.points+'   /   '+q.tech:q.tech+'   /   '+q.yes:'RHYME WITH';
  txt(c,q?label:g.pattern?'YOUR BEAT  /  PICK THE RHYME':'12 BARS  /  PICK THE RHYME',320,83,17,hit?blue:red,'Bits',404);
  txt(c,q?q.word:'READY?',320,172,99,ink,'Poster',331);
  line(c,175,183,464,180,red,5);line(c,218,189,438,183,red,2);
  const time=q?(g.cards[g.round+1]?.start||76)-1-g.beat:4-g.beat;
  if(q){
   for(let i=0;i<2;i++){
    const state=!q.done?'':q.chosen===i?hit?'hit':'bad':q.which===i?'correct':'';
    speaker(c,i?530:110,q.choices[i],i,g.beat,state,age);
   }
  }else{
   for(let i=0;i<2;i++)speaker(c,i?530:110,i?'RIGHT':'LEFT',i,g.beat,'',0);
  }
  if(hit&&!q.bonus&&age>.12){
   const x=q.which?530:110,y=277+(Studio.motion.matches?0:round(sin(g.clock*6)*5));
   disk(c,x,y,20,ink);disk(c,x,y,17,gold);
   txt(c,'BONUS',x,y+5,14,ink,'Poster',30);
  }
  for(const e of g.entities)if(!e._killed)e.draw();
  if(!Studio.motion.matches)for(const a of g.confetti){
   const t=g.clock-a.t;
   box(c,a.x+t*a.vx,a.y+t*a.vy+570*t*t,6,8,a.col);
  }
  EncoreFeel.draw(g,c);
  for(let i=0;i<8;i++)box(c,72+i*63,402,58,9,i<time?(time<=1?red:gold):'#473755');
  const hint=EncoreControls.touch?'TAP A WORD OR DASH INTO IT':EncoreControls.pad?'AIM LEFT OR RIGHT   /   X SHOOT':'AIM LEFT OR RIGHT   /   ENTER SHOOT';
  txt(c,q?.done?hit?!q.bonus&&age>.38?'JUMP FOR THE BONUS  /  +100':q.word+'  /  '+q.yes+'     ×'+g.chain:q.word+'  /  '+q.yes:hint,320,452,q?.done?28:17,q?.done?mint:paper,q?.done?'Poster':'Bits',576);
  if(g.paused){
   box(c,0,0,640,480,'#100d22c9');sticker(c,86,52,473,376,ink,paper);
   const h=g.finished?(g.right===12?'PERFECT VERSE':g.right>=9?'ON THE MIC':'KEEP WRITING'):'PAUSED';
   txt(c,h,320,144,65,gold,'Poster',393);
   txt(c,g.right+' / 12     '+g.score+' PTS     ×'+g.longest,320,184,17,paper);
   txt(c,g.newBest?'NEW BEST':'BEST   '+best(),320,213,16,mint);
   const names=g.finished?['PLAY AGAIN','NEW VERSE','TITLE SCREEN']:['RESUME','NEW VERSE','TITLE SCREEN'];
   for(let i=0;i<3;i++){
    if(i===g.cursor)box(c,137,244+i*44,366,39,gold);
    txt(c,names[i],320,274+i*44,30,i===g.cursor?ink:paper,'Poster');
   }
  }
  c.restore();
 }
 return {start,best,pause,tap};
})();
