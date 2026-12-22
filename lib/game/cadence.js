// Four call-and-response arrangements for the Encore campaign.
// Each bar is [move, title, dodge, attack beats, pitches]. The last beat
// belongs to the player. Ordinary shots and dash parries always work.
window.Cadence = (() => {
  'use strict';
  const scores = {
    SmokeMan: {tint:'#ffab48', title:'BOILER ROOM', bars:[
      [
        ['cogs','GEAR TRAIN','JUMP',[1,2],[63,68]],
        ['steam','STEAM VALVES','MOVE',[1,2],[68,63]],
        ['arc','HIGH ARC','DASH',[1,1.5,2],[68,65,63]]
      ],[
        ['steam','BACKDRAFT','MOVE',[1,2],[63,68]],
        ['run','HOT RODS','JUMP',[1,1.5,2],[63,65,68]],
        ['wheel','FLYWHEEL','DASH',[1,2],[68,63]]
      ]
    ]},
    MirrorMan: {tint:'#83ebff', title:'ICE RINK', bars:[
      [
        ['skate','ICE CUT','JUMP',[1],[76]],
        ['echo','AFTERIMAGE','JUMP',[1,2],[69,76]],
        ['axel','AXEL','DASH',[1],[69]]
      ],[
        ['cross','CROSSCUT','JUMP',[1,2],[76,69]],
        ['axel','TRIPLE AXEL','DASH',[1,2],[69,76]],
        ['echo','AFTERIMAGE','JUMP',[1,2],[76,69]]
      ]
    ]},
    LaserMan: {tint:'#ff9adc', title:'HIGH VOLTAGE', bars:[
      [
        ['ray','LIGHT GUN','JUMP',[1,2],[72,75]],
        ['orbit','SKYLINE','MOVE',[1,2],[79,75]],
        ['step','SWITCHBACK','JUMP',[1,1.5],[75,72]]
      ],[
        ['orbit','NEON CAGE','MOVE',[1,2],[72,79]],
        ['step','TRIP WIRE','JUMP',[1,1.5,2],[79,75,72]],
        ['grid','CROSSFIRE','MOVE',[1,2],[75,72]]
      ]
    ]},
    ShadowArena: {tint:'#ffc452', title:'HEAVYWEIGHT', bars:[
      [
        ['seek','SEEKERS','DASH',[1,2],[52,59]],
        ['punch','HAYMAKER','JUMP',[1],[52]],
        ['swarm','BARRAGE','DASH',[1,1.5,1.75,2.25],[52,55,59,64]]
      ],[
        ['slam','AFTERSHOCK','JUMP',[1.5],[40]],
        ['swarm','TRIPLETS','DASH',[1,4/3,5/3,2,7/3,8/3],[52,55,59,55,59,64]],
        ['punch','KNOCKOUT','JUMP',[1],[40]]
      ]
    ]}
  };
  const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
  const {round,abs,PI}=Math;
  const mint='#60ffcd',cream='#fff7d5',ink='#0e0a20',danger='#ff6351',gold='#ffcc43';
  const center=e=>e.pos.x+e.size.x/2;
  const mid=e=>e.pos.y+e.size.y/2;
  const reduced=()=>EncoreFeel.reduced();

  // Stay on the same media grid as the four lights. No seeking the song,
  // changing its rate, or simulating missed damage after a pause or a loop.
  // A silent or stalled player falls back to simulation time. Drift back
  // into phase over a few beats when the decoder starts playing again.
  function read(s) {
    const now=ig.Timer.time;
    if(s.lastTick===now)return s.beat;
    const track=ig.music.currentTrack, grid=Encore.pulse(s.g);
    const raw=grid.index+grid.delta/s.spb;
    const dt=ig.system.tick/s.spb;
    if(s.lastTick==null) {
      s.beat=raw;
      s.drift=0;
    } else {
      const step=raw-s.raw, next=s.beat+dt;
      if(!track||track.paused||track.seeking||step<-.03||step>dt+.16||step<dt*.12){
        s.beat=next;
        s.free=true;
      }else{
        if(s.free)s.drift=round(next-raw);
        const target=raw+s.drift;
        s.beat=clamp(target,next-dt*.42,next+dt*.42);
        s.free=abs(s.beat-target)>.001;
      }
    }
    s.raw=raw;
    s.lastTick=now;
    return s.beat;
  }
  function valid(g) {
    return g.encoreZone && scores[g.encoreZone] && g.encoreZone===g.track?.[0]
      && !g.rush && !g.school && !g.clearAt && g.player && !g.player._killed
      && g.boss?.bounds && !g.boss._killed && !g.boss.dying;
  }
  function attach(g) {
    const b=g.boss, zone=g.encoreZone;
    const s=g.cadence={g,b,zone,score:scores[zone],spb:60/Encore.pulse(g).bpm,
      nativeAttack:b.attack,turn:0,phase:1,bar:-1,answers:0,reply:-10};
    // The instance still owns physics, collision, hit reactions, the entry
    // lock and KO. Only its attack decisions change, after the power-up.
    b.attack=b.setNextAction=()=>{
      // The player is absent for the one-second death animation. The
      // encounter still ticks until onDeath retires the arena's actors.
      if(g.cadence===s&&g.boss===b&&valid(g))perform(s);
    };
    read(s);
    return s;
  }
  function begin(b,name,seconds,fit=false) {
    b.begin(name,seconds);
    if(fit)b.currentAnim.frameTime=seconds/b.currentAnim.sequence.length;
  }
  function once(s,id,t) {
    if(s.t<t||s.events[id])return false;
    return s.events[id]=true;
  }
  // The first kick, rim and hat in bar A order phase one. Bar B orders
  // phase two. Empty rows come last, with chart order breaking ties.
  function arrangement(grid,phase){
    const first=row=>{
      const col=grid.slice(row*32+phase*16,row*32+phase*16+16).indexOf('1');
      return col<0?16:col;
    };
    return [0,1,2].sort((a,b)=>first(7-a)-first(7-b)||a-b);
  }
  function startBar(s) {
    const {b}=s;
    if(s.copy&&!s.copy._killed)shatter(s.copy);
    if(s.g.practice&&s.bar===2)b.health=b.maxHealth/2;
    if(b.enterSecondPhase()) {
      s.phase=2;s.turn=0;
      s.change=s.beat;
    }
    const bars=s.score.bars[s.phase-1];
    const turn=s.turn++%bars.length,grid=s.g.practice?.beat;
    const index=grid?arrangement(grid,s.phase-1)[turn]:turn;
    const [move,name,cue,hits,notes]=bars[index];
    s.start=s.bar<0?Math.ceil(s.beat+.82)-1:s.start+4;
    s.drum=grid?['KICK','RIM','HAT'][index]:null;
    s.bar++;
    s.events={};s.lanes=[];s.copy=null;s.replied=false;
    Object.assign(s,{move,name,cue,hits,notes,t:s.beat-s.start});
    if(grid){
      // Answer the nearest written lead note on the player's 32-step loop.
      s.notes=hits.map((beat,i)=>{
        const step=round((s.start+beat)*4);
        for(const delta of [0,-1,1,-2,2])for(let row=0;row<4;row++){
          if(grid[32*row+((step+delta+32)%32)]==='1')
            return [71,69,67,64][row]-(s.zone==='ShadowArena'?12:0);
        }
        return notes[i];
      });
    }
    b.gravityFactor=1;
    b.facePlayer();
    if(s.zone==='SmokeMan')smokeStart(s);
    if(s.zone==='MirrorMan')mirrorStart(s);
    if(s.zone==='LaserMan')laserStart(s);
    if(s.zone==='ShadowArena')shadowStart(s);
  }
  function perform(s) {
    read(s);
    if(s.bar<0||s.beat>=s.start+4)startBar(s);
    s.t=s.beat-s.start;
    if(s.zone==='SmokeMan')smoke(s);
    if(s.zone==='MirrorMan')mirror(s);
    if(s.zone==='LaserMan')laser(s);
    if(s.zone==='ShadowArena')shadow(s);
  }

  // A short pitched layer for each boss. The pedal notes come from
  // the recordings (Eb/Ab, A/E, C/Eb/G and E/B). The player's note
  // resolves an eighth-note pickup. Leave ShadowScore's lead room.
  const voices=new Map(),watched=new WeakSet();
  function tone(ctx,zone,n) {
    const key=zone+'/'+n;
    if(voices.has(key))return voices.get(key);
    const rate=24000, buffer=ctx.createBuffer(1,rate*.31,rate);
    const out=buffer.getChannelData(0), hz=440*2**((n-69)/12);
    const sin=Math.sin, exp=Math.exp;
    for(let i=0;i<out.length;i++){
      const t=i/rate, a=t*hz*2*PI, pick=exp(-45*t);
      let v;
      if(zone==='SmokeMan'){
        // Hammer on a pipe. The bright modes decay before the barrel.
        v=(sin(a+.75*pick)+.48*sin(2.09*a)+.21*sin(4.67*a))*exp(-19*t);
      }else if(zone==='MirrorMan'){
        v=(sin(a+pick*sin(4*a))+.42*sin(2.002*a)+.15*sin(3*a))*exp(-10*t);
      }else if(zone==='LaserMan'){
        const w=a+1.2*(1-pick);
        v=Math.tanh(1.6*sin(w)+.53*sin(w*2)+.21*sin(w*5))*exp(-14*t);
      }else{
        const w=a+4.1*(1-exp(-28*t));
        v=(sin(w)+.32*sin(w*2)+.43*pick*sin(8.5*w))*exp(-15*t);
      }
      out[i]=v*Math.min(1,t*520,(.31-t)*60);
    }
    voices.set(key,buffer);
    return buffer;
  }
  function playNote(s,n,wait,level) {
    const m=ig.soundManager,ctx=m.audioContext,track=ig.music.currentTrack;
    if(!ctx||ctx.state!=='running'||!m.volume||!track||track.paused||track.seeking)return;
    // An ordinary effect bus honors Studio gain and the mute control,
    // even for notes the audio thread has already scheduled.
    let bus=m.clips['cadence.signals'];
    if(!bus){
      bus=m.clips['cadence.signals']=new ig.Sound.WebAudioSource();
      bus.volume=m.volume;
    }
    if(!watched.has(track)){
      watched.add(track);
      const stop=()=>{if(bus.song===track)bus.pause()};
      track.addEventListener('pause',stop);
      track.addEventListener('seeking',stop);
    }
    const sample=ctx.createBufferSource(),gain=ctx.createGain();
    sample.buffer=tone(ctx,s.zone,n);
    sample.connect(gain);gain.gain.value=level;
    gain.connect(bus.gain);
    bus.sources.push(sample);bus.song=track;
    sample.onended=()=>{bus.sources.erase(sample);sample.disconnect();gain.disconnect()};
    sample.start(ctx.currentTime+Math.max(0,wait));
  }
  function music(s) {
    // Schedule 90 ms ahead of the paint, using the media position.
    for(let i=0;i<s.hits.length;i++){
      const at=s.hits[i];
      if(once(s,'cue'+i,at-.09/s.spb)&&s.t-at<.11&&s.b.shots!==9)
        playNote(s,s.notes[i],(at-s.t)*s.spb,s.zone==='ShadowArena'?.072:.091);
    }
    if(s.move!=='swarm'&&once(s,'pickup',2.5-.09/s.spb))
      playNote(s,s.notes[0],(2.5-s.t)*s.spb,.055);
  }

  // Smoke Man plays his cogs in straight eighths. The valves lock onto
  // footprints one beat before each plume. Phase two opens the outer pair.
  function smokeStart(s) {
    const {b,move,spb}=s;
    const anim={cogs:'quickshot',arc:'jumpshot',run:'runshot',steam:'summonsmoke',wheel:'summonsmoke'};
    begin(b,anim[move],spb*2.5,true);
    if(move==='arc'){
      b.vel.x=b.velocityScale*68;
      b.gravityFactor=.88;b.vel.y=-204;
    }else if(move==='run'){
      b.vel.x=b.velocityScale*82;
      b.tracing=true;
    }
  }
  function steam(s,i) {
    const {g,b,t,spb}=s, at=s.hits[i];
    if(once(s,'vent'+i,at-1)) {
      const x=center(g.player);
      for(const dx of (s.phase===2?[-96,0,96]:[0])){
        if(x+dx<b.bounds.left+7||x+dx>b.bounds.right-7)continue;
        s.lanes.push({x:round(x+dx),at});
      }
      begin(b,'summonsmoke',spb*1.15,true);
    }
    if(once(s,'puff'+i,at)) {
      for(const lane of s.lanes.filter(v=>v.at===at)) {
        EntityBossBurst.emit('landing',lane.x,b.floor-1,'warm',1,37);
        for(const vy of [-21,-89,-161]) {
          const puff=g.spawnEntity(EntitySmokemanbosscloud,lane.x-6,b.floor-11,{
            lifespan:'shortlife',velocityX:0,velocityY:vy,flip:b.flip
          });
          // The valve supplied the original cloud's cold wind-up.
          puff.age=.30;
        }
      }
      b.heavySFX.play();
    }
  }
  function smoke(s) {
    const {b,t,move,spb}=s;
    if(move==='steam'){
      for(let i=0;i<s.hits.length;i++)steam(s,i);
    }else if(move==='wheel') {
      // Preserve the smoke fan and the pressure wheel drawn by the boss.
      if(once(s,'fan',1)){
        b.stateTime=.54;
        s.nativeAttack.call(b);
      }
      if(once(s,'jump',2)){
        begin(b,'ninjajump',1.1,true);
        b.vel.x=b.velocityScale*121;b.vel.y=-188;b.tracing=true;
        EntityBossBurst.emit('wake',center(b),b.floor-3,'warm',b.velocityScale);
      }
    }else if(!s.events.roll){
      const next=s.hits[b.shots];
      if(next!=null) {
        const wait=(next-t)*spb;
        b.warn(b.stateTime+wait,b.flip?-4:b.size.x+4,12);
        if(wait<=0){
          b.cog(move==='arc'?[133,90,24][b.shots]:0);
          b.shots++;
        }
      }
    }
    if(move!=='wheel'&&once(s,'roll',2.28)){
      b.facePlayer();
      b.gravityFactor=1;
      begin(b,'walk',spb*1.72);
      const dx=abs(center(b)-center(s.g.player));
      b.vel.x=b.velocityScale*(dx>115?89:dx<69?-89:0);
    }
  }

  // The violet skater is a real, destructible echo. Its takeoff and
  // push-off share the lead's clock, and it melts before the next bar.
  function shatter(e) {
    EntityBossBurst.emit('splinter',center(e),mid(e),'violet');
    e.kill();
  }
  function mirrorStart(s) {
    const {b,move,g,spb}=s;
    if(move==='skate')begin(b,'fastskate',spb*2.3);
    else if(move==='axel'&&s.phase===1)begin(b,'strikeapose',spb);
    else{
      begin(b,'summonpose',spb,true);
      const lo=Math.max(b.bounds.left+22,g._rscreen.x+32);
      const hi=Math.min(b.bounds.right-44,g._rscreen.x+266);
      b.reflectionX=center(b)>(lo+hi)/2?lo:hi;
    }
  }
  function skate(s,b,at) {
    b.stateTime=Math.max(0,.39+(s.t-at)*s.spb);
    s.nativeAttack.call(b);
  }
  function mirror(s) {
    const {g,b,move,t,spb}=s;
    if(move==='skate'){
      if(t<2.25)skate(s,b,1);
      else if(once(s,'turn',2.25)){
        b.facePlayer();begin(b,'jumpturn',.75,true);
        b.vel.x=-b.velocityScale*63;b.vel.y=-122;
      }
      return;
    }
    if(move==='axel'&&s.phase===1) {
      if(once(s,'leap',1)){
        begin(b,'jumppose',1.18,true);
        b.vel.x=b.velocityScale*151;b.vel.y=-194;b.tracing=true;
        b.footfall(40);
      }
      if(once(s,'land',2.85)){
        b.facePlayer();begin(b,'strikeapose',spb);
      }
      return;
    }
    if(once(s,'split',1)){
      const e=s.copy=g.spawnEntity(EntityMirrormanboss,b.reflectionX,b.floor-30,{
        flip:b.reflectionX>b.pos.x,isRealBoss:false,bounds:b.bounds,phase:b.phase
      });
      e.attack=e.setNextAction=()=>{};
      e.vel.x=0;
      EntityBossBurst.emit('splinter',center(e),mid(e),'violet');
      b.heavySFX.play();
      b.facePlayer();begin(b,move==='cross'?'fastskate':move==='axel'?'jumppose':'strikeapose',spb*2);
      if(move==='axel'){
        b.vel.x=b.velocityScale*155;b.vel.y=-199;b.tracing=true;
      }
    }
    if(t>=1&&t<3.2){
      const e=s.copy;
      if(move==='cross')skate(s,b,2);
      if(e&&!e._killed&&t>=1.5){
        if(once(s,'load',1.5)){
          e.facePlayer();begin(e,'fastskate',spb*1.6);
        }
        if(t>=2&&!e.vulnerable){
          e.vulnerable=true;e.collides=ig.Entity.COLLIDES.PASSIVE;
        }
        skate(s,e,2);
      }
      if(move==='echo'&&once(s,'spin',2)){
        begin(b,'jumpturn',.66,true);
        b.vel.x=-b.velocityScale*60;b.vel.y=-111;
      }
    }
    if(once(s,'stop',3.2)){
      b.facePlayer();begin(b,'strikeapose',spb);
      if(s.copy&&!s.copy._killed)shatter(s.copy);
    }
  }

  // Each beam reads the same time as the targeting stripe. Retain its
  // collision window, ceiling clipping, afterglow and landing sound.
  function column(s,x,at) {
    const {b,g}=s;
    if(x<b.bounds.left+10||x>b.bounds.right-10)return;
    const beam=g.spawnEntity(EntityLasermanbossbeam,x-7,b.floor-164,{column:true});
    const strike=s.start+at, update=beam.update;
    beam.update=function() {
      this.age=Math.max(0,.56+(read(s)-strike)*s.spb)-ig.system.tick;
      update.call(this);
    };
    s.lanes.push({x,at});
  }
  function laserStart(s) {
    const {b,move,spb}=s;
    if(move==='orbit'){
      begin(b,'teleportout',Math.max(.2,(.72-s.t)*spb),true);
      b.warpSFX.play();
    }else{
      begin(b,'twinshot',spb*2.5,true);
      if(move==='step')b.vel.x=b.velocityScale*46;
    }
  }
  function laser(s) {
    const {b,g,t,spb,move}=s;
    for(const at of s.hits) {
      if(move==='orbit'||move==='grid'&&at===2) {
        if(once(s,'beam'+at,at-.56/spb)){
          const x=round(center(g.player));
          for(const dx of (s.phase===2?[-84,0,84]:[0]))column(s,x+dx,at);
        }
      }else if(once(s,'ray'+at,at)) {
        const point=b.muzzle(6);
        g.spawnEntity(EntityLasermanbossshot,point.x-(b.flip?29:0),point.y-1,{
          velocityX:b.velocityScale*242,velocityY:0
        });
        b.fireEffect(point);b.laserSFX.play();b.shots++;
      }else if(t<at&&!b.warning)b.warn(b.stateTime+(at-t)*spb,b.flip?-5:21,6);
    }
    if(move==='orbit') {
      if(once(s,'out',.72)){
        b.hidden=true;b.vulnerable=false;b.collides=ig.Entity.COLLIDES.NEVER;
        b.actionState='orbitallaser';
      }
      if(once(s,'in',2.22)){
        b.pos.x=center(g.player)<(b.bounds.left+b.bounds.right)/2?b.bounds.right-60:b.bounds.left+44;
        b.pos.y=b.floor-b.size.y;b.facePlayer();b.hidden=false;
        begin(b,'teleportin',spb*.78,true);b.warpSFX.play();
      }
      if(once(s,'touch',2.65)){
        b.vulnerable=true;b.collides=ig.Entity.COLLIDES.PASSIVE;b.footfall(46);
      }
      if(once(s,'back',3))begin(b,'salute',spb,true);
    }else if(once(s,'hop',2.25)){
      b.facePlayer();begin(b,'smalljump',spb*1.6,true);
      b.vel.x=b.velocityScale*133;b.vel.y=-174;b.tracing=true;
      b.footfall(28);
    }
  }

  // Use the articulated glove's own contact tests, underpass, braking
  // and parry interrupt. The two launcher charts change its firing times.
  function shadowStart(s) {
    const {b,g,move,spb}=s;
    Object.assign(b,{swing:null,contact:false,launched:false,stopped:false,
      brakeTime:null,clearedJump:false,rushLength:0,rushSpan:0,shortRush:false,
      retracted:false,jet:0});
    if(move==='slam'){
      begin(b,'groundslam',spb*3);
      b.wind=1.5*spb-.134;b.reachTime=.18;b.footfall(32);
    }else if(move==='punch') {
      const dash=abs(center(b)-center(g.player))>95;
      begin(b,dash?'dash':'smash',spb*2.55);
      b.wind=spb;b.reachTime=dash?.445:.24;
      b.plantSFX.play();EncoreFeel.land(b,true);
    }else begin(b,move==='seek'?'firehoming':'fireswarm',spb*3.25,true);
  }
  function shadow(s) {
    const {b,g,move,t,hits,spb}=s;
    if(move==='seek'||move==='swarm'){
      const n=b.shots;
      const next=hits[n], offset=move==='seek'?.65+n*.62:.78+n*.184;
      if(next!=null){
        b.stateTime=Math.max(0,offset+(t-next)*spb);
        s.nativeAttack.call(b);
      }
      return;
    }
    const retreat=move==='slam'?2.82:2.58;
    if(once(s,'backstep',retreat)){
      b.swing=null;b.launched=false;b.facePlayer();
      begin(b,'stompinplace',spb*(4-retreat),true);
      b.retreat=abs(center(b)-center(g.player))<88?134:71;
    }
    b.stateTime=Math.max(0,(t-(t>=retreat?retreat:0))*spb);
    s.nativeAttack.call(b);
  }

  // Fire on the answer, even facing away. The returning sound cuts
  // through the volley. Keep a separate hit from the player's normal
  // projectile, including when a dash reflection landed this frame.
  // A written beat has a protected reply on four. The cue, scoring and
  // contact checks share the calibration offset and the same clock.
  const errorSeconds=s=>(s.t-3)*s.spb-Soundcheck.shift;
  const tolerance=s=>s.g.practice?.beat ? .16 : .116;
  function protectedTurn(s){
    return !!s.g.practice?.beat && s.bar>=0 && errorSeconds(s)>=-.32;
  }
  function answer(s) {
    const {b,g}=s, p=g.player;
    s.replied=true;s.answers++;s.reply=ig.Timer.time;
    s.returnPath=[center(p),mid(p),center(b),mid(b)];
    playNote(s,s.notes[0]+12,0,.098);
    playNote(s,s.notes[s.notes.length-1]+12,.063,.062);
    p.parryGuard=Math.max(p.parryGuard,.26);
    p.dashCooldown=0;p.airDashUsed=false;
    for(const e of g.entities) {
      if(!e._killed&&(e instanceof EntityMissile||e instanceof EntitySmokemanbosscog||
        e instanceof EntitySmokemanbosscloud||e instanceof EntityLasermanbossshot||
        e instanceof EntityLasermanbossbeam&&e.column))e.kill();
    }
    if(s.copy&&!s.copy._killed)shatter(s.copy);
    const delay=b.hitDelay;
    b.hitDelay=0;
    b.collideWith({name:'bustershot',accent:true,reflected:true,
      pos:{x:center(b)-4,y:mid(b)-5},flip:center(p)>center(b),damage:g.gameState.weaponPower},'x');
    b.hitDelay=delay;
    EntityBossBurst.emit('crack',center(p),mid(p),'mint',p.flip?-1:1);
    if(!b._killed)EntityBossBurst.emit('phase',center(b),mid(b),'mint');
  }
  function update(g) {
    if(!valid(g)) {g.cadence=null;return}
    const s=g.cadence?.b===g.boss?g.cadence:attach(g);
    read(s);
    if(g.practice)s.b.health=s.phase===1?s.b.maxHealth:s.b.maxHealth/2;
    if(s.bar<0)return;
    s.t=s.beat-s.start;
    music(s);
    const p=g.player;
    const ready=g.practice?.beat || (p.hurtTime<=0 && s.b.vulnerable);
    // The ordinary weapon runs independently. A held trigger adds a
    // downrange counter on four, even when the dash animation owns the player.
    const delta=errorSeconds(s);
    const held=g.practice?.beat && ig.input.state('fire') && delta>=0;
    if(!s.replied&&g.allowInput&&!p.warping&&ready&&
       (held||ig.input.pressed('fire'))&&abs(delta)<=tolerance(s))answer(s);
    if(g.practice)coach(s);
  }
  function coach(s){
    const g=s.g,r=g.practice;
    const delta=errorSeconds(s);
    const cue=(text,color)=>{r.note=text;r.color=color;r.until=ig.Timer.time+.48};
    if(r.hits[s.bar]===undefined){
      if(s.replied){
        r.hits[s.bar]=true;r.total++;r.ms.push(delta*1000);
        cue(r.beat?'BONUS SHOT   +1':abs(delta)<.008?'RIGHT ON TIME':'ANSWER   /   '+Math.round(abs(delta)*1000)+' MS '+(delta<0?'EARLY':'LATE'),'#61ffda');
      }else if(delta>tolerance(s)){
        r.hits[s.bar]=false;
        cue(r.beat?'HOLD FIRE WHILE YOU MOVE':ig.input.state('fire')?'RELEASE BETWEEN TAPS':'TAP ON THE DIAMOND','#ffce5a');
      }else if(!r.beat&&ig.input.pressed('fire')&&delta< -tolerance(s))cue('EARLY   /   WAIT FOR MINT','#ffce5a');
    }
    if(s.bar===5&&s.t>=3.89){
      g.courseComplete=true;
      Encore.pause(g,true);
    }
  }
  const rect=(c,x,y,w,h,color)=>{
    c.fillStyle=color;
    c.fillRect(round(x),round(y),round(w),round(h));
  };
  function plate(c,x,y,w,h,color,d=5) {
    c.fillStyle=color;c.beginPath();c.moveTo(x+d,y);
    c.lineTo(x+w,y);c.lineTo(x+w-d,y+h);c.lineTo(x,y+h);c.fill();
  }
  function type(c,text,x,y,size,color,max,font='Poster',align='center') {
    c.textBaseline='alphabetic';c.textAlign=align;
    c.font=size+'px '+font;c.fillStyle=color;c.fillText(text,x,y,max);
  }
  function diamond(c,x,y,r,color){
    for(let i=-r;i<=r;i++){
      const w=r-abs(i);rect(c,x-w,y+i,w*2+1,1,color);
    }
  }
  function mark(c,x,y,ok,lit,r=7) {
    const color=ok?mint:danger;
    if(ok) {
      diamond(c,x,y,r+1,lit?cream:ink);
      diamond(c,x,y,r,color);diamond(c,x,y,r-3,lit?cream:ink);
    }else{
      for(let i=0;i<=r*2;i++){
        const w=round(i*.58);
        rect(c,x-w-1,y-r+i,2*w+3,1,lit?cream:ink);
        rect(c,x-w,y-r+i,2*w+1,1,lit?gold:color);
      }
      rect(c,x-1,y-r+5,3,r-2,ink);
      rect(c,x-1,y+4,3,2,ink);
    }
  }
  // The top lights still show the record. The strip below the floor
  // shows one phrase, including the fractional beats between the lights.
  function strip(c,s) {
    const {score,t}=s;
    const ok=ig.Timer.time-s.reply<.53, warming=s.bar<0;
    const target=3+Soundcheck.shift/s.spb;
    const open=!warming&&abs(errorSeconds(s))<=tolerance(s);
    const guided=!!s.g.practice?.beat;
    const ready=guided&&!warming&&errorSeconds(s)>=-.32&&errorSeconds(s)<-.16;
    const fire=guided?open:!warming&&t>2.14&&t<target+.27;
    const x=at=>round(108+at*34), tint=score.tint;
    plate(c,6,203,309,33,'#070419a6',8);
    plate(c,6,200,308,33,ink,8);
    plate(c,5,200,12,33,tint,8);
    plate(c,16,201,78,31,'#241931');
    if(warming){
      type(c,'BOSS MIX',55,212,7.5,tint,60,'Bits');
      type(c,score.title,53,226,14,cream,64);
      mark(c,108,216,false,false);
      type(c,'DODGE',142,222,17,cream,46);
      rect(c,178,207,1,19,'#49314c');
      mark(c,197,216,true,false,8);
      type(c,guided?'HOLD FIRE':'TAP FIRE',246,222,17,mint,67);
      return;
    }
    type(c,'PHASE '+s.phase,55,212,7.5,tint,60,'Bits');
    type(c,s.name,53,226,14,cream,65);
    rect(c,98,216,130,1,'#845567');
    for(let i=0;i<4;i++){
      const hot=abs(t-i)*s.spb<.1;
      for(let j=-3;j<=3;j++){
        const h=hot&&!reduced()?8-abs(j)*2:j===0?5:2;
        rect(c,x(i)+j*3,217-h,1,2*h-1,hot?tint:'#60455d');
      }
    }
    for(const hit of s.hits){
      const lit=abs((t-hit)*s.spb)<.1;
      if(hit%1===0||s.hits.length===1)mark(c,x(hit),216,false,lit);
      else rect(c,x(hit)-1,210,3,13,lit?cream:danger);
    }
    const note=x(target);
    mark(c,note,216,true,open||ok,open&&!reduced()?10:8);
    const head=clamp(x(t),98,230);
    rect(c,98,229,130,1,'#4b3958');
    rect(c,98,229,head-98,1,cream);
    rect(c,head-1,203,2,27,'#fff7d555');
    for(let j=0;j<4;j++){
      const w=7-j*2;
      rect(c,head-3+j,203+j,w,1,cream);
      rect(c,head-3+j,229-j,w,1,cream);
    }
    const color=ok||fire?mint:danger;
    const holding=guided&&ig.input.state('fire');
    const prompt=guided?(ok?'BONUS +1':!holding?'HOLD FIRE':ready||open?'LOCK ON':s.cue)
      :ok?'COUNTER!':fire?'TAP FIRE':t>target+.27?'READY':s.cue;
    plate(c,234,201,78,31,open||ok?mint:'#281a32',8);
    plate(c,303,201,9,31,color,8);
    type(c,ok?'HIT '+s.answers:guided?(!holding?'SHOOT':ready||open?'AUTO':'DODGE'):fire?'ANSWER':t>target+.27?'NEXT':'DODGE',
      272,212,7.5,open||ok?ink:color,55,'Bits');
    type(c,prompt,269,227,16,open||ok?ink:cream,59);
  }
  function announce(c,s) {
    const intro=s.bar<0, age=intro?0:(s.beat-s.change)*s.spb;
    if(!intro&&!(age>=0&&age<.87))return;
    const tint=s.score.tint,b=s.b;
    const y=intro?68:46;
    c.save();
    if(!intro)c.globalAlpha=Math.min(1,(.87-age)*6);
    if(!reduced()&&!intro)c.translate(-round(62*Math.max(0,1-age*7)**2),0);
    for(let i=0;i<4;i++){
      const w=23-(i%2)*8;
      plate(c,60+i*4,y+3+i*6,w,3,tint,2);
      plate(c,233-i*4,y+3+i*6,w,3,tint,2);
    }
    plate(c,75,y+2,172,30,'#1107199a',9);
    plate(c,75,y,171,29,ink,9);
    plate(c,76,y,40,29,tint,9);
    c.drawImage(b.portrait.data,81,y,32,28);
    type(c,intro?'BOSS MIX  /  '+round(60/s.spb)+' BPM':'PHASE 2',174,y+10,7.5,tint,107,'Bits');
    type(c,intro?b.displayName:s.name,171,y+25,17,cream,108);
    c.restore();
  }
  function valves(c,s,art) {
    for(const lane of s.lanes) {
      const time=(s.t-lane.at)*s.spb;
      if(time>.49)continue;
      c.save();c.translate(lane.x,s.b.floor);
      const charging=time<0;
      const d=clamp(1+time/s.spb,0,1);
      const r=round(8+(1-d)*10);
      rect(c,-16,0,33,7,'#160f27');
      rect(c,-15,1,31,3,'#912b3d');
      for(let j=-3;j<=3;j++){
        rect(c,j*4-1,1,3,4,abs(j)<=d*3?gold:'#572739');
        rect(c,j*4-1,1,3,1,cream);
      }
      art.glow(c,0,-13,41,'#ff4a23',.3+.22*d);
      if(charging) {
        rect(c,-7,-48,15,48,'#ff722120');
        for(let dir of [-1,1]){
          rect(c,r*dir-1,-6,3,6,cream);
          for(let j=0;j<6;j++)rect(c,r*dir,-11-7*j,1,4,danger);
        }
        mark(c,0,-57,false,d>.77);
        for(let j=0;j<2;j++){
          const y=-11-j*14-(reduced()?0:round(8*d));
          art.line(c,-5,y,0,y-5,2,gold);art.line(c,0,y-5,5,y,2,gold);
        }
      }else{
        const fade=1-time/.49;
        c.globalAlpha=fade;
        for(let i=0;i<7;i++){
          const h=round(16+24*fade+10*Math.sin(i*3.1));
          rect(c,-7+2*i,-h,2,h,i%2?danger:'#ffc046');
          rect(c,-7+2*i,-h*.44,2,h*.44,cream);
        }
        if(!reduced())for(let i=0;i<13;i++){
          const k=round(8+Math.sin(i*2.4)*4), sign=i%2?-1:1;
          const y=-round((i*13+time*92)%59);
          art.puff(c,k*sign,y,round(2+4*fade),fade,art.warm);
        }
      }
      c.restore();
    }
  }
  function lockOn(c,s,art){
    if(!protectedTurn(s))return;
    const p=s.g.player,b=s.b,hot=abs(errorSeconds(s))<=tolerance(s);
    const px=round(center(p)),py=round(mid(p)),bx=round(center(b)),by=round(mid(b));
    c.save();
    const radius=Math.ceil(Math.max(p.size.x,p.size.y)*.62)+3;
    art.arc(c,px,py,radius,radius,0,PI*2,2,ink);
    art.arc(c,px,py,radius,radius,0,PI*2,1,mint);
    if(!s.replied&&errorSeconds(s)<=tolerance(s)){
      const halfW=Math.ceil(b.size.x/2)+3,halfH=Math.ceil(b.size.y/2)+3;
      for(const side of [-1,1])for(const end of [-1,1]){
        const x=bx+side*halfW,y=by+end*halfH;
        rect(c,x-(side>0?6:0)-1,y-1,10,4,ink);
        rect(c,x-1,y-(end>0?6:0)-1,4,10,ink);
        rect(c,x-(side>0?6:0),y,8,2,hot?mint:gold);
        rect(c,x,y-(end>0?6:0),2,8,hot?mint:gold);
      }
      if(hot)diamond(c,px,py-radius-6,4,mint);
    }
    c.restore();
  }
  function response(c,s,art) {
    const age=ig.Timer.time-s.reply;
    if(age>=.36)return;
    const [x0,y0,x1,y1]=s.returnPath;
    c.save();c.globalAlpha=1-age/.36;
    const length=Math.ceil(Math.hypot(x1-x0,y1-y0));
    for(let i=0;i<=length;i++){
      const u=i/(length||1);
      const x=round(x0+(x1-x0)*u),y=round(y0+(y1-y0)*u);
      const w=reduced()?2:round(2+Math.sin(u*PI)*(6+5*Math.sin(u*35-age*40)));
      rect(c,x,y-w,1,2*w+1,mint);
      rect(c,x,y-1,2,3,cream);
    }
    if(!reduced())for(let i=0;i<3;i++){
      const r=round(20+age*87-i*5);
      art.arc(c,x0,y0,r,r,0,PI*2,1,i===1?mint:cream);
    }
    c.restore();
  }
  function draw(g) {
    const s=g.cadence;
    if(!s||s.b!==g.boss||!valid(g))return;
    const c=ig.system.context,art=EntityBossBurst.art;
    c.save();c.scale(ig.system.scale,ig.system.scale);
    c.save();c.translate(-round(g._rscreen.x),-round(g._rscreen.y));
    if(s.move==='steam')valves(c,s,art);
    lockOn(c,s,art);
    response(c,s,art);
    c.restore();
    announce(c,s);
    if(!(g.introTime>0))strip(c,s);
    c.restore();
  }
  return {update,draw,arrangement,protectedTurn,errorSeconds,tolerance};
})();
