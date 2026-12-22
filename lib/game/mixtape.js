// Side B. Its scores and grades are independent of campaign progress.
window.Mixtape = (() => {
  'use strict';

  const keys = ['megaRan.mixtape.best.v1','megaRan.nightshift.best.v1'];
  const gradeKeys=['megaRan.mixtape.grade.v1','megaRan.nightshift.grade.v1'];
  const ink='#100d25', cream='#fff1d2', gold='#ffcb37', coral='#ff5034', mint='#55f1ce';
  const grades=['C','B','A','S'],gradeColors=['#dbb9eb','#8ae2ff',mint,gold];
  const {min,max,round,floor,cos,sin,PI,abs} = Math;
  const sessionBest=[0,0],sessionGrades=[-1,-1];
  let selected=0, Mode;
  function best(song=0) {
    song=song===1?1:0;
    try {
      const n = Number(localStorage.getItem(keys[song]));
      if (Number.isSafeInteger(n)) sessionBest[song] = max(n, sessionBest[song]);
    } catch {}
    return sessionBest[song];
  }
  function bestGrade(song=0){
    song=song===1?1:0;
    try{
      const stored=grades.indexOf(localStorage.getItem(gradeKeys[song]));
      sessionGrades[song]=max(sessionGrades[song],stored);
    }catch{}
    return grades[sessionGrades[song]]||'';
  }
  function rank(g) {
    let r=0;
    while(r<3&&g.score>=g.mix.goals[r])r++;
    // S also requires surviving the full set.
    return g.won?r:min(2,r);
  }
  function record(g) {
    const i=g.song;
    g.rank=rank(g);g.grade=grades[g.rank];
    g.newGrade=g.rank>grades.indexOf(bestGrade(i));
    g.record=g.score>best(i);
    if(g.record)sessionBest[i]=g.score;
    if(g.newGrade)sessionGrades[i]=g.rank;
    try {
      if(g.record)localStorage.setItem(keys[i],String(g.score));
      if(g.newGrade)localStorage.setItem(gradeKeys[i],g.grade);
    } catch {g.sessionOnly=true}
  }

  // Use the regular key names so the same pads can drive both games.
  function controls() {
    ig.input.unbindAll();
    for (const [action, keys] of Object.entries({
      jump:['SPACE','CTRL','Z'], fire:['ENTER','ALT','X'],
      up:['UP_ARROW','W'], down:['DOWN_ARROW','S'],
      left:['LEFT_ARROW','A'], right:['RIGHT_ARROW','D'],
      dash:['C','SHIFT'], back:['ESC'], pause:['P']
    })) for (const key of keys) ig.input.bind(ig.KEY[key], action);
  }

  const floorY=200, countIn=4;

  function arena(track) {
    const data = Array.from({length:30},(_,i)=>Array(40).fill(i*8 >= floorY?1:0));
    for(const [x,y,w] of track.platforms) data[y/8].fill(12,x/8,(x+w)/8);
    return {entities:[{type:'EntityMegaran',x:149,y:136}], layer:[
      {name:'collision',tilesize:8,data},
      {name:'platforms',tilesize:16,tilesetName:'media/laserman.png',distance:1,
        data:Array.from({length:15},()=>Array(20).fill(0))}
    ]};
  }

  // Each row is one wave. Lowercase cues march along the deck.
  // Uppercase cues fly through the lane marked two beats earlier. A bar of
  // feedback locks onto a single column, then fires on its downbeat.
  const tracks=[{
    name:'MIXTAPE',audio:'smokeman',bpm:115,seconds:52,goals:[8500,17500,28000],
    platforms:[[40,152,64],[216,152,64],[128,104,64]],
    singles:[0,2,1,0,1,2,0,1],
    waves:['SOUND CHECK','FEEDBACK','CROSSFADE','ENCORE'],
    tips:['SURVIVE 4 WAVES  /  TAP FIRE ON BEAT','DODGE THE RED COLUMNS',
      'DASH INTO SHOTS TO PARRY','LAST WAVE  /  STAY ALIVE'],
    chart:[
      'r...l...R...l.r...L..r..',
      'L.r.!l..R.l.!R..r.L.!l..',
      'r.L.!r..X...l.R.!l..X.r.',
      'R.l.!R..X.!..r.L.!l.X...'
    ],
    air:[4,13,21,29,37,45,53,60,66,72,77,82,87,91,95],
    trains:[]
  },{
    name:'NIGHT SHIFT',audio:'nightshift',bpm:120,seconds:66,goals:[12000,25000,39000],
    platforms:[[24,152,64],[232,152,64],[80,104,64],[176,104,64]],
    singles:[1,2,0,3,1,0,2,1,3,0,1],
    waves:['PLATFORM B','THIRD RAIL','HALF TIME','LAST TRAIN'],
    tips:['TAP FIRE ON BEAT  /  JUMP THE TRAIN','4 ON BEAT  /  CHARGE YOUR DASH',
      'GOLD RECORDS HEAL AND BLAST','LAST TRAIN  /  STAY ALIVE'],
    chart:[
      'l...R..r ..l...R. r.L...l. ..R..L..',
      'L.r.!l.. R.l..r.. X...l.R. ...!r.L.',
      'r..L.... l...R.!r .L...r.L ..R.l.!r',
      'R.l.!r.L .r.L.!l. .R..X.!l ..r.R...'
    ],
    // The half-time breakdown opens space for the crossing. Every train
    // lands two beats after the corresponding chime in nightshift.py.
    air:[4,11,21,28,36,42,49,55,61,67,76,84,90,96,101,107,113,119,125],
    trains:[16,32,44,56,72,84,96,108,116,126]
  }];
  for(const track of tracks){
    track.chart=track.chart.map(row=>row.replace(/ /g,''));
    track.beatsPerWave=track.chart[0].length;
    track.endBeat=countIn+track.waves.length*track.beatsPerWave;
  }
  function queue(track) {
    const events=[];
    track.chart.forEach((row,w)=>[...row].forEach((note,i)=>{
      const beat = countIn+w*track.beatsPerWave+i;
      if(note==='.')return;
      for(const kind of note==='X'?['L','R']:[note])events.push({beat,kind,w});
    }));
    track.air.forEach((beat,i)=>events.push({beat,kind:'^',dir:i%2?1:-1}));
    track.trains.forEach((beat,i)=>events.push({beat,kind:'T',dir:i%2?1:-1}));
    return events.sort((a,b)=>a.beat-b.beat);
  }

  function warn(g,e) {
    const p=g.player;
    if(e.kind==='T'){
      e.x=e.dir===1?10:310;
      e.y=187;
    }else if(e.kind==='^'){
      e.x=e.dir===1?10:310;
      e.y=88;
    }else if(e.kind==='!') {
      e.x=max(16,min(304,round((p.pos.x+11)/8)*8));
    } else {
      e.dir=e.kind.toLowerCase()==='r'?-1:1;
      e.fly=e.kind===e.kind.toUpperCase();
      e.x=e.dir>0?10:310;
      e.y=e.fly?max(48,min(184,round(p.pos.y+15))):floorY-14;
    }
  }

  function jolt(g,dir,y) {
    const now=ig.Timer.time,last=g.jolts[g.jolts.length-1];
    // Two contacts in quick succession read as two beats of recoil. This
    // affects the drawn pose only. The dash and the song never stop.
    const start=last?max(now,last.at+.06):now;
    if(start-now<.1)g.jolts.push({at:start,dir,dy:y>g.player.pos.y+15?-1:1});
  }
  function award(g,enemy,shot) {
    const sync=shot.inTime;
    if(g.beat-g.lastKO>6)g.chain=0;
    g.chain++;
    g.lastKO=g.beat;
    g.longest=max(g.longest,g.chain);
    const value=(sync?200:100)*min(5,g.chain)*(enemy.upper?2:1);
    g.score+=value;
    g.kills++;
    if(enemy.upper)g.airKills++;
    const anim=enemy.currentAnim;
    const tile=anim===enemy.anims.flash?enemy.preHitTile:anim.tile;
    const kind=enemy.upper?'jet':enemy.cue.fly?'rotor':'block';
    const x=enemy.pos.x+enemy.size.x/2,y=enemy.pos.y+enemy.size.y/2,dir=shot.flip?-1:1;
    g.breaks.push({at:ig.Timer.time,kind,dir,x,y,value,
      sheet:anim.sheet,tile:tile||0,flip:anim.flip.x,
      left:enemy.pos.x-enemy.offset.x,top:enemy.pos.y-enemy.offset.y});
    if(!EncoreFeel.reduced()&&(shot.echo||g.player.dashTime>0))jolt(g,dir,y);
    const punch=g.cross;
    if(punch&&punch.shot===shot&&ig.Timer.time-punch.at<.105){
      punch.contact=max(.034,ig.Timer.time-punch.at);
      punch.x=g.player.pos.x;punch.y=g.player.pos.y;
    }
    EncoreFeel.heavy(enemy,dir);
  }

  function enemyClass(Base) {
    return Base.extend({
      // These actors move on rails so a pair crossing paths cannot shove
      // each other into an unmarked lane, or pin a player at a stage edge.
      xpVal:0, collides:ig.Entity.COLLIDES.LITE,
      checkAgainst:ig.Entity.TYPE.A,
      ignoreCollisionWith(){return true},
      // Keep these enemies eligible for the player's dash strike but disable
      // random campaign drops. All healing here is earned on the beat or deck.
      kill(){this.spawner=false;this.parent()},
      takeShot(shot){
        if(this._killed)return;
        const damage=shot.damage||ig.game.gameState.weaponPower;
        if(damage<this.health){
          this.parent(shot);
          return;
        }
        // Keep the source tile for the three bespoke breakups. The normal
        // campaign shot handler would replace it with a generic explosion.
        (this.upper?this.enemyHitC:this.cue.fly?this.enemyHitB:this.enemyHitA).play();
        this.receiveDamage(damage,shot);
        award(ig.game,this,shot);
      },
      draw(){
        const age=ig.Timer.time-this.struckAt;
        if(!(age>=0&&age<.15)||EncoreFeel.reduced())return this.parent();
        // Tilt away from the shot around the feet, then spring upright.
        const c=ig.system.context,s=ig.system.scale;
        const lean=-this.struckDir*.32*min(1,(.15-age)/.11);
        c.save();
        c.transform(1,0,lean,1,-lean*(this.pos.y+this.size.y)*s,0);
        this.parent();
        c.restore();
      },
      update() {
        const e=this.cue, age=ig.game.beat-e.beat;
        if(this.recoil>0)this.recoil-=ig.system.tick;
        const progress=age/(e.fly?7-e.w*.65:9-e.w*.8);
        if(progress>1){this.kill();return}
        this.pos.x=round(160+e.dir*(progress-.5)*360-this.size.x/2);
        this.pos.y=e.fly?e.y-9+round(3*sin(age*PI)):floorY-this.size.y;
        if(this.currentAnim===this.anims.flash&&this.currentAnim.loopCount) this.currentAnim=this.walk;
        this.currentAnim.update();
        if(e.fly)this.currentAnim.flip.x=this.flip;
      },
      check(other) {
        if(this._killed||other._killed)return;
        if(other instanceof EntityProjectile){
          this.takeShot(other);
          other.burst();
        } else if(other instanceof EntityMegaran) other.collideWith(this,'x');
      }
    });
  }

  // Shots travel the same paths as their dotted previews. The centre gap
  // is wider than a player on the side decks. A dash can reflect a
  // shot through the normal turret parry, and buster hits also cancel it.
  function pelletClass() {
    return EntityTinyturretprojectile.extend({
      size:{x:8,y:8}, pellet:true,
      update(){
        const f=(ig.game.beat-this.firedAt)/2.5;
        if(f>=1){
          EncoreFeel.impact(this.target,199,1,false);
          this.kill();return;
        }
        this.pos.x=this.originX+f*(this.target-this.originX)-4;
        this.pos.y=this.originY+f*(200-this.originY)-4;
      },
      check(other){
        if(this._killed||other._killed)return;
        if(other instanceof EntityProjectile){
          ig.game.score+=25;
          if(!other.inTime)other.burst();
          EncoreFeel.impact(this.pos.x+4,this.pos.y+4,1,true);
          this.kill();
        } else if(other instanceof EntityMegaran){
          other.collideWith(this,'x');this.kill();
        }
      },
      draw(){
        const c=ig.system.context,x=this.pos.x+4,y=this.pos.y+4;
        const dx=(this.target-this.originX)/24,dy=(200-this.originY)/24;
        c.save();c.scale(2,2);
        if(!Studio.motion.matches)for(let i=3;i>0;i--)disc(c,x-i*dx,y-i*dy,4-i,'#ff4b5b99');
        disc(c,x,y,6,'#390928');disc(c,x,y,5,'#ff3643');
        disc(c,x,y,4,'#ff9723');disc(c,x,y,2,'#fffbd3');
        box(c,x-1,y-4,2,2,cream);
        c.restore();
      }
    });
  }
  function pufferClass() {
    return enemyClass(EntityPufferFat).extend({
      upper:true,
      update(){
        const g=ig.game,age=g.beat-this.cue.beat,dir=this.cue.dir;
        if(age>=7){this.kill();return}
        // Swing in from the speakers, pause over the top deck, then
        // peel away through the opposite lower lane, within jump height.
        const approach=min(1,age/2.4),leave=max(0,(age-4.2)/2.8);
        const x=160+dir*(-193+161*sin(approach*PI/2)+221*leave*leave);
        const y=85+round(50*sin(PI*leave*.85)-21*sin(approach*PI));
        this.pos.x=round(x)-8;this.pos.y=y-11;
        this.currentAnim.update();this.currentAnim.flip.x=dir<0;
        if(age>=4&&!this.fired){
          this.fired=true;
          const [originX,originY]=[this.pos.x+8,this.pos.y+15];
          for(const target of this.targets){
            g.spawnEntity(Pellet,originX-4,originY-4,{
              target,originX,originY,firedAt:this.cue.beat+4,
              velocityX:0,velocityY:0
            });
          }
          EncoreFeel.impact(originX,originY,dir,false);
          g.fireballB.play();
        }
      },
      draw(){
        const c=ig.system.context,b=ig.game.beat-this.cue.beat;
        const x=this.pos.x+8,y=this.pos.y+15;
        if(b>=2.4&&!this.fired){
          c.save();c.scale(2,2);
          for(const target of this.targets){
            for(let n=1;n<=9;n++){
              const u=(n+(!Studio.motion.matches?b*3%1:0))/10;
              const dotX=x+(target-x)*u,dotY=y+(200-y)*u;
              box(c,dotX-1,dotY-1,3,3,'#5b0929a9');
              box(c,dotX-1,dotY-1,2,2,n%2?'#ff7652':'#ffce89');
            }
            box(c,target-5,198,11,2,coral);
          }
          c.restore();
          EncoreFeel.warning(this,8,-6,(4-b)*.52);
        }
        EncoreFeel.outline(this,'#390d37',1);
        this.parent();
      }
    });
  }
  // A gold single moves to a new deck every three bars. Climbing for it
  // trades a good firing line for a guaranteed heal and a score bonus.
  function single(g) {
    const slot=floor((g.beat-countIn)/12);
    if(slot<0||slot>=g.mix.singles.length||slot===g.collected)return;
    const [left,top,width]=g.mix.platforms[g.mix.singles[slot]];
    const x=left+width/2,y=top-16+round(!Studio.motion.matches?sin(PI*g.beat)*2:0);
    return {x,y,slot};
  }
  function collect(g) {
    const a=single(g),p=g.player;
    if(!a||p._killed||abs(p.pos.x+11-a.x)>19||abs(p.pos.y+15-a.y)>23)return;
    g.collected=a.slot;
    const heal=min(g.gameState.maxHealth-p.health,10);
    p.health+=heal;
    g.score+=500;
    g.powerUp.play();
    g.drop={x:a.x,y:a.y,beat:g.beat};
    EncoreFeel.pickup(p,heal?'+500  +'+heal+' HP':'+500');
  }

  // The moving edge of a gold record's pulse cancels fire and hits all
  // enemies in range once. The player can chase it to open a new lane.
  function blast(g){
    const d=g.drop;
    if(!d)return;
    const f=min(1,(g.beat-d.beat)/1.25);
    d.radius=132*(1-(1-f)*(1-f));
    for(const e of g.getEntitiesByType(EntityEnemy)){
      if(e.lastDrop===d)continue;
      const dx=e.pos.x+e.size.x/2-d.x,dy=e.pos.y+e.size.y/2-d.y;
      if(dx*dx+dy*dy>d.radius*d.radius)continue;
      e.lastDrop=d;
      if(e.pellet){
        EncoreFeel.impact(d.x+dx,d.y+dy,1,true);e.kill();g.score+=25;
      }else e.takeShot({flip:dx<0,damage:10,accent:true});
    }
    if(f===1)g.drop=null;
  }

  // Four timed shots bank a single power dash. Missing a beat breaks
  // the healing streak but leaves the banked shots intact.
  function powerDash(g,fresh) {
    const p=g.player;
    if(fresh&&g.charge===4){
      g.charge=0;
      g.dashCount++;
      g.echo={x:p.pos.x+11,y:p.pos.y+15,dir:p.flip?-1:1,beat:g.beat};
      g.fireballD.play();
    }
    const q=g.echo;
    if(!q)return;
    q.t=min(1,(g.beat-q.beat)/1.18);
    q.reach=15+226*q.t;
    q.radius=15+29*min(1,q.t*2.8);
    q.front=q.x+q.dir*q.reach;
    for(const e of g.getEntitiesByType(EntityEnemy)){
      if(e.lastEcho===q||e._killed)continue;
      const dy=abs(e.pos.y+e.size.y/2-q.y);
      if(dy>q.radius+e.size.y/2)continue;
      const arc=q.front-q.dir*14*(min(1,dy/q.radius)**2);
      if(abs(e.pos.x+e.size.x/2-arc)>15+e.size.x/2)continue;
      e.lastEcho=q;
      if(e.pellet){
        EncoreFeel.impact(e.pos.x+4,e.pos.y+4,q.dir,true);e.kill();g.score+=25;
      }else e.takeShot({flip:q.dir<0,damage:20,accent:true,inTime:true,echo:true});
    }
    if(q.t===1)g.echo=null;
  }

  // A carriage takes four beats to traverse the whole platform. It has a
  // shorter collision body than the painted nose and never pushes a player.
  function express(g) {
    const e=g.train;
    if(!e)return;
    const t=(g.beat-e.beat)/4;
    if(t>=1){g.train=null;return}
    e.x=round(160+e.dir*(t-.5)*384);
    const p=g.player,q=g.echo;
    if(q&&abs(q.front-e.x)<43&&abs(q.y-188)<q.radius+9){
      g.train=null;
      g.score+=750;
      g.trainsBroken++;
      if(!EncoreFeel.reduced())jolt(g,q.dir,188);
      EncoreFeel.pickup(p,'+750');
      EncoreFeel.parry(e.x,185);
      if(!Studio.motion.matches)g.impacts.push({at:ig.Timer.time,dir:q.dir,x:e.x,y:186,hot:true});
      return;
    }
    const distance=abs(p.pos.x+11-e.x);
    if(distance>=36)return;
    if(p.pos.y+p.size.y>178){
      e.touched=true;
      g.beam.pos.x=e.x-g.beam.size.x/2;
      p.collideWith(g.beam,'x');
    }else if(distance<12&&!e.touched&&!p.standing&&p.dashTime<=0){
      e.touched=true;
      g.score+=250;g.vaults++;
      EncoreFeel.pickup(p,'VAULT +250');
    }
  }

  let flyer, walker, Puffer, Pellet;
  function spawn(g,e) {
    if(e.kind==='^'){
      const targets=e.dir===1?[16,68,199,247,295]:[25,73,121,252,304];
      g.spawnEntity(Puffer,e.x,e.y,{cue:e,targets,health:10});
      return;
    }
    const enemy=g.spawnEntity(e.fly?flyer:walker,e.x,e.y,{
      cue:e,health:e.fly?10:(e.w<2?10:15),flip:e.dir>0
    });
    if(!e.fly) {
      enemy.size={x:18,y:27};enemy.offset={x:0,y:0};
      enemy.currentAnim=e.dir>0?enemy.anims.walkright:enemy.anims.walkleft;
    }
    enemy.walk=enemy.currentAnim;
  }
  function conduct(g) {
    const b=Encore.pulse(g);
    // The audio clock is authoritative. If audio is unavailable we can
    // still play the same chart against the visual beat.
    const raw=b.index+b.delta*b.bpm/60;
    if(raw>g.clock){
      g.clock=raw;g.stall=0;
    }else g.stall+=ig.system.tick;
    if(g.stall>.35)g.beat+=ig.system.tick*b.bpm/60;
    else g.beat=max(g.beat,raw);
    if(g.beat>=g.mix.endBeat){finish(g,true);return}
    const wave=max(0,floor((g.beat-countIn)/g.mix.beatsPerWave));
    if(wave>g.wave){
      g.wave=wave;
      g.score+=500;
      const heal=min(10,g.gameState.maxHealth-g.player.health);
      if(heal>0){
        g.player.health+=heal;
        EncoreFeel.pickup(g.player,'+'+heal+' HP');
      }
      g.gameItem.play();
    }
    for(const e of g.events){
      const age=g.beat-e.beat;
      if(age<-2)break;
      if(age>1)continue;
      if(e.x==null)warn(g,e);
      if(age<0)continue;
      if(!e.sent){
        e.sent=true;
        if(e.kind==='T')g.train=e;
        else if(e.kind!=='!')spawn(g,e);
        else EncoreFeel.impact(e.x,floorY,1,true);
      }
      if(e.kind==='!'&&age<.57&&abs(g.player.pos.x+11-e.x)<23){
        // Use the normal damage, knockback, dash and recovery rules.
        g.beam.pos.x=e.x-g.beam.size.x/2;
        g.player.collideWith(g.beam,'x');
      }
    }
  }

  function pause(g) {
    if(g.paused||g.deadAt)return;
    g.paused=true;g.cursor=0;
    ig.Timer.timeScale=0;ig.music.pause();
  }
  function finish(g,won) {
    g.deadAt=null;
    pause(g);
    g.finished=true;g.won=won;
    g.resultAt=performance.now();
    if(won){
      g.score+=500+10*g.player.health;
      g.powerUp.play();
    }
    record(g);
  }
  function menu(g) {
    const exit=ig.input.pressed('back');
    const next=ig.input.pressed('down')?1:ig.input.pressed('up')?-1:0;
    const size=g.finished?3:4;
    if(next){
      g.cursor=(g.cursor+next+size)%size;
      g.selectSFX.play();
    }
    let choice;
    if(exit)choice=g.finished?3:0;
    else if(ig.input.pressed('pause')&&!g.finished)choice=0;
    else if(ig.input.pressed('jump')||ig.input.pressed('fire'))choice=g.cursor+(g.finished?1:0);
    if(choice==null)return;
    ig.Timer.timeScale=1;g.selectSFX.play();
    if(choice===0){g.paused=false;ig.music.play()}
    else if(choice===1)start(g.song);
    else if(choice===2)start(1-g.song);
    else ig.system.setGame(StartScreen);
  }

  // Reuse the supplied poses on the existing shot and damage clocks. Only
  // the draw call sees the offset and tile, never the actor or its hitbox.
  function drawPlayer(p,c) {
    const g=ig.game,hurt=p.hurtTime>0;
    const shot=p.firePose>0&&!p.warping&&p.dashTime<=0;
    const dash=p.dashTime>0,now=ig.Timer.time;
    const hit=g.jolts[g.jolts.length-1]?.at<=now?g.jolts[g.jolts.length-1]:g.jolts[0];
    const contact=hit&&now>=hit.at&&now-hit.at<.135;
    const cross=g.cross,age=cross?now-cross.at:1;
    const swing=!!cross&&age<cross.contact+.157&&!p.warping;
    const recoil=!EncoreFeel.reduced()&&(hurt||shot||dash||contact||swing);
    const pose=recoil?Object.create(p):p;
    c.save();
    if(recoil){
      pose.currentAnim=Object.create(p.currentAnim);
      let x,y;
      if(hurt) {
        // Throw the feet forward, then brace before control returns.
        const kick=min(1,p.hurtTime/.1);
        pose.currentAnim.tile=p.hurtTime>.06?16:15;
        x=Math.sign(p.vel.x)*round(7*kick);
        y=-round(4*kick);
      } else if(dash||contact){
        const s=ig.system.scale,dir=p.flip?-1:1;
        // Keep the trail in world space while the body coils and releases.
        if(p.dashTrail.length){
          const trail=Object.create(p);
          trail.dashTime=0;
          EncoreFeel.dashTrail(trail);
          pose.dashTrail=[];
        }
        const coil=dash?max(0,(p.dashTime-.087)/.063):0;
        const punch=contact?min(1,1.47*(1-(now-hit.at)/.135)):0;
        const stretch=dash?sin(PI*(1-p.dashTime/.15)):0;
        // Use the extended atlas when present. A planted shoulder on a
        // strike resets the silhouette even in the middle of a long dash.
        pose.currentAnim.tile=p.anims.pose28
          ? (contact?(punch>.65?37:38):coil>.36?27:28)
          : (contact?13:coil>.42?7:8);
        x=round(dir*(-5*coil+2*stretch)-(contact?hit.dir*6*punch:0));
        y=contact?round(hit.dy*4*punch):0;
        const footX=round(p.pos.x+11)*s,footY=round(p.pos.y+30)*s;
        c.translate(footX,footY);
        c.transform(1+.09*stretch+.06*coil-.11*punch,0,
          -dir*(.14*stretch-.11*punch),1-.18*coil-.08*stretch+.1*punch,0,0);
        c.translate(-footX,-footY);
        if(dash&&g.echo)pose.dashTime=0;
      } else if(swing){
        // Plant the fist at the hit point for three frames. The stage
        // and the actual player both keep moving on the music clock.
        const d=cross.dir,t=age-cross.contact,s=ig.system.scale;
        const wind=age<.034,hold=t<.055;
        const kick=hold?0:sin(PI*((t-.055)/.102)**.63);
        const lean=d*(wind ? .17 : hold ? -.19 : .25*kick);
        pose.currentAnim.tile=wind?29:hold?32:kick>.47?20:23;
        pose.currentAnim.flip={x:d<0,y:false};
        pose.offset=d<0?p.offsetLeft:p.offsetRight;
        c.transform(1,0,lean,1,-lean*(p.pos.y+26)*s,0);
        x=wind?-4*d:hold?round(d*4+max(-6,min(6,cross.x-p.pos.x))):-round(d*6*kick);
        y=wind?3:hold?round(max(-5,min(5,cross.y-p.pos.y))):-round(4*kick);
      } else {
        // Tuck, extend, then settle into the direction of flight.
        const kick=min(1,p.firePose/.115);
        if(!p.standing)pose.currentAnim.tile=p.anims.pose31
          ? (p.firePose>.115?34:p.firePose>.055?32:p.vel.y>0?33:31)
          : (p.firePose>.115?12:p.firePose>.055?14:p.vel.y>0?13:11);
        // Let the shoulders snap back while the boots stay planted.
        const dir=p.flip?1:-1,lean=-dir*.18*kick*kick;
        c.transform(1,0,lean,1,-lean*(p.pos.y+p.size.y)*ig.system.scale,0);
        x=dir*round((p.standing?1:4)*kick*kick);
        y=p.standing?0:-round(2*kick);
      }
      c.translate(x*ig.system.scale,y*ig.system.scale);
      if(!hurt&&(dash||contact))EncoreFeel.outline(pose,contact?'#fffdb1':'#b9ffff',1);
    }
    if(!hurt&&!contact&&p.dashTime<=0&&!p.warping)
      EncoreFeel.outline(pose,p.landTime>0?'#fff6c7':'#9cffff',p.invincible||p.pos.y>120?1:.75);
    pose.draw();
    c.restore();
  }

  function setup() {
    flyer=enemyClass(EntityCastrocopter);
    walker=enemyClass(EntityLaserBlockhead);
    Puffer=pufferClass();Pellet=pelletClass();
    Mode=MyGame.extend({
      mixtape:true,done_loading:true,
      beat:0,clock:-1,stall:0,wave:0,score:0,chain:0,lastKO:-10,longest:0,
      charge:0,dashCount:0,trainsBroken:0,vaults:0,good:0,goodAt:-10,
      rhythm:0,bestChain:0,lastBeat:null,flashBeat:-10,kills:0,airKills:0,perfect:0,
      init(){
        controls();
        this.song=selected;
        this.mix=tracks[selected];
        this.track=['Mixtape',this.mix.audio,'SIDE B'];
        this.gameState={...this.defaultGameState,lives:1,maxHealth:60,weaponRange:202,has_double_jump:1};
        ig.Game.prototype.loadLevel.call(this,arena(this.mix));
        // The skyline pans under a fixed stage. Its camera has no actors
        // so the distant lighting never produces offset shadows on stage.
        this.skyline={screen:{x:0,y:0},track:this.track,entities:[],
          backgroundMaps:this.backgroundMaps,collisionMap:this.collisionMap};
        this.player=this.getEntitiesByType(EntityMegaran)[0];
        this.player.makeInvincible(1.5);
        this.player.invincibleDelayNormal=1.3;
        this.player.onDeath=()=>{};
        this.impacts=[];
        this.breaks=[];
        this.jolts=[];
        this.events=queue(this.mix);
        this.high=best(this.song);
        this.beam=new EntityEnemy(0,0,{spawner:false});
        ig.music.stop();
        Encore.music(this.track[1]);
      },
      spawnEntity(type,x,y,settings){
        const entity=this.parent(type,x,y,settings);
        if(type!==EntityProjectile||entity.reflected)return entity;
        const p=this.player;
        if(!p.standing&&p.anims.pose29&&!EncoreFeel.reduced()){
          const dir=entity.flip?-1:1;
          for(const e of this.entities){
            if(!e.cue||e._killed||e.health<=0)continue;
            const dx=dir*(e.pos.x+e.size.x/2-p.pos.x-11);
            if(dx<2||dx>43||abs(e.pos.y+e.size.y/2-y)>18)continue;
            this.cross={at:ig.Timer.time,shot:entity,dir,contact:.034,x:p.pos.x,y:p.pos.y};
            break;
          }
        }
        if(this.flashBeat===ig.Timer.time&&this.lastBeat!==this.paidBeat) {
          this.paidBeat=this.lastBeat;
          entity.inTime=true;
          this.perfect++;
          if(this.goodBeat!==this.paidBeat)this.charge=min(4,this.charge+1);
          this.score+=25;
          this.strike={x:x+(entity.flip?0:6),y:y+4,dir:entity.flip?-1:1,at:ig.Timer.time};
        }else if(p?.fireBuffer>0&&ig.music.currentTrack&&!ig.music.currentTrack.paused){
          // A near miss still powers a shot and fills the dash meter, but
          // only true on-beat taps count for the streak and double score.
          const time=ig.music.currentTrack.currentTime-max(0,.115-p.fireBuffer);
          const b=Encore.pulse(this,time-Soundcheck.shift);
          if(abs(b.delta)<=.15&&b.index!==this.paidBeat&&b.index!==this.goodBeat){
            this.goodBeat=b.index;
            this.goodAt=ig.Timer.time;
            this.good++;
            entity.damage=max(10,entity.damage);
            this.charge=min(4,this.charge+1);
          }
        }
        return entity;
      },
      update(){
        if(this.paused){menu(this);return}
        if(this.deadAt){
          if(ig.Timer.time>=this.deadAt)finish(this,false);
          else ig.Game.prototype.update.call(this);
          return;
        }
        if(ig.input.pressed('pause')||ig.input.pressed('back')){pause(this);return}
        const p=this.player,hp=p.health,fall=p.vel.y,dash=p.dashTime>0,score=this.score;
        conduct(this);
        if(this.paused)return;
        ig.Game.prototype.update.call(this);
        p.pos.x=max(4,min(294,p.pos.x));
        if(p.pos.y<43){p.pos.y=43;p.vel.y=max(p.vel.y,0)}
        if(!p._killed){
          powerDash(this,!dash&&p.dashTime>0);
          express(this);
        }
        if(fall>102&&p.standing&&!p.warping)
          this.landing={x:p.pos.x+11,y:p.pos.y+p.size.y,at:ig.Timer.time};
        while(this.impacts.length&&ig.Timer.time-this.impacts[0].at>.28)this.impacts.shift();
        while(this.breaks.length&&ig.Timer.time-this.breaks[0].at>.83)this.breaks.shift();
        while(this.jolts.length&&ig.Timer.time-this.jolts[0].at>.135)this.jolts.shift();
        if(p.health<hp||this.beat-this.lastKO>6)this.chain=0;
        collect(this);blast(this);
        if(this.score>score)this.scored={at:ig.Timer.time,gain:this.score-score};
        if(p._killed)this.deadAt=ig.Timer.time+.45;
      },
      draw(){
        const c=ig.system.context;
        EncoreFeel.shake(this,c);
        this.skyline.screen.x=!Studio.motion.matches?(this.player.pos.x-149)*.33:0;
        if(this.song===0)EncoreWorld.back(this.skyline,c);
        stage(this,c);
        for(const actor of this.entities)if(actor!==this.player&&!actor._killed)actor.draw();
        drawBreakups(this,c);
        const p=this.player;
        // Keep the recoil and the first countershot legible when a bot
        // bursts on top of the player during damage recovery.
        const foreground=p.invincible&&p.invincibleTimer.target===p.invincibleDelayNormal&&p.hurtTime>-.25;
        if(!p._killed&&!foreground)drawPlayer(p,c);
        EncoreFeel.draw(this,c);
        if(!p._killed&&foreground)drawPlayer(p,c);
        hud(this,c);
        if(this.paused)overlay(this,c);
      }
    });
  }
  function start(song=0){
    if(!Mode)setup();
    selected=song===1?1:0;
    ig.Timer.timeScale=1;
    ig.system.setGame(Mode);
  }

  function box(c,x,y,w,h,color){
    c.fillStyle=color;c.fillRect(round(x),round(y),round(w),round(h));
  }
  function poly(c,points,color){
    c.fillStyle=color;c.beginPath();
    for(const [x,y] of points)c.lineTo(round(x),round(y));
    c.closePath();c.fill();
  }
  function disc(c,x,y,r,color){
    for(let i=-r;i<=r;i++){
      const d=round(Math.sqrt(r*r-i*i));
      box(c,x-d,y+i,2*d+1,1,color);
    }
  }
  function showDrop(c,d) {
    if(!d)return;
    const {x,y,radius:r}=d;
    const u=1-r/132;
    c.save();
    c.globalAlpha=min(1,u*3);
    const light=c.createRadialGradient(x,y,max(0,r-18),x,y,r+1);
    light.addColorStop(0,'#4bd7ff00');
    light.addColorStop(.86,'#30ffde7d');
    light.addColorStop(1,'#30ffde00');
    box(c,x-r,y-r,r*2,r*2,light);
    for(let i=0;i<(!Studio.motion.matches?24:8);i++){
      const angle=i*PI/(!Studio.motion.matches?12:4)+(!Studio.motion.matches?r*.01:0);
      const dx=cos(angle),dy=sin(angle);
      const spread=!Studio.motion.matches?(i%4)*4:0;
      const px=x+(r+spread)*dx,py=y+(r+spread)*dy;
      box(c,px-2,py-2,5,5,ink);
      box(c,px-1,py-1,3,3,i%2?mint:gold);
      if(!Studio.motion.matches){
        for(let j=1;j<8;j++)box(c,px-j*dx,py-j*dy,1,1,cream);
        if(!(i%3)){
          box(c,px-4,py,9,1,cream);box(c,px,py-4,1,9,cream);
        }
      }
    }
    c.restore();
  }
  function slab(c,x,y,w,h,color,slant=8){
    poly(c,[[x+slant,y],[x+w,y],[x+w-slant,y+h],[x,y+h]],color);
  }
  function text(c,label,x,y,size,color,align='left',width=640,font='Bits'){
    c.fillStyle=color;c.textAlign=align;c.textBaseline='alphabetic';
    c.font=size+'px '+font;c.fillText(label,x,y,width);
  }
  function deck(c,x,y,w,beat,hot) {
    // Each instrument shares a bright, flat landing edge exactly at y.
    c.save();c.translate(x,y);
    box(c,0,0,w,13,ink);
    if(x<100){
      // Amber cassette with two moving reels and a tape window.
      box(c,1,2,62,10,'#a44d38');box(c,2,3,60,8,'#f49d46');
      box(c,8,3,48,9,'#472340');box(c,14,4,36,6,ink);
      for(const u of [15,49]){
        disc(c,u,7,5,ink);disc(c,u,7,4,'#d89154');disc(c,u,7,3,ink);
        for(let j=0;j<3;j++){
          const a=beat*PI+j*2*PI/3;
          box(c,u+cos(a)*2,7+sin(a)*2,1,1,cream);
        }
        box(c,u,7,1,1,mint);
      }
      box(c,23,5,18,4,'#79374d');box(c,25,6,14,2,hot?cream:gold);
      for(let k=0;k<5;k++)box(c,26+k*3,6,1,1,ink);
      for(const u of [4,59])box(c,u,6,1,2,ink);
      poly(c,[[14,15],[18,11],[46,11],[50,15]],ink);
      box(c,21,12,22,1,'#c15a49');
    }else if(x>200){
      // Violet synth. The depressed key walks with the downbeat.
      box(c,1,2,62,10,'#833881');box(c,2,3,60,8,'#391e54');
      for(let k=0;k<14;k++){
        const active=(floor(beat)*4)%14===k;
        box(c,10+3*k,4,2,active?5:7,active?mint:'#d3b8d3');
      }
      for(const u of [0,1,3,4,5,7,8,10,11,12])box(c,12+u*3,4,2,4,'#190f2b');
      for(let n=0;n<3;n++)box(c,4,4+n*2,4,1,n===floor(beat)%3?cream:'#f05896');
      disc(c,57,7,3,ink);disc(c,57,7,2,'#df629d');box(c,57,5,1,2,cream);
      for(const u of [2,52])box(c,u,13,10,2,ink);
    }else{
      // The hanging mixer has bevelled end caps and a stereo level meter.
      poly(c,[[0,9],[64,9],[56,17],[8,17]],ink);
      box(c,4,3,56,10,'#324862');box(c,7,4,50,8,ink);
      for(let k=0;k<12;k++){
        const h=1+floor(3*abs(sin(k*.75+beat*1.35)));
        for(let n=0;n<h;n++)
          box(c,9+k*4,10-2*n,3,1,n===3?'#ff6549':n===2?gold:mint);
      }
      box(c,11,14,42,1,'#266486');box(c,24,14,16,1,hot?cream:mint);
      for(const u of [1,59]){
        box(c,u,3,4,7,'#396c90');box(c,u+1,4,2,3,'#8dd2cf');
      }
    }
    box(c,0,0,w,1,cream);
    box(c,1,1,w-2,2,hot?cream:x<100?gold:x>200?'#ff76ab':mint);
    c.restore();
  }

  function impactEffects(g,c){
    if(Studio.motion.matches)return;
    const now=ig.Timer.time;
    // Resolve the white core first, then send directional streaks beyond
    // the sprite fragments without holding up the music clock.
    for(const h of g.impacts){
      const t=(now-h.at)/.28,r=(1-(1-t)**3)*(h.hot?36:26);
      c.save();c.globalAlpha=1-t*t;
      for(let k=0;k<9;k++){
        const a=k*2*PI/9,ux=cos(a)+h.dir*.33,uy=sin(a)*.81;
        const length=(1-t)*(k%2?10:7);
        for(let j=0;j<length;j++)
          box(c,h.x+ux*(r-j),h.y+uy*(r-j),2,2,j<2?cream:h.hot?mint:gold);
      }
      c.restore();
    }
    const s=g.strike,l=g.landing;
    if(s&&now-s.at<.11){
      const t=(now-s.at)/.11;
      for(let i=-7;i<=7;i++){
        const dx=round((1-t)*11-i*i*.09);
        box(c,s.x+dx*s.dir,s.y+i,2,1,abs(i)<5?cream:mint);
      }
    }
    if(l&&now-l.at<.22){
      const t=(now-l.at)/.22;
      for(const dir of [-1,1]){
        const u=l.x+dir*(6+t*23);
        box(c,u-5,l.y-1,10,2,t<.45?cream:mint);
        for(let n=0;n<4;n++)
          box(c,u+dir*n*2,l.y-2-(n+1)*2*sin(t*PI),2,1,n%2?mint:cream);
      }
    }
  }

  // Split the original sprite along its mechanical joints. Fragments are
  // cosmetic, with no lingering actor, collider or damage after a knockout.
  function fragment(c,h,sx,sy,w,height,dx,dy,angle){
    const a=h.sheet,image=a.image,s=ig.system.scale;
    const left=h.tile*a.width%image.width,top=floor(h.tile*a.width/image.width)*a.height;
    c.save();
    c.translate(round(h.left+(h.flip?a.width-sx-w/2:sx+w/2)+dx),round(h.top+sy+height/2+dy));
    c.rotate(angle);
    if(h.flip)c.scale(-1,1);
    c.drawImage(image.data,(left+sx)*s,(top+sy)*s,w*s,height*s,
      -floor(w/2),-floor(height/2),w,height);
    c.restore();
  }
  function burstStar(c,x,y,r,color){
    if(r<=0)return;
    const d=round(r*.32);
    for(let i=-r;i<=r;i++){
      const w=max(0,round(d*(1-abs(i/r))**3));
      box(c,x-w-1,y+i,w*2+3,1,color);
      box(c,x+i,y-w-1,1,w*2+3,color);
    }
    box(c,x-r,y,2*r+1,1,cream);box(c,x,y-r,1,2*r+1,cream);
    disc(c,x,y,d,'#fff');
  }
  function breakup(c,h,t){
    const d=h.dir,b=min(1,t/.055),u=max(0,t-.055);
    const x=round(h.x+6*d*b),y=round(h.y-3*b);
    c.save();
    c.globalAlpha=min(1,max(0,(.45-t)*8));
    if(t<.055){
      fragment(c,h,0,0,h.sheet.width,h.sheet.height,x-h.x,y-h.y,b*d*.12);
      // The strike appears on the near edge before the casing opens.
      burstStar(c,x-d*7,y,round(5+5*b),gold);
    }else if(h.kind==='rotor'){
      // Rotor spins free while the two body halves tumble down.
      fragment(c,h,0,0,36,11,d*(6+u*75),u*(u*150-111)-3,d*u*16);
      fragment(c,h,0,11,16,25,d*6-u*81,-3+u*(255*u-88),-u*8);
      fragment(c,h,16,11,20,25,d*6+u*94,-3+u*(240*u-56),u*10);
      if(u<.24){
        halo(c,x,y,26,'#34e9da');
        for(let k=0;k<4;k++){
          for(let j=0;j<16;j++){
            const a=k*PI/2+u*9-j*.055,r=(10+u*104)*(1-j*.016);
            box(c,x+r*cos(a),y+r*sin(a)*.56,j<5?3:1,j<5?2:1,j<5?cream:mint);
          }
        }
      }
      burstStar(c,x,y,round(15-u*104),mint);
    }else if(h.kind==='jet'){
      // A vented fuel cell blows its cap up and its nozzle down through
      // two concentric orange pressure rings.
      fragment(c,h,0,0,16,9,d*(6+u*61),-3+u*(276*u-172),u*12*d);
      fragment(c,h,0,9,16,7,d*(6-u*72),-3+u*(258*u-46),-u*12*d);
      fragment(c,h,0,16,16,14,d*(6+u*36),-3+u*(110*u+104),u*5*d);
      if(u<.28){
        halo(c,x,y,30,'#ff5723');
        for(let k=0;k<2;k++){
          const f=u*4.5-k*.37;
          if(f<0||f>=1)continue;
          const r=round(4+25*(1-(1-f)**2)),w=round(1+(1-f)*5);
          for(let j=-r;j<=r;j++){
            const outer=round(Math.sqrt(r*r-j*j));
            const inner=round(Math.sqrt(max(0,(r-w)**2-j*j)));
            for(const side of [-1,1]){
              box(c,x+(side<0?-outer:inner),y+j,outer-inner+1,1,k?gold:'#ff642d');
              if(outer-inner>1)box(c,x+side*inner,y+j,1,1,cream);
            }
          }
        }
      }
      burstStar(c,x,y,round(19-u*102),'#ff9c3f');
    }else{
      // Heavy blocks crack in two, then bounce off the deck.
      for(const side of [-1,1]){
        const v=side===1?90:119;
        const height=u*(490*u-v),drop=height<7?height:7-abs(sin((height-7)*.135))*5;
        fragment(c,h,side<0?0:9,0,9,18,d*6+side*87*u,drop-3,side*u*11);
        fragment(c,h,side<0?0:9,18,9,9,d*6+side*150*u,-3-abs(sin(u*15))*6,side*u*19);
        for(let j=0;j<6;j++){
          const a=u*(82+14*j),v=sin(PI*min(1,3*u));
          box(c,x+side*a,194-(8+j*3)*v,3,2,j%2?'#ff93e7':'#cc56ef');
        }
      }
      burstStar(c,x,y,round(18-u*116),'#ff69cc');
    }
    c.restore();
  }
  function drawBreakups(g,c){
    if(!g.breaks.length)return;
    c.save();c.scale(ig.system.scale,ig.system.scale);
    c.beginPath();c.rect(0,23,320,177);c.clip();
    const now=ig.Timer.time,reduced=EncoreFeel.reduced();
    for(const h of g.breaks){
      const t=now-h.at;
      if(!reduced&&t<.45)breakup(c,h,t);
    }
    c.restore();
    const placed=[];
    for(const h of g.breaks){
      const age=now-h.at-(reduced ? .035 : .205);
      if(age<0||age>.62)continue;
      const label='+'+h.value,x=max(24,min(296,round(h.x+h.dir*7)));
      let y=max(31,min(190,round(h.y-21-(reduced?0:age*25))));
      const px=g.player.pos.x+11,py=g.player.pos.y+14;
      if(abs(px-x)<34&&abs(py-y)<26)y=py>62?py-29:py+27;
      for(const z of placed)if(abs(z.x-x)<43&&abs(z.y-y)<13)y+=y<51?14:-14;
      y=max(31,min(194,round(y)));
      placed.push({x,y});
      c.save();
      c.globalAlpha=reduced?1:min(1,(.62-age)*8);
      const color=h.kind==='jet'?gold:h.kind==='rotor'?mint:'#ff9ddb';
      const w=label.length*9+10;
      box(c,x*2-w/2,y*2-12,w,22,ink);
      box(c,x*2-w/2,y*2-12,3,22,color);
      text(c,label,x*2,y*2+4,15,cream,'center',w-7);
      c.restore();
    }
  }

  function drawPower(g,c){
    const p=g.player,q=g.echo;
    if(!q){
      // Four small notches under the boots match the meter on the HUD.
      if(g.charge!==4||p._killed||p.hurtTime>0||p.warping)return;
      const x=round(p.pos.x+11),y=round(p.pos.y+29);
      for(let i=0;i<4;i++){
        const u=x-9+i*5;
        box(c,u-1,y-1,6,4,ink);box(c,u,y,4,2,gold);box(c,u+1,y,2,1,cream);
      }
      return;
    }
    c.save();
    c.translate(round(q.front),round(q.y));c.scale(q.dir,1);
    const r=round(q.radius);
    c.globalAlpha=min(1,(1-q.t)*5);
    // The collision check uses this same parabolic leading edge. The
    // low contrast tail is decoration and does not hide enemies.
    for(let y=-r;y<=r;y++){
      const f=1-(y/r)**2, x=round(14*f)-14;
      const w=round(10*f);
      if(!Studio.motion.matches){
        box(c,x-w-42*f,y,42*f,1,'#26ddeb3d');
        if(!(y%4))box(c,x-w-26*f,y,26*f,1,'#29bbd9a1');
        box(c,x-w-16,y,2,1,'#24e5ce');
      }
      box(c,x-w-3,y,w+7,1,'#112654');
      box(c,x-w-2,y,w+5,1,'#1d96f5');
      box(c,x-w+1,y,w+1,1,mint);
      box(c,x-round(w*.47),y,1+round(w*.47),1,cream);
      box(c,x+2,y,1,1,gold);
    }
    if(!Studio.motion.matches)for(let i=0;i<13;i++){
      const t=(q.t*2+i*.37)%1;
      const x=-11-t*61,y=(i%2?1:-1)*(r*(i/14)+t*12);
      box(c,x-3,y,7,1,i%3?mint:gold);box(c,x,y-1,1,3,cream);
    }
    c.restore();
  }

  function drawExpress(c,e,t){
    c.save();
    c.translate(e.x,175);c.scale(e.dir,1);
    if(!Studio.motion.matches){
      const light=c.createLinearGradient(23,0,67,0);
      light.addColorStop(0,'#ffbf537d');light.addColorStop(1,'#ffb13700');
      poly(c,[[22,13],[67,3],[67,24],[22,16]],light);
      for(let i=0;i<6;i++)box(c,-26-(13*i+t*42)%42,4+3*i,24,1,i%3?'#df276677':'#fa8e4988');
    }
    // A scarlet two-door express. Its dark wheel arches and raised
    // pantograph keep the silhouette separate from the violet set.
    poly(c,[[-29,23],[-29,5],[-25,1],[16,1],[23,4],[29,14],[29,23]],ink);
    poly(c,[[-27,20],[-27,6],[-24,3],[16,3],[21,6],[27,15],[27,20]],'#c41947');
    box(c,-22,0,30,3,ink);box(c,-20,1,26,2,'#7a2645');
    box(c,-24,3,41,2,'#ff6c4f');
    box(c,-27,13,53,3,'#ff9955');box(c,-27,14,53,1,'#fff298');
    poly(c,[[12,5],[19,5],[24,13],[12,13]],ink);
    poly(c,[[13,6],[18,6],[22,12],[13,12]],'#f68b36');
    poly(c,[[16,6],[18,6],[21,11],[19,11]],'#fff0a2');
    for(const u of [-24,-14,1]){
      box(c,u,5,9,9,ink);box(c,u+1,6,7,6,'#583261');
      box(c,u+1,6,7,2,'#ff9663');box(c,u+5,6,1,6,'#ffed98');
    }
    box(c,-5,5,5,15,ink);box(c,-4,7,3,12,'#ff543e');box(c,-4,7,3,5,'#742344');
    for(const u of [-19,-11,9,17]){
      disc(c,u,21,4,ink);disc(c,u,21,2,'#8d4850');
      box(c,u-1,20,2,2,'#f9954f');
    }
    box(c,-27,17,52,2,'#6e183d');box(c,19,16,8,2,cream);
    box(c,22,19,7,2,gold);box(c,24,13,4,3,cream);
    for(let k=0;k<3;k++){
      const u=-21+k*7;
      box(c,u,14,4,1,ink);
    }
    if(!Studio.motion.matches)for(let i=0;i<9;i++){
      const a=(t*2+i*.371)%1,u=-18-a*35,v=23-5*sin(PI*a);
      box(c,u-3,v,5,1,i%2?gold:coral);box(c,u,v,1,1,cream);
    }
    c.restore();
  }

  function crossing(c,e,age){
    const dir=e.dir;
    box(c,0,178,320,22,'#ff263229');
    box(c,0,199,320,2,'#ff4439');
    for(let i=0;i<12;i++){
      const x=i*29+(!Studio.motion.matches?dir*age*29%29:0);
      for(let k=-4;k<=4;k++)box(c,x-dir*abs(k),188+k,3,1,'#ff6b4f91');
    }
    c.save();c.translate(dir>0?0:320,0);c.scale(dir,1);
    box(c,0,171,39,29,ink);box(c,0,172,37,2,coral);
    box(c,0,197,36*(1+age/2),2,gold);
    for(let k=0;k<3;k++){
      for(let y=-6;y<=6;y++)
        box(c,10+k*10-abs(y),185+y,5,1,k===floor((age+2)*1.5)?cream:coral);
    }
    c.restore();
    if(age<-1.65||e.beat!==16)return;
    box(c,131,178,58,17,ink);
    text(c,'JUMP!',160,191,14,cream,'center',49,'Poster');
  }
  function rig(c,t,flash) {
    // Upper truss, travelling spots and the bass cabinets at stage left/right.
    box(c,0,23,320,7,'#160f2d');
    for(let x=0;x<320;x+=8)for(let j=0;j<6;j++)
      box(c,x+j,24+(x%16?j:5-j),2,1,'#523476');
    box(c,0,30,320,1,'#af4c97');
    for(const x of [42,106,214,278]){
      const dir=x<160?1:-1;
      const end=x+dir*(x===42||x===278?95:12)+sin(t*.43+x)*57;
      const color= x===42||x===278?'#32cdff':'#ffbd83';
      poly(c,[[x-3,35],[x+3,35],[end+36,200],[end-36,200]],color+(flash?'22':'14'));
      poly(c,[[x-1,35],[x+1,35],[end+10,200],[end-10,200]],color+'10');
      box(c,x-5,28,11,7,ink);box(c,x-4,30,8,4,'#5c3469');
      box(c,x-4,35,9,2,color);box(c,x-3,36,7,1,cream);
    }
    for(const x of [-6,303]) {
      box(c,x+2,30,2,10,ink);box(c,x+19,30,2,10,ink);
      box(c,x,39,23,66,'#110f2a');
      box(c,x+1,40,21,64,'#493167');
      box(c,x+2,41,19,62,'#23183e');
      for(let y=52;y<100;y+=20){
        disc(c,x+11,y,9,ink);disc(c,x+11,y,7,'#855086');
        disc(c,x+11,y,6,'#362557');disc(c,x+11,y,4,ink);
        disc(c,x+11,y,flash?3:2,flash?'#fe6c85':'#844269');
      }
      box(c,x+3,41,3,1,mint);
    }
  }
  function crowd(c,t){
    for(let row=0;row<2;row++){
      const col=row?'#0c0b20':'#33174c';
      for(let i=0;i<36;i++){
        const x=i*10+row*4-8, y=174+row*11-(i*53)%9+round(2*sin(PI*(t+i*.1)));
        box(c,x-3,y,7,7,col);box(c,x-2,y-1,5,8,col);
        box(c,x-5,y+7,11,24,col);box(c,x-3,y+6,7,1,col);
        if(i%3!==1){
          const dx=(i%2?1:-1)*round(2*sin(PI*t+i*.5));
          for(let k=0;k<=4;k++)box(c,x+5+k*dx/4,y+6-3*k,2,3,col);
          box(c,x+4+dx,y-7,4,4,col);
          if((i+row)%3===0)box(c,x+5+dx,y-13,1,6,i%2?'#74dbfa':'#f45a98');
        }
      }
    }
  }
  function warning(c,e,age) {
    if(e.kind==='T'){
      if(age<0)crossing(c,e,age);
      return;
    }
    if(e.kind==='!'){
      const x=e.x;
      if(age<0) {
        box(c,x-12,32,24,168,'#ff14383b');
        for(const dx of [-12,11])box(c,x+dx,32,1,168,'#ff6545');
        for(let y=36;y<199;y+=12){
          const top=y+floor((age+2)*12)%12;
          if(top<195)poly(c,[[x-6,top],[x,top+3],[x+6,top],[x,top+6]],'#ffb1629a');
        }
        box(c,x-13,34,26,14,ink);box(c,x-11,36,22,10,coral);
        box(c,x-1,37,2,5,cream);box(c,x-1,43,2,2,cream);
        for(let i=0;i<2;i++)box(c,x-12,198+i*2,24,2,i?coral:cream);
      } else {
        box(c,x-15,31,30,170,'#ff407772');
        box(c,x-12,31,24,170,'#ff4f49');box(c,x-9,31,18,170,'#ffbf47');
        box(c,x-6,31,12,170,'#fffacf');
        // The column lands on the downbeat. Keep its outside edge fixed
        // while the hot centre and the floor grating recoil.
        if(!Studio.motion.matches)for(const dir of [-1,1]){
          for(let i=0;i<6;i++){
            const h=3+i%3*2,dx=dir*(9+i%2*2);
            const y=32+(26*i+age*176)%153;
            box(c,x+dx-1,y,2,h+3,cream);
          }
          const t=age/.57;
          box(c,x+dir*(8+t*45)-8,202,17,2,'#ff9141');
          for(let i=0;i<7;i++){
            const y=198-round((21+(i*13)%26)*sin(PI*t));
            const u=x+dir*(10+i*6*t);
            box(c,u-1,y-1,3,3,'#ff6941');box(c,u,y,1,2,cream);
          }
        }
      }
      return;
    }
    if(age>0)return;
    const x=e.x,y=e.y,s=e.dir;
    box(c,x-10,y-9,20,19,ink);
    box(c,x-10,y-8,20,2,coral);
    const wait=round(-age*9);
    box(c,x-9,y+7,18-wait,2,gold);
    for(let i=-1;i<=1;i++){
      const u=x+i*5*s;
      poly(c,[[u-3*s,y-4],[u,y-4],[u+4*s,y],[u,y+4],[u-3*s,y+4],[u+1*s,y]],i===0?cream:gold);
    }
  }
  // Night Shift is a concert in an old train hall. The architecture and
  // glass are painted once per wave, at the game's native pixel density.
  const glass=[
    ['#120e36','#623784','#26cda8','#93ffdf','#36a69b'],
    ['#130c34','#642478','#ee6293','#ffdda1','#d86576'],
    ['#0b193b','#26478c','#65baeb','#b7ffff','#4788e4'],
    ['#211047','#943973','#f89051','#fff2a1','#ec7192']
  ];
  function halo(c,x,y,r,color){
    const glow=c.createRadialGradient(x,y,0,x,y,r);
    glow.addColorStop(0,color+'ae');glow.addColorStop(1,color+'00');
    box(c,x-r,y-r,2*r,2*r,glow);
  }
  function stationArt(index){
    const canvas=document.createElement('canvas');
    canvas.width=320;canvas.height=208;
    const c=canvas.getContext('2d'),[dark,violet,lit,edge,shade]=glass[index];
    const sky=c.createLinearGradient(0,19,0,149);
    sky.addColorStop(0,dark);sky.addColorStop(.42,violet);
    sky.addColorStop(.85,lit);sky.addColorStop(1,edge);
    box(c,0,0,320,208,sky);
    for(let i=0;i<120;i++){
      const x=(i*173+3)%320,y=28+(i*37)%85;
      box(c,x,y,1,1,i%7?edge+'80':cream);
      if(i%17===0){box(c,x-2,y,5,1,edge+'6f');box(c,x,y-2,1,5,edge+'6f')}
    }
    for(let i=0;i<23;i++){
      const x=i*15,y=90+(i*71)%42;
      box(c,x,y,16,60,'#26164849');
      box(c,x+3,y-4,9,6,'#26164849');
      for(let j=0;j<9;j++)box(c,x+2+j%3*4,y+4+floor(j/3)*6,2,3,edge+'42');
    }
    // Stepped towers peeking behind the stained glass.
    for(const x of [38,90,211,274]){
      const h=x%3?88:83;
      for(let i=0;i<3;i++)box(c,x+i*3,h-7*i,20-i*6,51,'#160f3e42');
      box(c,x+9,h-24,2,14,'#160f3e80');
      box(c,x+9,h-25,2,2,'#ffc2c0a0');
      for(let k=0;k<3;k++)for(let j=0;j<5;j++){
        const y=h+j*7;
        box(c,x+k*5+4,y,2,4,(j+k+x)%3?edge+'47':'#1712395e');
      }
    }
    // Round-topped glass panes with stepped iron ribs.
    for(let a=0;a<=320;a++){
      const u=(a+16)%64-32;
      const h=round(73-Math.sqrt(max(0,32**2-u*u)));
      box(c,a,23,1,h-23,'#15102d');
      box(c,a,h,1,2,'#905079');
      box(c,a,h+2,1,4,'#231744');
      box(c,a,h+7,1,1,'#66406a');
      if(u%8===0)box(c,a,h+8,1,102,'#30214e66');
    }
    for(let x=16;x<320;x+=64){
      box(c,x-6,69,12,97,'#140f32');
      box(c,x-4,69,8,95,'#452254');
      box(c,x-3,69,2,95,'#281642');
      box(c,x+4,69,1,93,shade);
      for(const y of [71,114,129]){
        box(c,x-8,y,16,6,'#191133');box(c,x-7,y+1,14,2,'#77446b');
      }
      box(c,x-1,83,3,23,lit+'78');
    }
    for(const y of [76,106,126]){
      box(c,0,y,320,3,'#281742a0');box(c,0,y+3,320,1,lit+'62');
    }
    box(c,0,130,320,75,'#1e153e');
    box(c,0,130,320,2,edge+'bf');box(c,0,133,320,5,'#493160');
    for(let k=0;k<10;k++)for(let j=0;j<27;j++){
      const x=j*13-6*(k%2),y=140+k*6;
      box(c,x,y,12,5,(k+j)%5?'#30204d':'#372153');
      box(c,x+1,y,10,1,'#59336a55');
    }
    // Strong tonal separation under the moving actors.
    const fade=c.createLinearGradient(0,89,0,197);
    fade.addColorStop(0,'#100b2200');fade.addColorStop(.67,'#100b2269');
    fade.addColorStop(1,'#0b081daa');box(c,0,89,320,110,fade);
    for(let x=2;x<320;x+=19){
      box(c,x,151,16,25,'#0e0c21');box(c,x+2,153,12,20,'#37214d');
      for(let j=0;j<5;j++)box(c,x+3,155+j*3,10,2,'#1c1435');
    }
    // Recessed station gate and the bevel of its brass trim.
    for(let i=0;i<2;i++){
      c.save();c.translate(160,0);c.scale(i?-1:1,1);
      for(const [k,color] of [[0,'#100c2b'],[2,'#754163'],[3,'#422658'],[7,'#100c2b']]){
        poly(c,[[0,129+k],[22,129+k],[35-k,142],[35-k,190],[0,190]],color);
      }
      for(let k=0;k<6;k++){
        box(c,2+k*4,142,3,44,'#211837');
        box(c,2+k*4,142,1,44,'#3b2949');
        box(c,2+k*4,145,2,6,shade+'51');
      }
      box(c,0,158,28,3,'#422650');
      box(c,0,157,28,1,'#633259');
      c.restore();
    }
    // The clock uses the colour of the platform lamps. Its hands and
    // twelve timing marks are a separate layer driven by the music.
    const x=160,y=82;
    halo(c,x,y,78,lit);
    // The station badge is part clock, part record. The wings and
    // spindle stay fixed while moving light plays across the grooves.
    for(const d of [-1,1]){
      c.save();c.translate(x,0);c.scale(d,1);
      for(let k=0;k<3;k++){
        const u=82-7*k,v=44+9*k;
        for(const [n,color] of [[0,'#100d2c'],[2,'#a26376'],[3,'#533258']]){
          poly(c,[[33,v+n],[u-n,v+n],[u-11,56+9*k-n],[38,62+9*k-n]],color);
        }
        box(c,47,v+4,u-53,1,'#df8f7d');
        box(c,49,v+5,u-57,1,shade);
      }
      c.restore();
    }
    for(const [r,color] of [[50,'#100e27'],[48,'#81506f'],[47,'#4a2a5b'],
      [44,'#20133a'],[43,shade],[42,'#181337'],[39,lit],[37,dark]])disc(c,x,y,r,color);
    halo(c,x,y,38,shade);
    for(let k=0;k<180;k++){
      const a=k*PI/90;
      for(const r of [12,16,21,25,28])
        box(c,x+r*cos(a),y+r*sin(a),1,1,(k+r)%7?dark+'50':shade+'70');
      box(c,x+48*cos(a),y+48*sin(a),1,1,sin(a)<0?'#e09b7c':'#522855');
    }
    disc(c,x,y,11,dark);disc(c,x,y,10,shade);disc(c,x,y,9,dark);
    for(let i=0;i<60;i++){
      const a=i*PI/30,big=i%5===0;
      for(let d=big?29:34;d<37;d++)
        box(c,x+cos(a)*d,y+sin(a)*d,big?2:1,big?2:1,big?edge:shade);
      if(big){
        const u=x+46*cos(a),v=y+46*sin(a);
        disc(c,u,v,3,'#2d1943');disc(c,u,v,2,'#ba7073');
        box(c,u-1,v-1,2,2,'#f2b58e');
      }
    }
    for(const i of [-1,1]){
      const base=160+i*93;
      halo(c,base,59,21,shade);
      box(c,base-1,30,2,23,ink);
      box(c,base-6,51,13,4,ink);
      box(c,base-4,55,9,10,'#562055');
      box(c,base-3,55,7,9,lit);box(c,base-1,55,3,9,edge);
      box(c,base-4,64,9,2,ink);
    }
    for(let j=0;j<2;j++){
      c.save();c.translate(j?320:0,0);c.scale(j?-1:1,1);
      // Heavy stage surrounds with copper cross-braces.
      poly(c,[[0,24],[100,24],[12,99],[12,160],[0,160]],'#120f2acc');
      for(let k=0;k<3;k++){
        const u=47-14*k,v=35+14*k;
        poly(c,[[10,v],[u,v],[10,72-14*k]],'#271842');
        box(c,11,v,u-12,1,'#734164');
        for(let m=0;m<11;m++)box(c,u-10+m,v+m,2,2,'#52305b');
        box(c,10,v+3,4,4,'#6c3d64');
        box(c,11,v+3,2,2,'#ce827b');
      }
      for(let k=0;k<58;k++){
        box(c,6+k,89-k,9,4,'#793f64');box(c,8+k,91-k,5,2,'#2c1845');
        box(c,15+k,92-k,1,1,shade);
        if(k%11===0)box(c,9+k,89-k,2,2,'#ba718b');
      }
      box(c,0,24,9,176,'#110b26');box(c,1,24,3,176,'#503260');
      box(c,0,61,16,54,ink);box(c,0,64,13,48,'#503260');
      for(const y of [72,88,104]){
        disc(c,5,y,7,ink);disc(c,5,y,5,'#845784');disc(c,5,y,4,'#252048');
        disc(c,5,y,2,shade);
      }
      c.restore();
    }
    box(c,0,22,320,10,ink);box(c,0,29,320,2,'#522d5a');
    for(let k=3;k<320;k+=8)box(c,k,25,5,2,'#653867');
    return canvas;
  }

  const hall=[];
  function station(g,c,t){
    const i=g.wave,[,,lit,edge,shade]=glass[i];
    if(!hall[i])hall[i]=stationArt(i);
    c.drawImage(hall[i],0,0);
    // Two soft reflections travel across the vinyl as the record turns.
    for(const side of [-1,1]){
      const a=.35*t;
      const wing=(d,r)=>[160+side*r*cos(a+d),82+side*r*sin(a+d)];
      poly(c,[wing(-.14,12),wing(-.19,28),wing(.22,28),wing(.16,12)],edge+'21');
      poly(c,[wing(-.18,12),wing(-.26,28),wing(-.22,28),wing(-.16,12)],edge+'49');
    }
    for(const [speed,length,width,color] of [[48,20,3,shade],[12,30,2,edge]]){
      const a=PI*(t*2/speed-.5);
      for(let j=-5;j<=length;j++)
        box(c,158+cos(a)*j,80+sin(a)*j,width+2,width+2,'#191038');
      for(let j=-4;j<=length;j++)
        box(c,159+cos(a)*j,81+sin(a)*j,width,width,color);
      disc(c,160+cos(a)*length,82+sin(a)*length,2,color);
    }
    disc(c,160,82,4,ink);disc(c,160,82,3,lit);disc(c,160,82,1,cream);
    // Dim the dial beneath the upper lanes so the hands can never
    // compete with a shot, a pickup or a fighter's silhouette.
    disc(c,160,82,40,'#0f10265a');
    for(let j=0;j<12;j++){
      const a=PI*(j/6-.5);
      if(j===floor(t)%12){
        const x=160+46*cos(a),y=82+46*sin(a);
        halo(c,x,y,12-6*(t%1),lit);disc(c,x,y,2,edge);
      }
    }
    for(const x of [67,253]){
      const power=1-t%1;
      halo(c,x,59,8+10*power,lit);
      box(c,x-1,55,3,9,power>.68?cream:edge);
      box(c,x-6,66,13,1,'#a25670');
      box(c,x-2,67,5,2,ink);
    }
    for(let k=0;k<4;k++){
      const x=[29,102,218,291][k],u=x+round(50*sin(t*.37+k*2));
      poly(c,[[x-1,31],[x+2,31],[u+34,180],[u-34,180]],lit+'21');
      box(c,x-7,25,14,7,ink);box(c,x-5,28,10,3,shade);
      box(c,x-4,31,8,2,t%1<.2?cream:lit);
    }
    // Low equalizer bars and rail lamps follow the kick.
    for(let j=0;j<40;j++){
      const h=round((.5+abs(sin(.6*t+2*j)))*5*(1.2-t%1*.67));
      box(c,j*8,199-h,6,h,lit+'42');
      box(c,j*8,199-h,6,1,lit+'9d');
    }
  }

  function railDeck(c,x,y,w,t,hot){
    const side=x<160,high=y<130;
    const glow=high?'#ff88c7':mint;
    c.save();c.translate(x,y);
    poly(c,[[0,0],[w,0],[w,11],[w-6,16],[6,16],[0,11]],ink);
    box(c,1,1,w-2,10,high?'#6d3862':'#1e5461');
    box(c,1,0,w-2,1,cream);box(c,2,1,w-4,2,hot?cream:glow);
    box(c,4,4,56,8,ink);box(c,8,13,48,1,high?'#69335f':'#246477');
    for(const d of [-1,1]){
      const edge=d<0?0:w;
      poly(c,[[edge+d,2],[edge-4*d,2],[edge-4*d,11],[edge,9]],'#774566');
      box(c,edge-(d>0?3:0),3,3,2,'#e09c84');
    }
    if(high&&side){
      // Cassette reels and travelling tape.
      box(c,16,5,32,6,'#5c3158');
      box(c,19,6,26,4,ink);
      box(c,24,7,16,2,'#9c4675');
      box(c,25+round(12*abs(sin(t*.5))),7,3,2,glow);
      for(const u of [17,47]){
        disc(c,u,8,4,'#a44b7b');disc(c,u,8,3,ink);
        for(let j=0;j<3;j++){
          const a=j*2*PI/3+t*1.55;
          box(c,u+2*cos(a),8+2*sin(a),1,1,cream);
        }
        box(c,u,8,1,1,glow);
      }
    }else if(high){
      // Sampler pads.
      for(let j=0;j<8;j++)for(let row=0;row<2;row++){
        const active=(floor(t*2)+j+row*3)%8;
        box(c,12+j*5,5+row*3,4,2,active===0?cream:active<3?glow:'#733b6d');
      }
    }else if(side){
      // Alternating piano keys.
      for(let j=0;j<14;j++){
        box(c,11+j*3,5,3,5,(j+floor(t*2))%7===0?cream:'#45a699');
        if(![2,6].includes(j%7))box(c,13+j*3,5,2,3,ink);
        box(c,13+j*3,8,1,2,'#245568');
      }
    }else{
      // Meter bridge, with a peak light over each bar.
      for(let j=0;j<10;j++){
        const h=1+floor(4*abs(sin(t+1.2*j)));
        box(c,12+j*4,11-h,3,h,'#226573');
        box(c,12+j*4,10-h,3,1,h===4?cream:glow);
      }
    }
    for(const u of [6,56]){
      box(c,u,6,2,2,cream);box(c,u,9,2,1,'#ab769a');
    }
    c.restore();
  }

  function stage(g,c) {
    const beat=g.beat, t=!Studio.motion.matches?beat:0, flash=!Studio.motion.matches&&beat%1<.2;
    c.save();c.scale(2,2);
    c.beginPath();c.rect(0,23,320,184);c.clip();
    if(g.song)station(g,c,t);
    else{rig(c,t,flash);crowd(c,t)}
    const instrument=g.song?railDeck:deck;
    for(const [x,y,w] of g.mix.platforms)instrument(c,x,y,w,t,flash);
    const record=single(g);
    if(record){
      const {x,y}=record;
      const glow=c.createRadialGradient(x,y,0,x,y,21);
      glow.addColorStop(0,'#ffb020ac');glow.addColorStop(1,'#ff990000');
      box(c,x-21,y-21,42,42,glow);
      disc(c,x,y,10,ink);disc(c,x,y,9,'#ff9d36');
      disc(c,x,y,8,gold);disc(c,x,y,7,'#c76a35');
      disc(c,x,y,6,gold);disc(c,x,y,4,'#ef8f30');
      disc(c,x,y,3,ink);disc(c,x,y,1,cream);
      for(const s of [-1,1]){
        const u=round(x+6*s*cos(t*1.5)),v=round(y+6*s*sin(t*1.5));
        box(c,u-2,v,5,1,cream);box(c,u,v-2,1,5,cream);
      }
    }
    box(c,0,200,320,40,ink);box(c,0,200,320,1,cream);
    box(c,0,201,320,2,flash?gold:'#e87546');
    for(let x=1;x<320;x+=8)box(c,x,204,6,2,'#643856');
    for(const e of g.events) {
      const age=beat-e.beat;
      if(e.x!=null&&age>=-2&&age<.57)warning(c,e,age);
    }
    if(g.train)drawExpress(c,g.train,t);
    showDrop(c,g.drop);
    drawPower(g,c);
    impactEffects(g,c);
    c.restore();
  }

  function meter(g,c) {
    const phase=g.beat%1, blink=phase<.17||phase>.83;
    // Paint the full strip. No title art or debris should survive beneath
    // the next beat, including on a frame with camera shake.
    box(c,0,414,640,66,'#100c21');
    for(let i=-6;i<=6;i++){
      const x=i*55+320;
      poly(c,[[x,414],[x+2,414],[x+i*9+2,480],[x+i*9,480]],'#211432');
    }
    for(const y of [425,442,468])box(c,0,y,640,2,'#211432');
    box(c,148,444,344,2,'#42264a');
    for(let dir of [-1,1])for(let i=0;i<4;i++){
      const x=320+dir*42*(i+1-phase);
      const accent=(floor(g.beat)+1+i)%4===0;
      box(c,x-4,437,8,16,accent?coral:mint);
      box(c,x-4,436,8,3,cream);
    }
    for(const x of [304,332])box(c,x,430,4,30,blink?gold:'#7e4974');
    if(blink){box(c,311,433,18,24,gold);box(c,314,436,12,18,cream)}
    const age=ig.Timer.time-g.flashBeat,near=ig.Timer.time-g.goodAt<.4&&g.goodAt>g.flashBeat;
    text(c,near?'GOOD':age<.47?'ON BEAT':g.mix.bpm+' BPM',16,442,17,near?gold:age<.47?mint:cream,'left',119);
    const reward=g.rhythm%4===0&&g.healed?'+'+g.healed+' HP':'STREAK '+g.rhythm;
    text(c,near?'CHARGED':age<.47?reward:'TAP FIRE',16,462,15,gold,'left',114);
    const ready=g.charge===4;
    text(c,ready?'DASH READY':g.echo?'POWER DASH':'DASH '+g.charge+'/4',624,442,17,ready?gold:cream,'right',117);
    for(let i=0;i<4;i++){
      const x=510+29*i;
      slab(c,x,450,27,12,i<g.charge?ready?gold:mint:'#543455',4);
      if(i<g.charge)box(c,x+4,451,21,2,cream);
    }
  }
  function hud(g,c) {
    c.save();
    box(c,0,0,640,46,ink);
    slab(c,-10,0,61,46,gold);
    text(c,'B',13,36,37,ink,'left',34,'Poster');
    const hp=max(0,g.player.health);
    text(c,'HP',61,29,16,cream);
    for(let i=0;i<12;i++)box(c,95+i*9,16,7,15,i*5<hp?(hp<=20?coral:mint):'#513557');
    const remaining=Math.ceil((g.mix.endBeat-g.beat)*60/g.mix.bpm);
    text(c,'WAVE '+(g.wave+1)+'/4',229,29,17,cream);
    text(c,max(0,remaining)+'s',411,29,17,gold,'right');
    box(c,230,35,182,3,'#56314d');
    box(c,230,35,182*min(1,g.beat/g.mix.endBeat),3,mint);
    if(g.chain>1){
      slab(c,433,7,61,32,coral);
      text(c,'x'+min(5,g.chain),464,31,24,cream,'center',46,'Poster');
    }
    const ageScore=g.scored?ig.Timer.time-g.scored.at:1;
    const pop=EncoreFeel.reduced()?0:max(0,1-ageScore/.18);
    const strong=g.scored?.gain>=100;
    c.save();c.translate(626,32);
    const bump=pop*(strong ? .105 : .04);
    c.scale(1+bump,1+bump);
    text(c,String(g.score).padStart(6,'0'),0,0,23,pop>.38?strong?gold:mint:cream,'right',112);
    c.restore();
    // Progress is measured against the same thresholds shown on results.
    const high=g.mix.goals[2];
    box(c,512,36,114,3,'#56314d');
    box(c,512,36,114*min(1,g.score/high),3,g.score>=high?gold:mint);
    for(const mark of g.mix.goals)box(c,510+114*mark/high,35,2,5,g.score>=mark?cream:'#927293');
    meter(g,c);
    const age=g.beat-(countIn+g.wave*g.mix.beatsPerWave);
    if(g.player.pos.y>93 && (g.beat<countIn || (g.wave>0&&age<1.75))){
      const first=g.wave===0;
      c.globalAlpha=min(1,(first?-age:1.75-age)*3);
      slab(c,113,77,416,89,coral,16);slab(c,116,72,416,89,ink,16);
      text(c,first?'SIDE B  /  '+g.mix.name:g.mix.waves[g.wave],321,121,47,cream,'center',344,'Poster');
      const tip=g.mix.tips[g.wave];
      text(c,tip,320,146,15,gold,'center',355);
    }
    c.restore();
  }
  function gradeStamp(g,c,t){
    const accent=gradeColors[g.rank],f=min(1,max(0,(t-.14)/.28));
    if(!f)return;
    const size=1+.37*(1-f)**2-.07*sin(PI*f);
    c.save();c.translate(466,119);
    c.scale(size,size);
    if(g.grade==='S'){
      halo(c,0,0,62,'#ef781f');
      for(let k=0;k<12;k++){
        const a=k*PI/6,r=45+(EncoreFeel.reduced()?0:4*sin(k+t*7));
        box(c,cos(a)*r-1,sin(a)*r-1,3,3,cream);
      }
    }
    disc(c,0,3,39,'#4a2640');
    disc(c,0,0,39,accent);disc(c,0,0,36,ink);
    disc(c,0,0,33,accent);disc(c,0,0,32,ink);
    if(!EncoreFeel.reduced())c.rotate(-.15-.11*(1-f));
    text(c,'GRADE',0,-15,11,accent,'center',45);
    text(c,g.grade,0,23,45,accent,'center',48,'Poster');
    c.restore();
  }
  function overlay(g,c) {
    c.save();box(c,0,0,640,480,'#080618bd');
    slab(c,72,43,498,411,coral,42);slab(c,78,37,498,411,ink,42);
    const elapsed=g.finished&&!EncoreFeel.reduced()?(performance.now()-g.resultAt)/1000:1;
    const count=round(g.score*(1-.43*max(0,1-elapsed/.5)**3));
    text(c,g.mix.name+'   /   '+g.mix.waves[g.wave],142,87,16,gold,'left',275);
    text(c,g.finished?(g.won?'SET COMPLETE':'SET OVER'):'PAUSED',135,150,62,cream,'left',275,'Poster');
    if(g.finished)gradeStamp(g,c,elapsed);
    else if(bestGrade(g.song)){
      text(c,'BEST GRADE',465,100,12,gold,'center',87);
      text(c,bestGrade(g.song),465,145,44,cream,'center',48,'Poster');
    }
    text(c,'SCORE '+count+'   '+(g.record?'NEW BEST!':'BEST '+best(g.song)),136,190,18,mint,'left',363);
    text(c,g.kills+' KO   '+g.perfect+' ON BEAT   '+g.longest+' CHAIN',133,214,14,cream,'left',370);
    const items=[g.finished?'PLAY AGAIN':'RESTART','PLAY '+tracks[1-g.song].name,'TITLE SCREEN'];
    if(!g.finished)items.unshift('RESUME');
    items.forEach((label,i)=>{
      const on=g.cursor===i, y=267+i*44;
      if(on)slab(c,112,y-29,366,37,gold);
      text(c,(on?'>  ':'    ')+label,130,y,30,on?ink:cream,'left',336,'Poster');
    });
    if(g.finished){
      const next=g.rank===3?'S RANK  /  BEAT YOUR BEST':g.rank===2&&!g.won?
        'S  /  CLEAR THE SET WITH '+g.mix.goals[2]+' PTS':
        grades[g.rank+1]+'  /  '+g.mix.goals[g.rank]+' PTS  /  '+(g.mix.goals[g.rank]-g.score)+' TO GO';
      text(c,next,125,386,14,mint,'left',355);
      const bonus=g.won?'CLEAR +'+(500+10*g.player.health):'WAVE '+(g.wave+1)+'/4';
      text(c,g.sessionOnly?'BEST SAVED FOR THIS SESSION':bonus+'     '+g.dashCount+' POWER DASHES',125,405,13,cream,'left',354);
    }
    text(c,'↑ ↓  CHOOSE     JUMP / FIRE  SELECT',119,427,14,gold,'left',360);
    c.restore();
  }
  return {start,pause,best,bestGrade,tracks};
})();
