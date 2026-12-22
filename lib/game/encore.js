// The old builds pushed analytics events. Keep their call sites local.
window._gaq = {push() {}};
window.Encore = (() => {
  'use strict';
  const ink='#110f20', paper='#fff1d2', gold='#ffcb37', coral='#ff5034', mint='#55f1ce';
  const tracks=[
    ['MegaBase','8bitFly','MEGABASE','Go right. Ride to Warp.',gold],
    ['SmokeMan','smokeman','SMOKE ZONE','Cross the rooftops',coral],
    ['MirrorMan','mirrorZone','MIRROR ZONE','Watch the reflections',mint],
    ['LaserMan','laserZone','LASER ZONE','Time the beams','#ff739d'],
    ['ShadowArena','shadowArena','SHADOW ARENA','Face Shadow Fist','#b09aff']
  ];
  const labTrack=['RhymeLab','8bitFly','RHYME LAB','Find the rhyme',gold];
  const bonusTrack=['AfterHours','8bitFly','AFTER HOURS','Catch the last train',mint];
  const rushTrack=['Rush','shadowArena','BOSS RUSH','Four fights. One life.',gold];
  function hasTrain(){return !!window.LevelAfterHours}
  function choices(){return hasTrain()?[...tracks,labTrack,bonusTrack,rushTrack]:[...tracks,rushTrack]}
  let practice=0, returnZone=0, customBeat=null;
  let opponent=null;
  function perform(index,beat,guest=null){
    if((Campaign.classic&&!guest)||index<1||index>4)return;
    practice=next=index;customBeat=beat;opponent=guest;
    ig.Timer.timeScale=1;ig.system.setGame(MyGame);
  }
  let classroom=false, queuedRush=null, next=0, unlocked=false;
  const ctx=()=>ig.system.context;
  const rect=(x,y,w,h,color)=>{let c=ctx();c.fillStyle=color;c.fillRect(x,y,w,h)};
  function type(s,x,y,size,color=paper,font='Bits',align='left',width=640){
    let c=ctx();c.textAlign=align;c.font=size+'px '+font;c.textBaseline='alphabetic';c.fillStyle=color;c.fillText(s,x,y,width);
  }
  function slab(x,y,w,h,color,lean=9){
    let c=ctx();c.beginPath();c.moveTo(x+lean,y);c.lineTo(x+w,y);c.lineTo(x+w-lean,y+h);c.lineTo(x,y+h);c.closePath();c.fillStyle=color;c.fill();
  }
  function music(name){
    if(!ig.music.namedTracks[name]) ig.music.add('media/audio/'+name+'.*',name);
    ig.music.loop=true;
    Studio.apply();
    if(unlocked)ig.music.play(name);
  }
  // A gamepad press doesn't grant media playback permission in every browser.
  const audioGate=document.getElementById('audioGate');
  audioGate.addEventListener("click",unlock);
  function unlock(event){
    if(!window.ig?.soundManager)return;
    ig.soundManager.audioContext?.resume();
    if(event&&!audioGate.hidden&&(event.target!==audioGate||event.type==="click")){
      audioGate.hidden=true;
      if(!ig.game?.paused&&!ig.game?.desk)ig.music.play();
    }
    if(!unlocked){unlocked=true;if(window.StartScreen && ig.game instanceof StartScreen)music('splash')}
  }
  for(const event of ['keydown','pointerdown'])addEventListener(event,unlock,{capture:true});
  if(!document.documentElement.requestFullscreen&&!document.documentElement.webkitRequestFullscreen)document.querySelector('#full').hidden=true;
  document.querySelector('#full').onclick=e=>{
    e.currentTarget.blur();
    if(document.fullscreenElement)document.exitFullscreen().catch(()=>{});
    else if(document.documentElement.requestFullscreen)document.documentElement.requestFullscreen().catch(()=>{});
    else if(document.documentElement.webkitRequestFullscreen)document.documentElement.webkitRequestFullscreen();
  };
  for(const font of ['Poster','Bits'])document.fonts.load('16px '+font);
  const move=()=>ig.input.pressed('down')?1:ig.input.pressed('up')?-1:0;
  function titleInit(g){
    ig.input.unbindAll();
    g.invite=BeatMatch.receive();
    profile(g);g.side=0;g.duet=false;
    g.selecting=selectOnReturn;g.choice=selectOnReturn?Math.max(1,tracks.findIndex((tr,i)=>i>0&&!g.profile?.clears?.[tr[0]])):0;selectOnReturn=false;
    if(g.selecting&&returnZone)g.choice=returnZone;
    returnZone=0;
    for(const [key,action] of Object.entries({M:'beats',C:'practice',V:'layout',T:'lesson',L:'lesson',LEFT_ARROW:'ghostLeft',RIGHT_ARROW:'ghostRight',SPACE:'start',ENTER:'confirm',UP_ARROW:'up',DOWN_ARROW:'down',W:'up',S:'down',ESC:'back'})) ig.input.bind(ig.KEY[key],action);
    music(g.selecting?tracks[g.choice][1]:'splash');
  }
  function profile(g){
    g.profile=read();
    g.concert=!!window.Finale?.start&&count(g.profile)===4;
    g.bookmark=Bookmark.find(g.profile);
    g.resume=!!g.bookmark;
  }
  let openBeatLink=location.hash==='#beats';
  function titleUpdate(g){
    if(openBeatLink&&!g.invite){openBeatLink=false;SoundRoom.makeBeat(true);return}
    if(g.invite){
      const q=g.invite;
      if(ig.input.pressed('back'))g.invite=null;
      else if(ig.input.pressed('confirm')||ig.input.pressed('start')){
        g.selectSFX.play();perform(q.index,q.beat,q);
      }
      return;
    }
    if(ig.input.pressed('layout')){
      const oldConcert=g.concert;
      Campaign.flip();
      profile(g);
      if(!g.selecting&&g.choice>=3&&oldConcert!==g.concert){
        g.choice=g.concert?g.choice+1:Math.max(3,g.choice-1);
        music('splash');
      }
      g.selectSFX.play();
      return;
    }
    if(g.selecting&&g.choice>=1&&g.choice<=4&&!Campaign.classic&&ig.input.pressed('practice')){
      practice=next=g.choice;g.selectSFX.play();ig.system.setGame(MyGame);return;
    }
    if(!g.selecting&&ig.input.pressed('beats')){SoundRoom.makeBeat();return}
    if(!g.selecting&&ig.input.pressed('lesson')){
      g.selectSFX.play();classroom=true;ig.system.setGame(MyGame);return;
    }
    if(!g.selecting&&g.choice===0&&g.bookmark&&(ig.input.pressed('ghostLeft')||ig.input.pressed('ghostRight'))){
      g.resume=!g.resume;g.selectSFX.play();
    }
    if(!g.selecting && g.choice===2 && Mixtape.tracks?.length>1 && (ig.input.pressed('ghostLeft')||ig.input.pressed('ghostRight'))){
      g.side=1-g.side;g.selectSFX.play();music(g.side?'nightshift':'smokeman');
    }
    if(g.selecting && (ig.input.pressed('ghostLeft')||ig.input.pressed('ghostRight'))){
      const id=choices()[g.choice]?.[0];
      if(id==='Rush'){g.duet=!g.duet;g.selectSFX.play()}
      else if(RunGhost.target(id,g.profile?.clears?.[id]?.best)){RunGhost.toggle();g.selectSFX.play()}
    }
    let delta=move();
    if(delta){
      g.selectSFX.play();
      const n=g.selecting?choices().length:g.concert?6:5;
      const was=g.choice;
      g.choice=(g.choice+delta+n)%n;
      if(g.selecting)music(choices()[g.choice][1]);
      else if(g.choice===2&&Mixtape.tracks?.length>1)music(g.side?'nightshift':'smokeman');
      else if(g.choice===3&&g.concert)music('homecoming');
      else if(was===2||was===3&&g.concert)music('splash');
    }
    if(g.selecting && ig.input.pressed('back')){g.selecting=false;g.choice=1;music('splash');return}
    if(ig.input.pressed('start')||ig.input.pressed('confirm')){
      g.selectSFX.play();
      if(!g.selecting && g.choice===1){g.selecting=true;g.choice=1;music(tracks[1][1]);return}
      if(!g.selecting && g.choice===2){Mixtape.start(g.side);return}
      if(!g.selecting&&g.concert&&g.choice===3){Finale.start();return}
      if(!g.selecting && g.choice===(g.concert?4:3)){ig.system.setGame(ListeningRoom);return}
      if(!g.selecting && g.choice===(g.concert?5:4)){ig.system.setGame(Credits);return}
      if(g.selecting&&choices()[g.choice]===labTrack){RhymeLab.start();return}
      if(g.selecting&&choices()[g.choice]===rushTrack){launchRush([],g.duet?newDuo():null);return}
      next=g.selecting?g.choice:g.resume?Bookmark.select(g.bookmark):0;
      ig.system.setGame(MyGame);
    }
  }
  function layoutSwitch(g){
    const classic=Campaign.classic,accent=classic?mint:gold;
    const hotkey=inputHint('V','VIEW','TAP');
    if(g.selecting){
      slab(296,10,327,32,'#282438');
      type(hotkey+'  /  '+Campaign.name(),309,32,15,accent);
      type(classic?'BASE MAPS':window.CutsNorth||window.CutsSouth?Campaign.count(g.profile)+'/4 GOLD':'MAIN SAVE',609,32,14,paper,'Bits','right');
    }else{
      slab(323,355,328,79,ink);
      slab(319,355,10,79,accent);
      type(Campaign.name(),345,389,31,accent,'Poster');
      type(hotkey+'  SWITCH',616,385,14,paper,'Bits','right');
      type(classic?'ORIGINAL ROUTES  /  OWN SAVE':window.CutsNorth||window.CutsSouth?'NEW ROUTES  /  '+Campaign.count(g.profile)+' OF 4 GOLD':'MAIN CAMPAIGN SAVE',343,415,14,paper,'Bits','left',278);
    }
  }
  // One measure of the actual shortcut, filmed by tools/playtest/sleeves.cjs.
  // Load only the record being browsed. Classic keeps the earlier cover art.
  const sleeves=[null,'media/sleeves/SmokeMan.webp','media/sleeves/MirrorMan.webp',
    'media/sleeves/LaserMan.webp','media/sleeves/ShadowArena.webp'];
  const decoded=[];
  function preview(c,i,track,cover){
    if(!Campaign.classic&&sleeves[i]){
      if(!decoded[i]){
        const image=decoded[i]=new Image();
        image.src=window.packAssets?.[sleeves[i]]||sleeves[i];
      }
      const film=decoded[i];
      if(film.complete&&film.naturalWidth===1600){
        const beat=pulse({track});
        const time=beat.index+beat.delta*beat.bpm/60;
        const f=EncoreFeel.reduced()?16:Math.floor(Math.max(0,time)%4*7.5);
        c.drawImage(film,(f%5)*320,Math.floor(f/5)*240,320,240,-160,-124,320,240);
        return;
      }
    }
    c.drawImage(cover.data,-160,-124,320,240);
  }
  function stageMenu(g){
    const c=ctx(), i=g.choice, track=choices()[i], rush=track===rushTrack, color=track[4], record=g.profile?.clears?.[track[0]];
    const lab=track===labTrack;
    const duo=rush&&g.duet;
    const best=rush?rushBest(duo):0;
    const guest=RunGhost.guest(track[0]);
    const stats=guest?'GUEST  '+guest.seconds.toFixed(2)+' SEC':lab?'BEST   '+RhymeLab.best():rush?(best?'BEST  '+best.toFixed(2)+' SEC':duo?'LOCAL CO-OP':'TIME ATTACK'):record?'BEST  '+record.best.toFixed(2)+' SEC':i?'UNCLEARED':'HOME STUDIO';
    c.save();
    rect(0,0,640,480,ink);
    for(let j=0;j<28;j++)for(let k=0;k<40;k++){
      rect(k*16,j*16,2,2,'#322235');
    }
    type('SIDE A   /   '+count(g.profile)+' OF 4 CLEARED',24,36,14,gold);
    layoutSwitch(g);
    type('STAGE',20,93,57,paper,'Poster','left',111);type('SELECT',140,93,57,color,'Poster','left',129);
    choices().forEach((tr,n)=>{
      let y=130+n*(hasTrain()?33:44),active=i===n;
      slab(15,y-22,248,hasTrain()?30:39,active?color:'#282438');
      type('0'+(n+1),31,y+1,16,active?ink:tr[4]);
      type(tr[2],69,y+4,hasTrain()?25:30,active?ink:paper,'Poster','left',Campaign.owned(g.profile,tr[0])?120:151);
      if(Campaign.owned(g.profile,tr[0])){
        c.fillStyle=active?ink:gold;c.beginPath();c.arc(204,y-5,8,0,2*Math.PI);c.fill();
        rect(202,y-7,4,4,active?color:ink);
      }
      if(RunGhost.guest(tr[0]))type('G',226,y+3,21,active?ink:gold);
      else if(g.profile?.clears?.[tr[0]])type('*',226,y+3,22,active?ink:mint);
    });
    const cover=g.covers[lab?6:track===bonusTrack?5:rush?1+Math.floor(ig.Timer.time*.65)%4:i]||g.covers[0];
    c.save();c.translate(458,181);c.rotate(.027);
    rect(-162,-126,332,252,color);rect(-166,-130,332,252,paper);
    preview(c,i,track,cover);
    rect(-160,83,320,33,ink);
    type(stats,-147,106,14,paper);
    type(rush?'4 ROUNDS':grids[track[1]][0]+' BPM',146,106,14,color,'Bits','right');
    c.restore();
    const ghost=RunGhost.target(track[0],record?.best);
    type(rush?(duo?'←   2P   /   DUET   →':'←   SOLO   /   1P   →'):ghost?(guest?'←  GUEST GHOST   ':'←  BEST RUN GHOST   ')+(RunGhost.on?'ON':'OFF')+'  →':track[3].toUpperCase(),297,343,28,ghost||rush?mint:paper,'Poster','left',322);
    const b=pulse({track});
    for(let j=0;j<4;j++)rect(298+j*80,364,75,6,b.index%4===j?color:'#473653');
    const train=track===bonusTrack;
    if(i>=1&&i<=4&&!Campaign.classic){
      slab(14,378,252,62,'#282438');
      type(inputHint('C','RB','TAP')+'   BOSS PRACTICE',27,405,24,mint,'Poster','left',222);
      type('6 BARS  /  NO DAMAGE',27,428,13,paper);
    }else{
    type(lab?'12 BARS':train?'RUN THE TRAIN':duo?'P1   /   FIGHT':rush?'FULL HP EACH ROUND':'TAP FIRE ON BEAT',24,405,24,color,'Poster');
    type(lab?'PICK THE RHYMING WORD':train&&record?(record.records||0)+'/12 LP  '+(record.express||0)+'/3 EXPRESS':train?'12 RECORDS  /  3 SIDES':duo?'DJ POWERS YOUR SHOTS':rush?'STANDARD GEAR':'4 IN A ROW  /  +'+(g.profile?.beatHeal||5)+' HP',24,428,14,paper);
    }
    if(i>=1&&i<=4&&!Campaign.classic){
      const found=Campaign.owned(g.profile,track[0]);
      const advice=[
        ['UPDRAFT','DASH THROUGH THE RING ABOVE ROOF 1'],
        ['REFRACTION','DASH INTO THE DIAMOND BY DOOR 1'],
        ['SKYLINE','JUMP RIGHT OVER THE FIRST SHAFT'],
        ['LANTERN FALL','DROP BELOW THE BOOK. SLAM THE DRUM']
      ][i-1];
      type(found?'GOLD RECORD  /  +1 POINT':advice[0]+'   /   FIND GOLD',297,405,24,found?gold:color,'Poster','left',318);
      type(found?'SOUND ROOM  →  MAKE BEATS  →  GOLD':advice[1],297,428,13,paper,'Bits','left',318);
    }else{
    type(lab?'SHOOT OR DASH':train&&record?'HOLD UP FOR EXPRESS':train?'KEEP MOVING':duo?'P2   /   DJ   •   F   G':rush?'BEAT YOUR TIME':i%2?'NEEDLE DROP':'HOLD FIRE FOR AUTO',297,405,24,color,'Poster');
    type(lab?'BONUS FOR A NEEDLE DROP':train&&record?'RUN RIGHT OVER A TEAL STRIP':train?'JUMP THEN DASH ACROSS GAPS':duo?'4 BEATS IN A ROW BLOCK A HIT':rush?'SEPARATE FROM YOUR CAMPAIGN':i%2?inputHint('AIR  /  DOWN + C TO BOUNCE','AIR  /  DOWN + RB TO BOUNCE','AIR  /  DOWN + DASH TO BOUNCE'):'DASH THROUGH SHOTS TO COUNTER',297,428,13,paper,'Bits','left',318);
    }
    rect(0,444,640,36,'#080712');
    type('↑ ↓  CHOOSE',23,468,14,paper);
    type(inputHint('SPACE  PLAY','A  PLAY','TAP  PLAY'),257,468,14,gold);
    type(inputHint('ESC  BACK','B  BACK','BACK'),612,468,14,paper,'Bits','right');
    c.restore();
  }
  function invitation(g){
    const q=g.invite,c=ctx();
    c.save();
    rect(0,0,640,480,ink);
    c.save();c.translate(320,126);c.rotate(-.04);
    slab(-369,-124,741,235,coral);
    c.drawImage(g.covers[q.index].data,-335,-244,670,502);
    c.restore();
    rect(0,0,640,480,'#13092685');
    slab(-19,21,319,40,ink);type('MEGA RAN  /  BEAT MATCH',20,48,17,mint);
    const boss=BeatMatch.names[q.index].toUpperCase();
    type(boss,24,160,99,ink,'Poster','left',435);
    type(boss,27,154,99,paper,'Poster','left',435);
    slab(463,66,162,109,gold,21);
    type(q.score+'/12',544,134,67,ink,'Poster','center',110);
    type('TO BEAT',538,159,15,ink,'Bits','center');
    slab(9,183,621,122,ink,24);
    const bar=EncoreFeel.reduced()?0:Math.floor(ig.Timer.time/.15)%32;
    const palette=['#ff92b2','#f6a1d2','#bc9cff','#89adff',mint,gold,'#ffa343',coral];
    for(let j=0;j<32;j++)for(let i=0;i<8;i++){
      rect(49+j*17,203+i*10,14,7,q.beat[32*i+j]==='1'?palette[i]:j===bar?'#785385':j%4?'#241b35':'#3b2d4c');
    }
    type('100 BPM   /   '+(q.beat[256]==='G'?'GOLD':q.beat[256]==='X'?'2012':'SYNTH')+' KIT   /   SIX BARS',320,333,17,gold,'Bits','center');
    type('Hold '+inputHint('Enter','X','Fire')+' and dodge. Beat four fires a bonus shot.',320,370,25,paper,'Poster','center',574);
    slab(26,397,385,63,mint);type(inputHint('SPACE','A','TAP')+'   /   PLAY CHALLENGE',214,441,36,ink,'Poster','center',322);
    slab(418,397,190,63,'#392d50');type(inputHint('ESC','B','TAP')+'   /   TITLE',513,439,29,paper,'Poster','center',158);
    c.restore();
  }
  function title(g){
    if(g.invite)return invitation(g);
    if(g.selecting)return stageMenu(g);
    const c=ctx(),t=ig.Timer.time;c.save();
    rect(0,0,640,480,ink);
    c.save();c.beginPath();c.moveTo(339,0);c.lineTo(640,0);c.lineTo(640,480);c.lineTo(235,480);c.closePath();c.clip();
    c.drawImage(g.background.data,133,0,640,480);
    c.restore();
    for(let j=0;j<30;j++)for(let i=0;i<21;i++){
      const s=1+((i+j)%4===0?2:0);
      if(i*16<309-j*3.4)rect(i*16,j*16,s,s,'#322235');
    }
    slab(224,0,117,480,coral,104);slab(238,0,108,480,gold,104);
    {
      c.save();c.translate(29,39);c.scale(.96,.924);c.rotate(-.057);
      type('FOURFOLD  /  ENCORE',4,0,15,gold);
      for(const [name,y,color] of [['MEGA',115,paper],['RAN',218,gold]]){
        for(let k=9;k>=0;k--)type(name,-k*.6,y+k,148,k?coral:color,'Poster','left',263);
      }
      slab(-9,235,260,41,paper);
      type('IN LANGUAGE ARTS',5,268,36,ink,'Poster','left',232);
      c.restore();
    }
    let options=[g.resume?'CONTINUE':'PLAY','STAGE SELECT','SIDE B  /  MIXTAPE','SOUND ROOM',count(g.profile)===4?'CREDITS + MIX':'CREDITS'];
    if(g.concert)options.splice(3,0,Finale.cleared?.()?'HOMECOMING *':'HOMECOMING');
    options.forEach((s,i)=>{
      let y=(g.concert?316:319)+i*(g.concert?24:29),on=g.choice===i;
      if(on)slab(16,y-(g.concert?19:21),211,g.concert?23:28,gold);
      if(on)type('>',27+Math.round(2*Math.sin(t*6)),y,19,ink);
      type(s,52,y,g.concert?22:25,on?ink:i===3&&g.concert?mint:paper,'Poster');

    });
    if(g.choice===0&&g.bookmark){
      const r=g.bookmark;
      slab(307,350,351,90,ink);
      type(g.resume?'←   '+tracks.find(t=>t[0]===r.zone)[2]+'   →':'←   MEGABASE   →',331,386,28,gold,'Poster','left',286);
      type(g.resume?'SAVED   '+stamp(r.seconds)+'    '+r.hp+' HP':'START IN THE STUDIO',333,417,14,mint,'Bits','left',278);
    }else if(g.choice===0||g.choice===1){
      layoutSwitch(g);
    }else if(g.concert&&g.choice===3){
      slab(307,350,351,90,ink);
      type('THE LAST SAMPLE',331,382,31,gold,'Poster');
      type('FINALE   /   100 BPM   /   90 SEC',333,404,14,paper);
      type('BEST   '+String(Finale.best()).padStart(6,'0'),333,425,14,mint);
    }else if(g.choice===2&&Mixtape.tracks?.length>1){
      slab(308,351,346,88,ink);
      type(g.side?'←   NIGHT SHIFT   →':'←   MIXTAPE   →',332,383,29,gold,'Poster','left',288);
      type(g.side?'02    120 BPM   /   66 SEC':'01    115 BPM   /   52 SEC',334,405,14,paper);
      const grade=Mixtape.bestGrade?.(g.side);
      type('BEST   '+String(Mixtape.best(g.side)).padStart(6,'0')+(grade?'   /   RANK '+grade:''),335,425,13,mint);
    }else if(g.choice===(g.concert?4:3)){
      slab(307,350,351,90,ink);
      type('LISTEN OR MAKE BEATS',330,386,28,gold,'Poster','left',282);
      type('SONGS  /  DRUM MACHINE',331,417,14,paper);
    }else if(g.choice===2){
      slab(314,382,326,49,ink);
      type('4 WAVES   /   52 SECONDS',337,404,15,gold);
      type('BEST   '+String(Mixtape.best()).padStart(6,'0'),337,422,13,mint);
    }
    rect(0,444,640,36,ink);
    rect(8,447,171,30,mint);
    type(inputHint('M  MAKE BEATS','RB  MAKE BEATS','MAKE BEATS'),94,468,15,ink,'Bits','center',157);
    type(EncoreControls.pad?'A  SELECT':EncoreControls.touch?'TAP  SELECT':'SPACE  SELECT',199,468,15,gold);
    type(inputHint('T  FIRST BELL','Y  FIRST BELL','FIRST BELL'),387,468,14,mint,'Bits','left',146);
    for(let i=0;i<13;i++){
      let h=4+Math.floor(14*(.5+.5*Math.sin(i*.5+t*4))*Math.abs(Math.cos(i*.3-t*2)));
      rect(545+i*6,471-h,4,h,i%6<2?coral:gold);
    }
    c.restore();
  }
  // Each round gets a fresh game. Only the four-fight time is persisted.
  const newDuo=()=>({hits:0,blocks:0,best:0});
  const rushKey=duo=>duo?'megaRan.duet.seconds.v1':'megaRan.rush.seconds.v1';
  const records=[0,0];
  function rushBest(duo){
    let fastest=records[duo?1:0];
    try{const t=Number(localStorage.getItem(rushKey(duo)));if(Number.isFinite(t)&&t>0)fastest=fastest?Math.min(fastest,t):t}catch{}
    return records[duo?1:0]=fastest;
  }
  function launchRush(splits,duo){
    queuedRush={splits,duo};
    next=splits.length+1;
    ig.system.setGame(MyGame);
  }
  function finishRound(g){
    g.rush.push(g.runSeconds);
    g.total=g.rush.reduce((a,b)=>a+b,0);
    if(g.rush.length===4){
      const best=rushBest(g.duo);
      g.newBest=!best||g.total<best;
      if(g.newBest){
        records[g.duo?1:0]=g.total;
        try{localStorage.setItem(rushKey(g.duo),String(g.total))}catch{g.sessionOnly=true}
      }
    }
  }
  function failedRush(g){
    g.lost=true;g.total=g.rush.reduce((a,b)=>a+b,0);
    freeze(g);
  }
  function start(g){
    if(g.school){g.loadLevel(Bell.level);return}
    g.loadLevel(g.levels[choices()[next][0]]);next=0}
  function entered(g,level){
    EncoreWorld.onStage(g);
    if(g.school){Bell.start(g);music(g.track[1]);return}
    g.track=choices().find(t=>g.levels[t[0]]===level)||tracks[0];
    if(ig.music.currentTrack)ig.music.stop();
    g.rhythm=g.bestChain=0;g.lastBeat=null;g.flashBeat=-10;g.introTime=g.track===tracks[0]?6:2.8;g.startTime=ig.Timer.time;g.clearAt=0;
    const p=g.getEntitiesByType(EntityMegaran)[0];
    if(g.rush||g.practice){
      const [x,y,top]=[[684,1794,1680],[3050,898,784],[5122,1346,1216],[874,1698,1652]][g.practice?g.practice.index-1:g.rush.length];
      p.pos={x,y};p.last={x,y};p.vel={x:0,y:0};
      g.screen.x=x-160;g.screen.y=top;
      if(g.practice){p.makeInvincible(0);g.introTime=0}
      else{g.round=g.rush.length+1;Duet.begin(g)}
    }
    if(p)g.respawnPosition={...p.pos};
    g.player=p;g.boss=null;g.splits={};g.splitCard=null;g.newSample=null;g.courseComplete=false;g.courseStats=null;
    if(!g.practice){RunGhost.begin(g);Bookmark.restore(g)}
    if(g.practice?.beat)Plant.accompany(g.practice.beat);
    else music(g.track[1]);
  }
  // Key each time by the map trigger, including routes with optional shortcuts.
  const finalChecks={SmokeMan:'468,1776',MirrorMan:'2824,864',LaserMan:'4888,1312',ShadowArena:'944,1452'};
  function checkpoint(g,point){
    if(g.practice)return;
    const id=g.track[0],now=ig.Timer.time,p=g.player,key=point.pos.x+','+point.pos.y;
    const seconds=now-g.startTime;
    if((!finalChecks[id]&&id!=='AfterHours')||seconds<1.1||g.splits[key]!==undefined||g.rush||g.clearAt)return;
    const last=key===finalChecks[id];
    const previous=g.replay?.guest?g.replay.splits?.[key]:g.gameState.clears[id]?.splits?.[key];
    const delta=Number.isFinite(previous)?seconds-previous:null;
    g.splits[key]=seconds;
    if(finalChecks[id])g.pendingBookmark=key;
    let heal=0;
    if(last){
      heal=Math.max(0,Math.ceil(.6*g.gameState.maxHealth)-p.health);
      if(heal){p.health+=heal;g.gameItem.play();EncoreFeel.pickup(p,'+'+heal+' HP')}
    }
    if(id==='AfterHours'&&delta===null)return;
    g.splitCard={at:now,seconds,delta,last,heal,left:p.pos.x-g.screen.x>=160};
  }
  function stamp(t){
    return Math.floor(t/60)+':'+(t%60).toFixed(2).padStart(5,'0');
  }
  function splitCard(g){
    const q=g.splitCard;
    if(!q||g.boss||!g.player||g.clearAt)return;
    const age=ig.Timer.time-q.at;
    if(age>1.65)return;
    const c=ctx(),x=q.left?10:421,y=400;
    const color=q.delta===null?gold:q.delta<=0?mint:'#ff9674';
    c.save();
    c.globalAlpha=Math.min(1,(1.65-age)*4);
    if(!EncoreFeel.reduced())c.translate((q.left?-1:1)*Math.round(27*Math.pow(Math.max(0,1-age*6),3)),0);
    slab(x,y,209,58,ink,9);slab(x,y,14,58,color,9);
    type(q.resumed?'BACK ON TRACK':q.last?'BOSS CHECKPOINT':'CHECKPOINT',x+20,y+24,23,color,'Poster','left',173);
    type(stamp(q.seconds),x+19,y+46,14,paper);
    const extra=q.heal?'+'+q.heal+' HP':q.delta===null?'':(q.delta>0?'+':'')+q.delta.toFixed(2);
    type(extra,x+187,y+46,14,color,'Bits','right',83);
    c.restore();
  }
  function rehearsalHud(g){
    const r=g.practice,s=g.cadence,c=ctx();c.save();
    slab(7,9,208,39,ink);slab(423,9,210,39,ink);
    type(r.beat&&s?.drum?'AB'[s.phase-1]+'   /   '+s.drum:r.beat?'YOUR BEAT':'BOSS PRACTICE',21,36,26,mint,'Poster','left',178);
    for(let i=0;i<6;i++){
      const x=441+i*29;
      const answer=r.hits[i];
      rect(x,21,22,14,answer?mint:answer===false?coral:s?.bar===i?gold:'#55455c');
      if(answer)rect(x+9,26,4,4,ink);
      const hit=r.touched[i];
      rect(x,39,22,4,hit?coral:i<s?.bar?mint:'#55455c');
      if(hit)rect(x+9,36,4,9,coral);
    }
    if(r.beat)Plant.monitor(r.beat);else if(s?.bar>=0){slab(232,10,176,35,ink);type('BAR '+(s.bar+1)+' OF 6',320,34,16,gold,'Bits','center')}else meter(g);
    const contact=ig.Timer.time<r.contactUntil&&!(r.hits[s?.bar]&&ig.Timer.time<r.until);
    const cue=contact?'HIT   /   '+s.cue+' NEXT TIME':s?.bar>=0?ig.Timer.time<r.until?r.note:null:(r.guest?'BEAT '+r.guest.score+'/12   /   ':'')+(r.beat?'HOLD '+inputHint('ENTER','X','FIRE')+' AND DODGE':inputHint('ENTER','X','FIRE')+'   /   TAP ON THE MINT DIAMOND');
    if(cue){
      slab(153,58,334,32,ink);
      type(cue,320,80,14,contact?coral:r.note===cue?r.color:paper,'Bits','center',305);
    }
    c.restore();
  }
  function hud(g){
    let c=ctx(),s=g.gameState,t=g.track,p=g.player;
    if(g.practice)return rehearsalHud(g);
    const active=g.entities.find(e=>!e._killed && e.activated && (e instanceof EntityComputerInterface || (e instanceof EntityConstructionInterface && e.zone)));
    g.inTerminal=!!active;
    if(active){terminal(g,active);return}
    c.save();
    // Fade just the panel the player passes underneath on a high jump.
    const x=p?p.pos.x-g.screen.x+11:160;
    const dim=p?Math.max(.08,Math.min(1,(p.pos.y-g.screen.y-26)/20)):1;
    c.globalAlpha=x<121?dim:1;
    slab(9,10,202,42,ink,10);slab(5,10,13,42,gold,9);
    g.hudImage.drawTile(10,7,12,16);
    type(g.rush?g.round+'/4':'×'+s.lives,48,36,g.rush?13:16,paper);
    let n=Math.ceil(Math.max(0,p?.health||0)*20/s.maxHealth);
    for(let i=0;i<20;i++)rect(81+i*6,19,5,13,i<n?(n<=5?coral:mint):'#493345');
    rect(81,36,115,4,'#554355');
    rect(81,36,Math.floor(115*Math.min(1,s.experience/(g.xpLevels[s.level]||1))),4,gold);
    c.globalAlpha=x>192?dim:1;
    if(g.boss){
      slab(420,10,211,42,ink);
      type(g.boss.displayName||'BOSS',433,37,18,coral,'Poster','left',78);
      for(let i=0;i<20;i++)rect(516+i*5,22,4,15,i<20*g.boss.health/g.boss.maxHealth?coral:'#493345');
    }else{
      slab(432,10,199,33,ink);
      type('LV '+s.level,450,32,14,gold);
      type(t[2],616,32,14,paper,'Bits','right',119);
    }
    c.globalAlpha=x>101&&x<215?dim:1;
    if(g.dj)Duet.draw(g);
    else if(g.cadence?.bar>=0&&g.boss){
      // The lower score already shows the attack clock. Use this space to
      // show when the player can spend another dash instead.
      const ready=p?.dashCooldown<=0&&(!p.airDashUsed||p.standing);
      slab(239,10,163,35,ink);
      type(ready?inputHint('C  DASH','RB  DASH','DASH READY'):p?.airDashUsed?'LAND TO DASH':'CHARGING',320,33,14,ready?mint:paper,'Bits','center',146);
    }else meter(g);
    c.globalAlpha=x<103?dim:1;
    if(t===bonusTrack){
      const course=g.getEntityByName('afterHours');
      if(course){
        slab(431,44,197,33,ink);
        type('SIDE '+(course.section||1)+'/3   '+(course.records||0)+'/'+(course.total||0)+' LP',614,65,13,mint,'Bits','right',164);
        rect(442,71,174,3,'#494253');rect(442,71,Math.round(174*(course.distance||0)),3,gold);
      }
    }
    if(g.replay){
      slab(10,52,163,24,ink,5);
      type((g.replay.guest?'GUEST  ':'BEST  ')+g.replay.seconds.toFixed(2),23,70,14,g.replay.guest?gold:mint);
    }
    if(g.rush){
      slab(11,52,156,24,ink,5);
      type('RUSH  '+(ig.Timer.time-g.startTime).toFixed(2),23,70,14,gold);
    }
    c.globalAlpha=x>210?dim:1;
    if(s.statPoints&&!g.rush&&t!==bonusTrack)type(inputHint('[L] UPGRADE','[Y] UPGRADE','LV  UPGRADE'),620,66,15,gold,'Bits','right');
    Shelf.draw(g);
    if(ig.Timer.time-g.newBook<3.5&&!g.displayLibrary&&s.books.some(b=>!b.read)&&
      !g.actionText&&!g.liftHint&&(!g.splitCard||ig.Timer.time-g.splitCard.at>1.65)){
      const bannerY=p&&(p.pos.y-g.screen.y)*2>329?96:403;
      slab(169,bannerY,302,42,ink);
      type(inputHint('B','LT','PAUSE')+'   /   READ NEW BOOK',320,bannerY+28,22,gold,'Poster','center');
    }
    if(g.player && (Math.abs(g.player.vel.x)>10||ig.input.state('fire')||g.boss))g.introTime=Math.min(g.introTime,.24);
    if((t===tracks[0]||g.liftHint)&&p){
      c.globalAlpha=1;
      let note=g.liftHint;
      if(t===tracks[0]&&!note && !g.actionText && p.pos.y>1470&&p.pos.y<1580 && p.pos.x>750&&p.pos.x<1740){
        const nextZone=tracks.slice(1,4).find(zone=>!s.clears[zone[0]]);
        if(nextZone){
          const name=nextZone[2].split(' ')[0];
          const pad=g.getEntityByName(name[0]+name.slice(1).toLowerCase()+'ZoneTeleporter');
          if(!pad?.active)note=p.pos.x>1280?'←   JUMP PAST PADS TO THE GREEN TERMINAL':'GREEN TERMINAL   →';
          else if(Math.abs(p.pos.x-pad.pos.x-11)<26)note='JUMP ON THE '+name+' PAD';
          else note=p.pos.x>pad.pos.x+11?'←   '+name+' PAD':name+' PAD   →';
        } else if(!s.clears.ShadowArena)note='GO DOWN ONE FLOOR TO BUILD   →';
      }
      if(note){
        const w=Math.min(610,32+note.length*11);
        // During a floor transition the camera can pass over the rider.
        const top=(p.pos.y-g.screen.y)*2;
        const banner=top<137?397:96;
        slab(320-w/2,banner,w,34,ink);
        type(note,320,banner+23,16,gold,'Bits','center',w-20);
      }
    }
    if((g.introTime-=ig.system.tick)>0 && !g.actionText){
      c.globalAlpha=Math.min(1,g.introTime*3);
      slab(12,391,245,63,ink);
      slab(9,391,18,63,t[4]);
      type(t[2],37,424,34,paper,'Poster');
      type(t[3],34,444,13,t[4],'Bits','left',206);
      if(t===tracks[0]){
        slab(321,406,302,48,ink);
        type('TAP FIRE ON BEAT',340,426,14,gold);
        type('4 IN A ROW RESTORES '+(s.beatHeal||5)+' HP',339,444,13,paper);
      }
    }
    c.restore();
    splitCard(g);
  }
  const saveKey=()=>Campaign.slot('gameState.state');
  const sessions=new Map();
  let memory=null, saveError=false, selectOnReturn=false, revision, stale=false,activeKey;
  function selectSlot(){
    if(activeKey===saveKey())return;
    if(activeKey)sessions.set(activeKey,{memory,saveError,revision,stale});
    activeKey=saveKey();
    ({memory=null,saveError=false,revision,stale=false}=sessions.get(activeKey)||{});
  }
  function read(begin=false){
    selectSlot();
    try{
      const raw=localStorage.getItem(saveKey());
      if(begin){
        if(raw!==revision){memory=null;saveError=false}
        revision=raw;stale=false;
      }
      return saveError&&!stale&&raw===revision?memory:JSON.parse(raw);
    }
    catch{return memory}
  }
  function save(s){
    memory=s;
    try{
      // A background tab must never roll back a newer campaign on pagehide.
      if(localStorage.getItem(saveKey())!==revision){stale=saveError=true;return}
      const raw=JSON.stringify(s);
      localStorage.setItem(saveKey(),raw);
      revision=raw;stale=saveError=false;
    }
    catch{saveError=true}
  }
  function restore(g){
    g.school=classroom;classroom=false;
    g.practice=practice?{index:practice,hits:[],touched:[],total:0,ms:[],beat:customBeat,guest:opponent}:null;opponent=null;practice=0;customBeat=null;
    g.rush=queuedRush?.splits;g.duo=queuedRush?.duo;queuedRush=null;
    g.gameState={...g.defaultGameState,clears:{},...(g.rush||g.school||g.practice?{lives:0}:read(true)),key:'state'};
    // Deduplicate earlier saves without losing read status or awarded stats.
    const titles=new Map();
    for(const book of g.gameState.books){
      if(!titles.has(book.name)||book.read)titles.set(book.name,book);
      g.gameState.collectables['book:'+book.name]={type:'book',name:book.name};
    }
    g.gameState.books=[...titles.values()];
    g.store=g.rush||g.school||g.practice?{save(){}}:{save};
    g.done_loading=true;
    ig.input.unbindAll();
    ig.input.bind(ig.KEY.ESC,'back');
    if(g.practice?.beat)ig.input.bind(ig.KEY.E,'sendBeat');
    ig.input.bind(ig.KEY.Z,'jump');
    ig.input.bind(ig.KEY.X,'fire');
  }
  function freeze(g,win=false){
    g.paused=true;g.menuIndex=0;g.win=win;
    g.pausedFrame=document.createElement('canvas');
    g.pausedFrame.width=640;g.pausedFrame.height=480;
    g.pausedFrame.getContext('2d').drawImage(ig.system.canvas,0,0);
    ig.Timer.timeScale=0;ig.music.pause();g.store.save(g.gameState);
  }
  function unfreeze(g){
    g.paused=false;g.pausedFrame=null;g.win=false;ig.Timer.timeScale=1;
    ig.music.play();
  }
  function finishCourse(g){
    if(g.track!==bonusTrack || g.courseComplete)return;
    g.courseComplete=true;
    cleared(g,{});
    const a=g.getEntityByName('afterHours'),r=g.gameState.clears.AfterHours;
    if(a){
      r.records=Math.max(r.records||0,a.records||0);
      r.express=Math.max(r.express||0,a.expressWins||0);
      g.courseStats=(a.records||0)+'/'+a.total+' LP   '+(a.misses||0)+' MISSES   '+(a.expressOpen?(a.expressWins||0)+'/3 EXPRESS':'EXPRESS OPEN');
      g.store.save(g.gameState);
    }
  }
  function cleared(g,boss){
    if(g.practice)return;
    if(boss.isRealBoss===false || g.track===tracks[0] || g.clearAt)return;
    for(const enemy of g.getEntitiesByType(EntityBossenemy))if(enemy.isRealBoss===false)enemy.kill();
    if(g.player)g.player.makeInvincible(2);
    let record=g.gameState.clears,key=g.track[0],seconds=Math.max(.01,ig.Timer.time-g.startTime);
    const old=record[key];
    if(!g.rush&&g.gameState.bookmark?.zone===key)delete g.gameState.bookmark;
    Samples.unlock(g,key,old);
    record[key]={...old,count:(old?.count||0)+1,best:Math.min(seconds,old?.best||Infinity)};
    g.gameState[key.toLowerCase()+'_defeated']=1;
    g.newBest=!old||seconds<old.best;
    if(g.newBest)record[key].splits={...g.splits};
    g.runSeconds=seconds;
    if(g.rush)finishRound(g);else RunGhost.finish(g);
    g.clearAt=ig.Timer.time+(boss.koDuration||.75);
    g.store.save(g.gameState);
    g.powerUp.play();
  }
  const count=s=>tracks.slice(1).filter(t=>s?.clears?.[t[0]]).length;
  function continueInit(g){
    ig.input.unbindAll();
    for(const [key,action] of Object.entries({SPACE:'jump',ENTER:'fire',UP_ARROW:'up',DOWN_ARROW:'down',W:'up',S:'down',ESC:'back'}))ig.input.bind(ig.KEY[key],action);
    g.over=true;g.store={save};g.track=ig.lastStage;g.gameState=ig.finalStats;g.menuIndex=0;
    g.pausedFrame=document.createElement('canvas');
    g.pausedFrame.width=640;g.pausedFrame.height=480;
    g.pausedFrame.getContext('2d').drawImage(ig.system.canvas,0,0);
    ig.music.pause();
  }
  function continueInput(g){
    const d=move();
    if(d){g.menuIndex=(g.menuIndex+3+d)%3;g.selectSFX.play()}
    if(ig.input.pressed('back'))g.menuIndex=2;
    else if(!ig.input.pressed('jump')&&!ig.input.pressed('fire'))return;
    g.selectSFX.play();
    ig.Timer.timeScale=1;
    if(!g.menuIndex){next=choices().indexOf(g.track);ig.system.setGame(MyGame)}
    else{selectOnReturn=g.menuIndex===1;ig.system.setGame(StartScreen)}
  }
  function menuOptions(g){
    if(g.practice?.guest)return g.win?['TRY AGAIN','TITLE SCREEN','STAGE SELECT']:['RESUME','RESTART PRACTICE','TITLE SCREEN'];
    if(g.practice?.beat)return g.win?['TRY AGAIN','NEXT BOSS','BACK TO BEAT']:['RESUME','RESTART PRACTICE','BACK TO BEAT'];
    if(g.practice)return g.win?['TRY AGAIN','STAGE SELECT','PLAY STAGE']:['RESUME','STAGE SELECT','RESTART PRACTICE'];
    if(g.school)return g.win?['STAGE SELECT','REPEAT CLASS','TITLE SCREEN']:['RESUME','SKIP DRILL','TITLE SCREEN'];
    if(g.rush){
      if(g.lost||g.win&&g.round===4)return ['REPLAY RUSH','STAGE SELECT','TITLE SCREEN'];
      return [g.win?'NEXT BOSS':'RESUME','RESTART RUSH','TITLE SCREEN'];
    }
    if(g.win&&g.track===bonusTrack)return ['RIDE AGAIN','STAGE SELECT','TITLE SCREEN'];
    if(g.over)return ['RETRY STAGE','STAGE SELECT','TITLE SCREEN'];
    if(g.win&&count(g.gameState)===4)return [window.Finale?.start?'PLAY HOMECOMING':'PLAY BONUS MIX','STAGE SELECT','TITLE SCREEN'];
    return g.win?['STAGE SELECT','KEEP EXPLORING','TITLE SCREEN']:['RESUME','STAGE SELECT','TITLE SCREEN'];
  }
  function overlayInput(g){
    if(g.clearAt && ig.Timer.time>=g.clearAt && !g.paused){
      g.clearAt=0; freeze(g,true);return true;
    }
    if(g.paused&&g.win&&g.practice?.beat&&(ig.input.pressed('sendBeat')||ig.input.pressed('levelup'))){
      BeatMatch.save(g.practice);return true;
    }
    const back=ig.input.pressed('back'),pause=ig.input.pressed('pause');
    if(!g.practice&&!g.school&&ig.input.pressed('books')&&!g.levelup.displayed&&!g.rush&&!g.win&&!g.clearAt&&g.track!==bonusTrack){
      if(g.displayLibrary){g.displayLibrary=false;ig.Timer.timeScale=1;return true}
      if(g.paused)unfreeze(g);
      g.library.currentBook=g.gameState.books.findIndex(b=>!b.read);
      if(g.library.currentBook<0)g.library.currentBook=g.gameState.books.length;
      g.displayLibrary=true;ig.Timer.timeScale=0;g.selectSFX.play();return true;
    }
    if(g.displayLibrary||g.levelup.displayed){
      if(back||pause){g.displayLibrary=false;g.levelup.displayed=false;ig.Timer.timeScale=1;return true}
      return false;
    }
    if(!g.paused){
      if(!pause&&!back)return false;
      freeze(g);g.selectSFX.play();return true;
    }
    if(back||pause){
      if(g.courseComplete||g.rush&&(g.lost||g.win))return true;
      unfreeze(g);return true;
    }
    if(Samples.allowed(g)&&!(g.win&&g.replay?.guest)){
      const turn=ig.input.pressed('left')?-1:ig.input.pressed('right')?1:0;
      if(turn)Samples.cycle(g,turn);
    }
    let d=move();
    if(d){g.menuIndex=(g.menuIndex+d+3)%3;g.selectSFX.play()}
    if(ig.input.pressed('fire')||ig.input.pressed('jump')){
      const action=menuOptions(g)[g.menuIndex];
      g.selectSFX.play();unfreeze(g);
      if(g.practice&&action==='STAGE SELECT')returnZone=g.practice.index;
      if(action==='TRY AGAIN'||action==='RESTART PRACTICE'||action==='PLAY STAGE'){
        if(action==='PLAY STAGE'){next=g.practice.index;ig.system.setGame(MyGame)}
        else perform(g.practice.index,g.practice.beat,g.practice.guest);
      }
      else if(action==='BACK TO BEAT')Plant.backstage();
      else if(action==='NEXT BOSS'&&g.practice?.beat)perform(g.practice.index%4+1,g.practice.beat);
      else if(action==='REPEAT CLASS'){classroom=true;ig.system.setGame(MyGame)}
      else if(action==='SKIP DRILL')Bell.skip(g);
      else if(action==='RIDE AGAIN'){next=choices().indexOf(bonusTrack);ig.system.setGame(MyGame)}
      else if(action==='NEXT BOSS')launchRush(g.rush,g.duo);
      else if(action==='REPLAY RUSH'||action==='RESTART RUSH')launchRush([],g.duo?newDuo():null);
      else if(action==='PLAY HOMECOMING'){g.store.save(g.gameState);Finale.start()}
      else if(action==='PLAY BONUS MIX'){g.store.save(g.gameState);ig.system.setGame(Credits)}
      else if(action==='STAGE SELECT'||action==='TITLE SCREEN'){
        selectOnReturn=action==='STAGE SELECT';g.store.save(g.gameState);
        ig.system.setGame(StartScreen);
      }
    }
    return true;
  }
  function overlay(g){
    const c=ctx(),s=g.gameState,a=tracks.indexOf(g.track);
    c.save();c.drawImage(g.pausedFrame,0,0);rect(0,0,640,480,'#080614c9');
    slab(70,50,494,377,coral,48);slab(77,45,494,377,ink,48);
    if(g.practice?.guest)type('BEAT MATCH  /  '+g.track[2],135,88,15,gold);
    else if(g.practice)type((g.practice.beat?'YOUR BEAT  /  ':'BOSS PRACTICE  /  ')+g.track[2],135,88,15,gold);
    else if(g.school)type('FIRST BELL   /   PRACTICE',137,88,15,gold);
    else if(!g.rush&&!g.win&&!g.over&&g.track!==bonusTrack)type(inputHint('B','LT','TAP HERE')+'   /   LIBRARY     '+s.books.length+' OF 6',135,88,15,mint,'Bits','left',380);
    else if(g.win&&g.replay?.guest)type('GUEST RACE   /   '+g.track[2],136,88,15,gold);
    else if(Samples.allowed(g))type('SAMPLE   /   ON BEAT OR EVERY 4TH SHOT',136,88,14,gold,'Bits','left',374);
    else type(g.rush?(g.duo?'DUET':'BOSS RUSH')+'   /   '+g.round+' OF 4   /   '+g.track[2]:g.track[2]+'   /   '+count(s)+' OF 4 CLEARED',144,88,15,gold);
    let headline=g.over?'GAME OVER':g.win?(count(s)===4?'ALBUM COMPLETE':'STAGE CLEAR'):'PAUSED';
    if(g.practice&&g.win)headline=g.practice.total===6?(g.practice.touched.some(Boolean)?'SIX ANSWERS':'PERFECT SIX'):'TAKE COMPLETE';
    if(g.win&&g.practice?.guest){
      const lead=BeatMatch.mark(g.practice).score-g.practice.guest.score;
      headline=lead>0?'YOU WIN':lead===0?'TIE GAME':'TRY AGAIN';
    }
    if(g.win&&g.school)headline='CLASS DISMISSED';
    if(g.win&&g.track===bonusTrack)headline='LAST STOP';
    if(g.rush)headline=g.lost?'RUN OVER':g.win?(g.round===4?'RUSH CLEAR':'ROUND CLEAR'):'PAUSED';
    type(headline,135,160,g.school&&g.win?56:79,paper,'Poster','left',381);
    if(g.practice){
      const r=g.practice;
      const gap=r.ms.length?Math.round(r.ms.reduce((a,b)=>a+Math.abs(b),0)/r.ms.length):null;
      const clean=g.win?6-r.touched.filter(Boolean).length:0;
      type(r.total+(r.beat?'/6 BONUS SHOTS   /   ':'/6 ANSWERS   /   ')+(g.win?clean+'/6 BARS UNHIT':'NO DAMAGE'),134,191,15,mint,'Bits','left',365);
      const comparison=r.guest?'YOU '+BeatMatch.mark(r).score+'   /   GUEST '+r.guest.score:'';
      type(r.beat?(g.win?(r.guest?comparison:'DODGE A WHOLE BAR FOR +1'):'HOLD '+inputHint('ENTER','X','FIRE')+' AND DODGE'):g.win?((comparison?comparison+'   /   ':'')+(gap!==null?'AVG ERROR  '+gap+' MS':'NO ANSWERS')):'TAP FIRE ON THE MINT DIAMOND',131,214,14,paper,'Bits','left',363);
    }else if(g.school){
      type(g.bell.passed+' OF 5 DRILLS   /   '+g.bell.streak+' BEST CHAIN',133,191,15,mint);
      type('PRACTICE   /   NO LIVES USED',131,214,14,paper);
    }else if(g.rush){
      const time=g.win||g.lost?g.total:g.rush.reduce((a,b)=>a+b,0)+ig.Timer.time-g.startTime;
      type((g.lost?'CLEARED  '+g.rush.length+' OF 4':time.toFixed(2)+' SEC')+(g.newBest&&g.round===4?'    NEW BEST':rushBest(g.duo)?'    BEST '+rushBest(g.duo).toFixed(2):''),134,191,15,mint);
      type(g.duo?'DJ   '+g.duo.hits+' BEATS   '+g.duo.blocks+' BLOCKS   ×'+g.duo.best:g.rush.length?g.rush.map(t=>t.toFixed(2)).join('  /  '):'ONE LIFE   /   FULL HP EACH ROUND',131,214,14,paper,'Bits','left',355);
    }else{
    const xp=g.xpLevels?.[s.level];
    type(g.over?'LV '+s.level+'    '+s.experience+' XP    '+s.books.length+' BOOKS':g.win?g.runSeconds.toFixed(2)+' SEC   '+(g.newBest?'NEW BEST':'BEST '+s.clears[g.track[0]].best.toFixed(2)):'LV '+s.level+'    '+(xp?s.experience+' / '+xp+' XP':'MAX')+'    '+s.books.length+' BOOKS',134,191,15,mint);
    if(g.win&&g.replay?.guest){
      const delta=g.runSeconds-g.replay.seconds;
      type((Math.abs(delta)<.005?'TIED':delta<0?'AHEAD BY '+(-delta).toFixed(2):'BEHIND BY '+delta.toFixed(2))+'   /   GUEST '+g.replay.seconds.toFixed(2),131,214,14,delta<=0?gold:paper,'Bits','left',355);
    }else if(Samples.allowed(g)){
      const v=Samples.equipped(g);
      slab(112,197,389,28,'#332840');
      type('←  '+(v.key===g.newSample?'NEW ':'')+v.name+'  /  '+v.effect+'  →',307,216,15,v.color,'Bits','center',357);
    }else type(g.courseStats|| (g.over?'UPGRADES KEPT   /   3 EXTRA LIVES':g.win?'BEST STREAK  /  '+g.bestChain+(g.bestChain===1?' BEAT':' BEATS'):'POWER '+s.weaponPower+'   RANGE '+s.weaponRange+'   HP '+Math.max(0,g.player?.health||0)+'/'+s.maxHealth),131,214,14,paper,'Bits','left',365);
    }
    menuOptions(g).forEach((label,i)=>{
      let y=267+i*44,on=i===g.menuIndex;
      if(on)slab(112,y-29,366,37,gold);
      type((on?'>  ':'    ')+label,130,y,30,on?ink:paper,'Poster');
    });
    if(g.practice?.beat&&g.win&&!g.practice.exported&&/^https?:$/.test(location.protocol))type(inputHint('SPACE','A','TAP')+'  SELECT    /    STUDIO  FOR LINK',117,397,14,gold,'Bits','left',378);
    else if(g.practice?.exported)type('OPEN WAV IN STUDIO  /  BEAT MATCH',117,397,14,gold,'Bits','left',363);
    else type((g.rush?g.sessionOnly:saveError)?(stale&&!g.rush?'NEW SAVE IN OTHER TAB  /  RELOAD':'SAVE UNAVAILABLE  /  SESSION ONLY'):inputHint('SPACE  SELECT','A  SELECT','TAP TO SELECT')+(g.over||g.courseComplete||g.rush&&(g.lost||g.win)?'':inputHint('      ESC  RESUME','      B  RESUME','   BACK  RESUME')),117,397,14,saveError?coral:gold);
    if(g.win&&g.practice?.beat){
      const r=g.practice,pts=BeatMatch.mark(r).score;
      slab(94,427,452,44,mint);
      type(pts+'/12   /   '+inputHint('E','Y','TAP')+'   SAVE BEAT MATCH WAV',319,456,17,ink,'Bits','center',418);
    }else if(!g.rush&&!g.school&&g.encoreZone&&Campaign.hasGold(g)){
      slab(103,432,432,32,ink);
      type('GOLD '+Campaign.count(s)+'/4   /   SOUND ROOM  →  MAKE BEATS  →  GOLD',318,454,14,gold,'Bits','center',404);
    }
    c.restore();
  }
  addEventListener('pagehide',()=>{const g=window.ig?.game;if(g?.gameState&&!g.mixtape)g.store.save(g.gameState)});
  addEventListener('blur',()=>{
    const g=window.ig?.game;if(!g?.gameState||g.over)return;
    ig.input.actions={};ig.input.locks={};ig.input.presses={};ig.input.delayedKeyup={};
    if(g.rhyme){RhymeLab.pause(g);return}
    if(g.finale){Finale.pause(g);return}
    if(g.mixtape){Mixtape.pause(g);return}
    if(!g.paused&&!g.displayLibrary&&!g.levelup.displayed&&!g.clearAt)freeze(g);
  });

  // Grids measured from the attacks of the original game mixes. Use the
  // playing media clock, so seeking, looping, muting and pausing stay in phase.
  const grids={homecoming:[100,.02],nightshift:[120,.02],splash:[100,.02],'8bitFly':[100,.02],smokeman:[115,.02],mirrorZone:[98,.02],laserZone:[93,.04],shadowArena:[98,.02]};
  function pulse(g,at){
    const [bpm,offset]=g.practice?.beat?[100,.02]:grids[g.track?.[1]||'splash'];
    const time=at??ig.music.currentTrack?.currentTime??0;
    const beats=(time-offset)*bpm/60;
    const index=Math.round(beats);
    return {bpm,index,delta:(beats-index)*60/bpm,phase:beats-Math.floor(beats),time};
  }
  function beatShot(g,p){
    if(!p.fireBuffer || p.fireBuffer<0 || !ig.music.currentTrack || ig.music.currentTrack.paused)return false;
    const now=ig.music.currentTrack.currentTime;
    const b=pulse(g,now-Soundcheck.shift-Math.max(0,.115-p.fireBuffer));
    if(g.lastBeat===b.index)return false;
    if(Math.abs(b.delta)>.088){g.rhythm=0;return false}
    g.rhythm=g.lastBeat===b.index-1?g.rhythm+1:1;
    g.lastBeat=b.index;g.flashBeat=ig.Timer.time;
    g.bestChain=Math.max(g.bestChain||0,g.rhythm);
    if(g.rhythm%4===0){
      g.healed=Math.min(g.gameState.maxHealth-p.health,g.gameState.beatHeal||5);p.health+=g.healed;
      g.gameItem.play();
    }
    return true;
  }
  function meter(g){
    let c=ctx(),b=pulse(g,(ig.music.currentTrack?.currentTime||0)-Soundcheck.shift),age=ig.Timer.time-g.flashBeat;
    const blink=Math.abs(b.delta)<.088;
    c.save();
    slab(246,10,146,34,ink,8);
    for(let i=0;i<4;i++){
      const hot=((b.index%4)+4)%4===i;
      rect(264+i*29,22,24,9,hot?(blink?paper:gold):'#53334a');
      if(hot&&blink)rect(264+i*29,18,24,3,coral);
    }
    if(!g.practice&&age<.55){
      slab(248,45,141,25,ink,5);
      type(g.rhythm%4===0&&g.healed?'+'+g.healed+' HP':'ON BEAT  x'+g.rhythm,318,63,14,mint,'Bits','center',126);
    }
    c.restore();
  }

  const inputHint=(keys,pad,touch)=>EncoreControls.pad?pad:EncoreControls.touch?touch:keys;
  function panel(x,y,w,h,color){
    rect(x+5,y+5,w,h,'#09071799');
    rect(x,y,w,h,ink);rect(x,y,w,4,color);rect(x,y,4,h,color);
  }
  function terminal(g,e){
    const build=!!e.zone;
    const x=g.player.pos.x-g.screen.x<150?286:18;
    const keys=build?e.zone.requires:e.options;
    const y=75,w=336;
    panel(x,y,w,112+keys.length*38,build?mint:gold);
    type(build?'WORKSHOP':'MEGABASE  /  TERMINAL',x+20,y+27,14,build?mint:gold);
    type(build?e.zone.project.toUpperCase():e.name==='EP1TeleporterControl'?'WARP CONTROL':'ARENA ACCESS',x+18,y+65,38,paper,'Poster','left',300);
    keys.forEach((key,i)=>{
      const selected=!build&&i===e.selectedItem;
      const row=y+93+i*38;
      const target=build?null:g.getEntityByName(e.target[i]);
      const on=build?g.gameState.collectables[key]:target?.active;
      rect(x+16,row-20,w-32,32,selected?gold:'#251d34');
      type(build?key.split(':')[1]:key.replace('Teleporter to ',''),x+25,row+3,20,selected?ink:paper,'Poster','left',198);
      const hint=build?(on?'OWNED':sourceOf(key)):(!target?'N/A':on?'ON':'OFF');
      type(hint,x+w-24,row,13,selected?ink:on?mint:'#ff9479','Bits','right',93);
    });
    let footer=build?(e.readyToBuild?'FIRE  BUILD':'FIND THE MISSING PARTS'):'↑ ↓  CHOOSE    FIRE  TOGGLE';
    if(e.name==='EP1TeleporterControl')footer='↑ ↓  PICK   FIRE  TOGGLE   WALK OUT';
    type(footer,x+20,y+99+keys.length*38,13,paper,'Bits','left',300);
  }
  function sourceOf(key){
    return /Electronic Trigger|Copper Wire/.test(key)?'SMOKE':/Quantum/.test(key)?'LASER':'MIRROR';
  }
  function notification(g){
    if(!g.player||g.inTerminal||!g.actionText)return;
    const c=ctx(),label='↑   '+g.actionText.toUpperCase();
    c.save();c.font='14px Bits';
    const w=Math.min(595,Math.ceil(c.measureText(label).width)+32);
    const x=Math.max(10,Math.min(630-w,(g.actionTextPos.x-g.screen.x)*2-w/2));
    let y=Math.min(430,(Math.min(g.actionTextPos.y,g.player.pos.y)-g.screen.y)*2-46);
    if(y<53)y=2*(g.player.pos.y-g.screen.y)+76;
    slab(x,y,w,29,gold,5);type(label,x+w/2,y+20,14,ink,'Bits','center',w-20);
    if(g.returnProgress>0){
      rect(x,y+30,w,6,ink);
      rect(x,y+30,Math.round(w*g.returnProgress),6,mint);
    }
    c.restore();
  }
  function upgrade(g){
    const s=g.gameState,a=g.levelup;
    const ready=s.statPoints>0;
    rect(0,0,640,480,'#090916b8');panel(87,39,466,402,gold);
    const goal=g.xpLevels[s.level];
    type('LEVEL '+s.level+'    /    '+(ready?s.statPoints+' AVAILABLE':goal?(goal-s.experience)+' XP TO NEXT LEVEL':'MAX LEVEL'),115,76,16,gold);
    type(ready?'LEVEL UP':'LOADOUT',113,132,55,paper,'Poster');
    const stats=[[s.weaponPower,a.attackIncrement],[s.weaponRange,a.rangeIncrement],[s.maxHealth,a.healthIncrement],[s.beatHeal,a.healIncrement]];
    a.selections.forEach((v,i)=>{
      let y=174+49*i,on=i===a.selected;
      rect(114,y-29,412,43,on?gold:'#251d34');
      type(v.toUpperCase(),130,y+2,27,on?ink:paper,'Poster');
      const [value,inc]=stats[i];
      type(value+(ready?'  >  '+(value+inc):''),506,y,17,on?ink:mint,'Bits','right');
    });
    const notes=['MORE DAMAGE PER SHOT','LONGER SHOTS IN EVERY DIRECTION','RAISE MAX HP AND HEAL NOW','HP BACK FOR FOUR SHOTS ON BEAT'];
    type(notes[a.selected],118,372,15,mint,'Bits','left',409);
    const action=inputHint('ENTER','A','TAP');
    type('↑ ↓  CHOOSE    '+action+(ready?'  APPLY':'  CLOSE')+'    '+inputHint('ESC','B','BACK')+'  EXIT',118,410,14,gold,'Bits','left',403);
  }
  function library(g){
    const books=g.gameState.books,selected=g.library.currentBook;
    rect(0,0,640,480,ink);
    g.libraryImage.draw(8,8);g.megaran_idle.draw(51,75);
    panel(256,16,371,448,mint);
    type('THE LIBRARY',278,87,60,paper,'Poster','left',322);
    type(books.length+' COLLECTED   /   '+books.filter(b=>b.read).length+' READ',280,116,15,mint);
    const missing=Shelf.missing(g);
    const wanted=missing[selected-books.length];
    if(wanted){
      panel(16,296,222,162,gold);
      type(wanted.notes[0],32,335,34,paper,'Poster');
      type(wanted.notes[1],32,367,14,mint,'Bits','left',190);
      type(wanted.notes[2],32,389,14,mint,'Bits','left',190);
      type(g.gameState.findBook===wanted.name?'FIRE  /  UNPIN':'FIRE  /  PIN BOOK',32,438,14,gold,'Bits','left',185);
    }else if(books[selected]){
      const b=books[selected];
      const hint=b.bonus==='wall-kick'?['LEAN INTO A WALL.','JUMP IN THE AIR.']:b.bonus==='double-jump'?['JUMP TWICE.','REACH NEW LEDGES.']:['PERMANENT BONUS','IN THE CAMPAIGN.'];
      panel(16,296,222,162,gold);
      type(b.read?'READ':'NEW BOOK',32,335,34,paper,'Poster');
      hint.forEach((s,i)=>type(s,32,367+i*22,14,mint,'Bits','left',190));
      type(b.read?'BONUS ACTIVE':inputHint('FIRE','A','TAP')+'  /  READ',32,438,14,gold);
    }
    missing.forEach((b,j)=>{
      const i=j+books.length,y=146+i*42,on=selected===i;
      rect(275,y-22,330,40,on?gold:'#251d34');
      type(g.gameState.findBook===b.name?'*':'?',301,y+7,25,on?ink:gold,'Poster','center');
      type(b.notes[0]+'   /   '+(g.gameState.findBook===b.name?'PINNED':'FIND BOOK'),325,y+4,14,on?ink:paper,'Bits','left',260);
    });
    books.forEach((b,i)=>{
      let y=146+i*42,on=selected===i;
      rect(275,y-22,330,40,on?gold:'#251d34');g.bookImage.drawTile(142,(y-18)/2,b.image,16);
      type(b.name,325,y-3,20,on?ink:paper,'Poster','left',266);
      let bonus=b.bonus==='double-jump'?'JUMP AGAIN IN AIR':b.bonus==='wall-kick'?'JUMP OFF WALLS':'+'+b.value+' '+b.bonus;
      type(b.read?'READ   /  '+bonus:bonus,325,y+13,12,on?ink:mint,'Bits','left',268);
    });
    const back=selected===books.length+missing.length;
    rect(275,387,330,37,back?gold:'#251d34');
    type('BACK TO GAME',289,415,26,back?ink:paper,'Poster');
    type('↑ ↓  CHOOSE     FIRE  SELECT',276,448,13,paper);
  }

  function creditsInit(g){
    ig.input.unbindAll();
    for(const [key,action] of Object.entries({ESC:'back',SPACE:'roll',ENTER:'roll',RIGHT_ARROW:'advance',LEFT_ARROW:'rewind',UP_ARROW:'rewind',DOWN_ARROW:'advance'}))ig.input.bind(ig.KEY[key],action);
    const groups=[[]];
    for(const line of g.credits){
      if(!line)groups.push([]);
      else groups[groups.length-1].push(line);
    }
    const thanks=groups.pop().slice(1);
    g.pages=[];
    for(let i=0;i<groups.length;i+=2)g.pages.push(groups.slice(i,i+2));
    for(let i=0;i<thanks.length;i+=6)g.pages.push([['Special Thanks',...thanks.slice(i,i+6)]]);
    g.history=g.pages.length;
    g.pages.push([['Assistant Programmer','Troy D Patterson'],['Original Game Engine','Dominic Szablewski','Impact 1.24']]);
    g.pages.push([['Executive Producers','Troy D Patterson'],['Engine Update','ItsGeppy','Troy D Patterson']]);
    g.pages.push([['Encore produced by Fourfold','Jay Margalus','Original Lunar Giant team'],['Made with','OpenAI Codex']]);
    g.bonus=count(read())===4;
    g.creditTime=0;g.rollPaused=false;
    g.pageDuration=90/g.pages.length;
    ig.music.stop();music(g.bonus?'homecoming':'splash');
  }
  function creditsUpdate(g){
    if(ig.input.pressed('back')){
      ig.system.setGame(StartScreen);g.selectSFX.play();return;
    }
    if(ig.input.pressed('roll')){
      g.rollPaused=!g.rollPaused;
      if(g.rollPaused)ig.music.pause();else ig.music.play();
    }
    if(!g.rollPaused)g.creditTime=(g.creditTime+ig.system.tick)%90;
    const dir=ig.input.pressed('advance')?1:ig.input.pressed('rewind')?-1:0;
    if(dir)g.creditTime=((Math.floor(g.creditTime/g.pageDuration)+dir+g.pages.length)%g.pages.length)*g.pageDuration+.01;
  }
  function creditsDraw(g){
    const c=ctx(), index=Math.min(g.pages.length-1,Math.floor(g.creditTime/g.pageDuration));
    const page=g.pages[index],photo=index===0||index===g.pages.length-1;
    const img=g.archive[photo?0:1+((index-1)%(g.archive.length-1))];
    c.save();rect(0,0,640,480,ink);
    for(let i=0;i<48;i++){
      let h=16+Math.round(13*Math.sin(i*.9+g.creditTime*2));
      rect(i*14,407-h,9,h,'#2a1d39');
    }
    const [studio,edition]=[['TROY-REMIX','IMPACT  /  2019'],['MEGA RAN 1.9.1','GODOT EDITION'],['FOURFOLD','ENCORE  /  2026']][index-g.history]||['LUNAR GIANT','CHICAGO  /  2012'];
    type(studio,22,69,66,paper,'Poster','left',375);
    type(edition,614,58,16,gold,'Bits','right',212);
    rect(22,84,596,3,coral);
    c.save();c.translate(174,227);c.rotate(index%2?.038:-.039);
    rect(-146,-106,306,243,coral);rect(-153,-113,306,243,paper);
    c.imageSmoothingEnabled=true;
    c.drawImage(img.data,-145,-105,290,photo?204:216);
    type(photo?'LUNAR GIANT  /  2012':'ORIGINAL GAME  /  2012',-142,125,12,ink);
    c.restore();
    let y=132;
    for(const [role,...names] of page){
      const roles=role.split(' / ');
      for(const r of roles){type(r.toUpperCase(),353,y,14,mint,'Bits','left',265);y+=20}
      y+=12;
      for(const name of names){type(name,353,y,28,paper,'Poster','left',266);y+=33}
      y+=15;
    }
    rect(22,405,596,4,'#4a354a');
    rect(22,405,Math.round(596*g.creditTime/90),4,gold);
    type(g.bonus?'HOMECOMING  /  ENCORE MIX':'CLEAR ALL 4 STAGES TO UNLOCK THE BONUS MIX',22,435,14,gold,'Bits','left',480);
    type((index+1)+' / '+g.pages.length,616,435,14,mint,'Bits','right');
    type('← →  PAGES',22,466,13,paper);
    type(inputHint('SPACE','A','JUMP')+(g.rollPaused?'  PLAY':'  PAUSE'),320,466,13,paper,'Bits','center');
    type(inputHint('ESC  BACK','B  BACK','BACK'),616,466,13,paper,'Bits','right');
    c.restore();
  }

  function challenge(g,id){
    const i=choices().findIndex(t=>t[0]===id);
    if(i<1||!(g instanceof StartScreen))return;
    g.selecting=true;g.choice=i;music(choices()[i][1]);
  }
  return {perform,goldMask:()=>Campaign.mask(read()),challenge,pause:freeze,checkpoint,albumComplete:()=>count(read())===4,finishCourse,failedRush,continueInit,continueInput,creditsInit,creditsUpdate,creditsDraw,notification,upgrade,library,music,unlock,beatShot,pulse,titleInit,titleUpdate,title,start,entered,hud,restore,overlayInput,overlay,cleared};

})();
