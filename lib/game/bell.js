// First Bell. A single classroom with the campaign player, physics, dash
// contacts, music clock and input bindings. No campaign writes or life loss.
window.Bell=(()=>{
  'use strict';
  const level={entities:[{type:'EntityMegaran',x:48,y:150}],layer:[{name:'collision',tilesize:8,
    data:Array.from({length:30},(_,y)=>Array.from({length:40},(_,x)=>+(x===0||x===39||y>=24)))}]};
  const ink='#130f25',paper='#fff5d8',gold='#ffd059',mint='#66f8c5',red='#ff8057';
  const drills=['JUMP FOR THE RECORD','AIR DASH','NEEDLE DROP','SEND IT BACK','FIND THE BEAT'];
  function start(g){
    g.track=['FirstBell','8bitFly','FIRST BELL','',mint];
    g.bell={drill:0,passed:0,streak:0,started:ig.Timer.time,earned:[],beats:0};
    g.player=g.getEntitiesByType(EntityMegaran)[0];
    g.respawnPosition={x:48,y:150};
    g.screen.x=g.screen.y=0;
    g.rhythm=g.bestChain=0;g.lastBeat=null;g.flashBeat=-10;
    g.startTime=ig.Timer.time;g.introTime=0;
  }
  function next(g){
    const s=g.bell;
    if(s.ball&&!s.ball._killed)s.ball.kill();
    if(++s.drill>=drills.length){
      s.drill=drills.length-1;
      g.courseComplete=true;Encore.pause(g,true);return;
    }
    Object.assign(s,{started:ig.Timer.time,ready:ig.Timer.time+.79,ball:null,success:0,advice:null});
    g.lastBeat=null;g.rhythm=0;g.flashBeat=-10;
    g.player.dashCooldown=0;
  }
  function skip(g){if(g.bell.success)g.bell.success=0;next(g)}
  function update(g){
    const s=g.bell,p=g.player,t=ig.Timer.time;
    g.screen.x=g.screen.y=0;
    if(!p||g.paused)return;
    p.health=g.gameState.maxHealth;
    if(s.success){
      if(t>=s.success)next(g);
      return;
    }
    let done=false;
    switch(s.drill){
      case 0:
        done=Math.hypot(p.pos.x+11-156,p.pos.y+12-121)<28;
        break;
      case 1:done=p.airDashUsed&&p.dashTime>0;break;
      case 2:done=p.dropShock>0;break;
      case 3:{
        done=g.getEntitiesByType(EntityProjectile).some(e=>e.reflected)||p.parryGuard>.22;
        if(!done&&t>s.ready&&(!s.ball||s.ball._killed)){
          const right=p.pos.x<150;
          s.ball=g.spawnEntity(EntityTinyturretprojectile,right?293:21,172,{velocityX:right?-90:90,velocityY:0});
          s.ready=t+2.9;
          s.from=right;
        }
        break;
      }
      case 4:{
        if(g.lastBeat!=null&&s.latest!==g.lastBeat){
          s.latest=g.lastBeat;s.beats++;s.streak=Math.max(s.streak,g.rhythm);
          s.advice=null;
        }else if(ig.input.pressed('fire')){
          const b=clock(g);
          s.advice=Math.abs(b.delta)<.09?'':b.delta<0?'EARLY':'LATE';s.until=t+.48;
        }
        done=s.beats>=4;
        break;
      }
    }
    if(done){
      s.success=t+1.22;s.passed++;s.earned[s.drill]=true;
      g.gameItem.play();EncoreFeel.impact(p.pos.x+11,p.pos.y+13,1,true);
    }
  }
  const clock=g=>Encore.pulse(g,(ig.music.currentTrack?.currentTime||0)-Soundcheck.shift);
  const box=(c,x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
  function letters(c,s,x,y,size,col,font='Bits',limit=360){
    c.textAlign='center';c.textBaseline='alphabetic';c.font=size+'px '+font;c.fillStyle=col;c.fillText(s,x,y,limit);
  }
  let room;
  function classroom(){
    const a=document.createElement('canvas');a.width=320;a.height=240;
    const c=a.getContext('2d'),r=(...v)=>box(c,...v);
    let seed=78;const rand=n=>Math.floor(((seed=seed*16807%2147483647)/2147483647)*n);
    r(0,0,320,240,'#544161');
    for(let i=0;i<160;i++)r(rand(320),rand(154),1+rand(4),1,'#5c4864');
    for(let i=0;i<5;i++)r(0,i*4,320,4,['#181729','#2d2844','#453959','#845876','#513956'][i]);
    r(0,116,320,76,'#302941');
    for(let i=0;i<27;i++){r(i*12,120,1,67,'#443551');r(i*12+1,120,1,67,'#241d37')}
    r(0,116,320,2,'#b57159');r(0,119,320,2,'#19172e');r(0,183,320,8,'#1b1a31');
    r(0,13,57,129,'#211c32');r(2,15,53,123,'#bb6852');
    const sun=c.createLinearGradient(0,24,0,127);
    sun.addColorStop(0,'#704681');sun.addColorStop(.47,'#f47368');sun.addColorStop(.81,'#ffcf74');sun.addColorStop(1,'#d55e52');
    r(0,18,52,116,sun);
    for(let i=0;i<14;i++)r(rand(42),23+rand(64),4+rand(20),1,'#ffc5876b');
    c.beginPath();c.arc(15,87,10,0,Math.PI*2);c.fillStyle='#fff49c';c.fill();
    for(let j=0;j<2;j++)for(let i=0;i<53;i+=6){
      const y=99+12*j-rand(11);
      r(i,y,6,132-y,j?'#462f55':'#95506a');
      if(j&&i%3===0)r(i+2,y-7,1,8,'#462f55');
      for(let k=y+3;k<130;k+=5)if(rand(3))r(i+2,k,2,2,'#ffc57d');
    }
    for(const x of [0,24,50]){r(x,16,3,120,'#372942');r(x+3,16,1,120,'#ef9560')}
    for(const y of [48,84,132]){r(0,y,53,3,'#382740');r(0,y+3,53,1,'#d36555')}
    r(0,136,60,3,'#f3a365');r(0,139,60,4,'#4e3049');
    // Brass clock, noticeboard, textbooks and the old PA on the right.
    r(269,58,51,86,'#251f35');r(272,61,48,78,'#b86852');
    for(let i=0;i<7;i++){
      const x=274+rand(30),y=65+rand(58);
      r(x+1,y+1,12,16,'#653549');r(x,y,12,16,[paper,'#efa679','#8dc2b4'][i%3]);
      r(x+5,y,2,2,red);for(let j=0;j<3;j++)r(x+2,y+4+3*j,8-rand(3),1,'#785361');
    }
    for(const [rad,col] of [[18,ink],[16,'#be705e'],[14,'#ffcc87']]){
      c.fillStyle=col;c.beginPath();c.arc(291,33,rad,0,7);c.fill();
    }
    for(let j=0;j<12;j++)r(290+Math.round(11*Math.cos(j*Math.PI/6)),32+Math.round(11*Math.sin(j*Math.PI/6)),2,2,ink);
    r(290,23,2,11,ink);for(let i=0;i<7;i++)r(290+i,32+(i>>1),2,2,ink);
    r(231,151,89,39,'#211932');r(234,154,85,34,'#60405b');
    for(let i=236;i<318;i+=5){let h=13+rand(18);r(i,188-h,4,h,['#445a77','#c56b58','#a87a6b','#454561'][rand(4)]);r(i+1,191-h,3,1,'#f3b881')}
    r(228,148,92,3,'#db885e');r(230,151,90,2,'#4c2a42');
    for(const x of [254,288]){
      r(x,122,24,26,ink);r(x+2,124,20,22,'#423148');
      for(const [rad,col] of [[9,ink],[8,'#765063'],[6,'#201e35'],[3,'#63526c']]){
        c.fillStyle=col;c.beginPath();c.arc(x+12,135,rad,0,7);c.fill();
      }
    }
    r(278,136,10,12,ink);r(279,138,8,3,'#e88b4b');r(279,143,8,1,'#684861');
    for(let i=0;i<3;i++){
      r(55+i*2,17+i*2,210-i*4,106-i*4,[ink,'#cc8058','#593846'][i]);
    }
    r(61,23,198,94,'#13333b');
    for(let i=0;i<200;i++)r(63+rand(180),25+rand(89),rand(13)+1,1,'#b7eec910');
    r(55,117,210,2,'#ffb463');r(55,119,210,3,'#683649');
    r(204,115,9,2,paper);r(217,115,6,2,gold);r(233,112,15,5,ink);r(233,112,15,2,'#97727e');
    for(let i=0;i<6;i++){
      const y=192+i*8;
      r(0,y,320,8,['#bf7052','#a05a52','#754459','#563650','#452d45','#282039'][i]);
      for(let j=0;j<7;j++){r(j*60-(i%2?24:0),y,2,8,'#30223b');r(j*60+rand(25),y+4,15+rand(12),1,'#ffd77630')}
      r(0,y+7,320,1,'#381e35');
    }
    r(0,192,320,2,'#ffbd69');
    for(let i=0;i<36;i++){r(i*9,197,5,1,'#e49256')}
    for(let j=0;j<4;j++){
      c.fillStyle='#ffc47f18';c.beginPath();
      const y=48+j*31;
      c.moveTo(0,y);c.lineTo(50,y+14);c.lineTo(225,222);c.lineTo(142,222);c.closePath();c.fill();
    }
    return a;
  }
  function draw(g){
    const c=ig.system.context,s=g.bell,n=s.drill,b=clock(g),t=ig.Timer.time;
    const pad=EncoreControls.pad,touch=EncoreControls.touch;
    const jump=pad?'A':touch?'JUMP':'SPACE',dash=pad?'RB':touch?'DASH':'C',fire=pad?'X':touch?'FIRE':'ENTER';
    const line=[
      'MOVE  →  +  '+jump+'   /   GRAB THE LP',
      jump+'   THEN   '+dash+'   IN THE AIR',
      'JUMP, THEN HOLD ↓ AND TAP '+dash,
      (s.from===false?'←':'→')+'  '+dash+'   DASH INTO THE SHOT',
      'TAP '+fire+' ON EACH FLASH   '+s.beats+'/4'
    ][n];
    c.save();c.imageSmoothingEnabled=false;
    c.drawImage(room||(room=classroom()),0,0,640,480);
    if(!Studio.motion.matches){
      for(let i=0;i<19;i++){
        const k=i*47+Math.floor(t*7);
        box(c,(k%238),202+(i*19+Math.round(Math.sin(t+i)*20))%176,3,2,'#ffe0a682');
      }
    }
    letters(c,'FIRST BELL    /    0'+(n+1)+' OF 05',320,73,15,mint);
    letters(c,s.success?['GOT IT!','AIR DASH!','NEEDLE DROP!','PARRY!','ON BEAT!'][n]:drills[n],320,127,49,s.success?mint:paper,'Poster',365);
    letters(c,s.success?['HOLD JUMP FOR MORE HEIGHT','DASH AGAIN AFTER LANDING','BOUNCE OFF ENEMIES','RETURN FIRE FOR DOUBLE DAMAGE','FOUR IN A ROW HEALS YOU'][n]:line,320,159,16,gold);
    if(n!==4){
      for(let j=0;j<5;j++){
        const x=210+j*45;
        box(c,x,188,38,8,s.earned[j]?mint:j===n?gold:'#45636a');
        if(j===n)box(c,x,200,38,2,paper);
      }
    }else{
      const hot=Math.abs(b.delta)<.088;
      for(let i=0;i<4;i++){
        const x=214+54*i,y=185;
        const lit=i===((b.index%4)+4)%4;
        box(c,x,y,48,13,lit?(hot?paper:gold):'#43606b');
        if(lit&&hot)box(c,x,y-6,48,4,mint);
      }
      box(c,214,205,210,3,'#497676');
      const v=Math.max(-1,Math.min(1,b.delta*b.bpm/30));
      box(c,289,204,62,5,'#7ac29e');box(c,318+Math.round(v*105),201,4,12,gold);
    }
    if(n===0&&!s.success){
      const y=242+Math.round(Studio.motion.matches?0:5*Math.sin(t*4));
      for(const [r,col] of [[21,ink],[19,gold],[16,ink],[12,'#58435e'],[10,ink],[7,red],[3,paper]]){
        c.fillStyle=col;c.beginPath();c.arc(312,y,r,0,7);c.fill();
      }
      box(c,333,y-21,10,2,paper);box(c,337,y-25,2,10,paper);
    }
    if(n===3&&s.ball&&!s.ball._killed){
      const x=Math.round(s.ball.pos.x*2)+4,y=348;
      const soon=Math.abs(x-2*(g.player.pos.x+11))<123;
      c.beginPath();c.arc(x,y,12,0,7);c.fillStyle=soon?mint:red;c.fill();
      box(c,x-8,y-8,16,16,ink);
      if(soon){
        box(c,x-35,y-50,70,27,ink);letters(c,'DASH',x,y-30,16,mint);
      }
    }
    c.restore();
  }
  function foreground(g){
    const s=g.bell,c=ig.system.context;
    let msg=['HOLD JUMP TO REACH HIGHER','ONE DASH PER JUMP','LAND IT ANYWHERE','DASH WHEN THE SHOT TURNS GREEN','RELEASE FIRE BETWEEN TAPS'][s.drill];
    if(s.drill===4){
      if(ig.Timer.time-g.flashBeat<.46)msg='ON BEAT  ×'+g.rhythm;
      else if(s.advice&&s.until>ig.Timer.time)msg=s.advice;
    }
    c.save();
    box(c,0,428,640,52,ink);
    letters(c,s.success?'NICE WORK':msg,225,460,15,s.success?mint:paper,'Bits',419);
    letters(c,EncoreControls.pad?'START   MENU':EncoreControls.touch?'PAUSE   MENU':'P   MENU',535,460,14,gold,'Bits',180);
    c.restore();
  }
  return {level,start,update,draw,foreground,skip};
})();
