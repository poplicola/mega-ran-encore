// Pressing Plant. One two-bar pattern feeds the live desk, the WAV bounce
// and the accompaniment to Rhyme Lab. The 2012 kit adds cuts from the original game.
window.Plant=(()=>{
  'use strict';
  const rate=32000,step=4800,span=step*32,key='megaRan.pattern.v1';
  const ink='#120f22',paper='#fff1da',gold='#ffd153',mint='#59eacc',red='#ff6850';
  const names=['B4','A4','G4','E4','BASS','HAT','RIM','KICK'];
  const hues=['#ff92b2','#f6a1d2','#bc9cff','#89adff',mint,'#ffdd75','#ffa343',red];
  const seed=[[14,22,26],[3,15,19,30],[2,8,18,24,28],[0,6,11,16,23,31],
    [0,3,7,10,16,19,22,25,30],[0,2,4,6,7,10,12,14,16,18,20,22,23,24,26,28,30,31],[4,12,20,27,28],[0,3,6,10,16,19,22,24,26,31]];
  const demo=()=>Array.from({length:256},(_,i)=>+seed[i>>5].includes(i%32)).join('');
  const sin=x=>Math.sin(2*Math.PI*x);
  const pads=['POWER','BOOK','JUMP','MENU','LAND','DOOR','SHOT D','SHOT A'];
  const goldPads=['SMOKE','MIRROR','LASER','SHADOW'];
  const encode=d=>d.grid+(d.gold?'G'+d.mask.toString(16):d.legacy?'X':'');
  let kit,bank,records;
  function cartridge(cuts,levels){
    return cuts.map((code,r)=>{
      const raw=atob(code);
      const v=new Float32Array(raw.length);
      let peak=.01;
      for(let i=0;i<raw.length;i+=2){
        let n=raw.charCodeAt(i)+256*raw.charCodeAt(i+1);
        if(n>32767)n-=65536;
        v[i]=n*Math.min(1,i/67,(raw.length-i)/864);
        peak=Math.max(peak,Math.abs(v[i]));
      }
      const level=levels[r]/peak;
      for(let i=0;i<v.length;i+=2){v[i+1]=level*(v[i]+(v[i+2]||0))/2;v[i]*=level}
      return v;
    });
  }
  function synth(row,note){
    const dur=row<4?.49:row===4?.292:row===5?.068:.21;
    const a=new Float32Array(Math.round(rate*dur));
    const hz=[493.883,440,391.995,329.628,82.407,0,0,0][row];
    let z=517,noise=0,h=0;
    for(let i=0;i<a.length;i++){
      const t=i/rate;
      let v;
      if(row<4){
        const p=hz*t;
        v=.175*(sin(p+.13*Math.exp(-19*t)*sin(p*3))+.27*sin(2.006*p)+.17*sin(3*p)+.12*sin(.998*p))*Math.exp(-7.9*t);
        if(t>.225)v+=.041*sin((t-.225)*hz)*Math.exp(-13*(t-.225));
      }else if(row===4){
        const p=note*t+.07*(1-Math.exp(-255*t));
        v=.31*Math.tanh(1.8*sin(p)+.54*sin(2*p)+.19*sin(3*p))*Math.exp(-4.5*t);
      }else{
        z=z*16807%2147483647;
        const white=z/1073741824-1;
        const hi=white-noise;noise=white;
        h+=.57*(white-h);
        if(row===5)v=.121*hi*Math.exp(-58*t);
        if(row===6)v=(.41*sin(211*t+.17*sin(73*t))+.27*sin(411*t))*Math.exp(-37*t)+.48*h*Math.exp(-21*t)+.145*hi*Math.exp(-54*t);
        if(row===7)v=.77*sin(52*t+1.8*(1-Math.exp(-97*t)))*Math.exp(-15*t)+.29*white*Math.exp(-210*t);
      }
      a[i]=v*Math.min(1,t*(row<5?520:4100),(dur-t)*133);
    }
    return a;
  }
  function render(grid){
    if(!kit)kit=names.map((_,i)=>i===4?[82.407,65.406,73.416,61.735].map(h=>synth(i,h)):synth(i));
    const legacy=grid.endsWith('X');
    if(legacy&&!bank)bank=cartridge(FirstPressCuts,[.36,.34,.28,.28,.23,.13,.32,.11]);
    const mask=grid[256]==='G'?parseInt(grid[257],16):0;
    if(mask&&!records)records=cartridge(GoldCuts,[.42,.37,.33,.38]);
    const out=new Float32Array(span);
    for(let j=0;j<32;j++){
      // Push every other sixteenth slightly behind the grid. The kick
      // attenuates the start of a simultaneous bass note.
      const at=j*step+(j%2?384:0);
      for(let r=0;r<8;r++)if(grid[32*r+j]==='1'){
        const v=r===4?kit[4][j>>3]:kit[r];
        const vol=(r===5&&j%4!==0?.67:1)*(r===4&&grid[224+j]==='1'?.72:1);
        if(mask&(1<<r)){
          const sample=records[r];
          for(let i=0;i<sample.length;i++)out[(i+at)%span]+=sample[i]*vol;
          continue;
        }
        if(legacy){
          const sample=bank[r];
          for(let i=0;i<sample.length;i++)out[(i+at)%span]+=sample[i]*vol;
        }
        const blend=legacy?[.07,.08,.12,.14,.82,.39,.6,.88][r]:1;
        for(let i=0;i<v.length;i++)out[(i+at)%span]+=v[i]*vol*blend;
      }
    }
    for(let i=0;i<span;i++)out[i]=.94*Math.tanh(out[i]*1.29);
    return out;
  }
  function wave(data,loops=1,intro=0){
    const n=data.length*loops+intro;
    const a=new DataView(new ArrayBuffer(44+2*n));
    const u=(i,v)=>a.setUint32(i,v,true),s=(i,v)=>a.setUint16(i,v,true);
    const tag=(i,v)=>{for(const ch of v)a.setUint8(i++,ch.charCodeAt(0))};
    tag(0,'RIFF');u(4,a.byteLength-8);tag(8,'WAVEfmt ');u(16,16);s(20,1);s(22,1);
    u(24,rate);u(28,2*rate);s(32,2);s(34,16);tag(36,'data');u(40,n*2);
    for(let i=intro;i<n;i++)a.setInt16(44+2*i,data[(i-intro)%data.length]*32766,true);
    return new Blob([a.buffer],{type:'audio/wav'});
  }
  function load(gameKit){
    try{const v=localStorage.getItem(Campaign.slot(key));if(/^[01]{256}(?:X|G[1-9a-f])?$/.test(v))return v}catch{}
    return demo()+(gameKit?'X':'');
  }
  const audio=()=>ig.soundManager.audioContext;
  function message(d,msg){d.notice=msg;d.until=ig.Timer.time+1.4}
  function persist(d){
    try{localStorage.setItem(Campaign.slot(key),encode(d));d.saved=true}catch{d.saved=false}
  }
  function stop(d){
    if(d.node){d.node.stop();d.node.disconnect();d.node=null}
  }
  function play(d,keep=false){
    const ac=audio();
    if(!ac){message(d,'PREVIEW UNAVAILABLE');return}
    ac.resume();d.awaitPlay=false;
    const data=render(encode(d));
    if(!d.out){d.out=ac.createGain();d.out.connect(ac.destination)}
    d.out.gain.value=ig.music.volume;
    const buf=ac.createBuffer(1,span,rate);buf.getChannelData(0).set(data);
    const node=ac.createBufferSource();
    node.buffer=buf;node.loop=true;node.connect(d.out);
    stop(d);
    if(!keep)d.start=ac.currentTime;
    node.start(0,(ac.currentTime-d.start)%4.8);d.node=node;
  }
  function open(g,link=false){
    const t=ig.music.currentTrack;
    const pattern=load(link);
    g.desk={grid:pattern.slice(0,256),legacy:pattern.endsWith('X'),mask:g.goldMask,gold:!!g.goldMask&&pattern[256]==='G',r:7,j:0,bar:0,history:[],saved:true,resume:t&&!t.paused};
    ig.music.pause();
    g.desk.starter=g.desk.grid===demo();
    if(link)g.desk.awaitPlay=true;
    else play(g.desk);
  }
  function close(g,back=true){
    const d=g.desk;
    stop(d);d.out?.disconnect();g.desk=null;
    if(back&&d.direct)ig.system.setGame(StartScreen);
    else if(back&&d.resume)ig.music.play();
  }
  function change(d,next,remember=true){
    if(remember){d.history.push(d.grid);if(d.history.length>64)d.history.shift()}
    d.grid=next;persist(d);
    if(d.node)play(d,true);
  }
  // Audition one hit through the same mixer, sample bank and mute control as the loop.
  function listen(d){
    const ac=audio();
    if(!ac)return;
    if(!d.out){d.out=ac.createGain();d.out.connect(ac.destination)}
    d.out.gain.value=ig.music.volume;
    ac.resume();
    const j=d.bar*16+(d.j>=8?8:0);
    const hit='0'.repeat(256).split('');
    hit[d.r*32+j]='1';
    const data=render(hit.join('')+encode(d).slice(256));
    const length=Math.min(rate*.65,span-j*step);
    const buffer=ac.createBuffer(1,length,rate);
    buffer.getChannelData(0).set(data.subarray(j*step,j*step+length));
    const node=ac.createBufferSource();
    node.buffer=buffer;node.connect(d.out);node.onended=()=>node.disconnect();
    node.start();
  }
  const rowName=(d,r)=>d.gold&&(d.mask&(1<<r))?goldPads[r]:d.legacy?pads[r]:names[r];
  function toggle(d){
    const i=d.r*32+d.bar*16+d.j;
    const add=d.grid[i]==='0';
    change(d,d.grid.slice(0,i)+(add?'1':'0')+d.grid.slice(i+1));
    if(add)listen(d);
    d.edited=true;
    message(d,rowName(d,d.r)+(add?' ADDED':' REMOVED')+(d.saved?'   /   SAVED':'   /   SESSION ONLY'));
  }
  // The stage takes a copy of the pattern. Keep edits, undo history, cursor
  // and the preview transport here so returning doesn't depend on storage.
  let parked,returning=false;
  const acts=['SMOKE MAN','MIRROR MAN','LASER MAN','SHADOW FIST'];
  const tints=['#ff8662',mint,'#ff99ba','#c6a4ff'];
  function battle(g){
    const d=g.desk;
    if(Campaign.classic){message(d,'ENCORE ONLY');return}
    if(!d.grid.includes('1')){message(d,'ADD A NOTE');return}
    d.battle=true;d.act=d.act||0;
  }
  function launch(g){
    const d=g.desk;
    if(!d?.battle)return;
    d.battle=false;
    const beat=encode(d);
    parked={...d,out:null,node:null,playing:!!d.node,dir:0,notice:null,until:0};
    close(g,false);Encore.perform(d.act+1,beat);
  }
  function backstage(){returning=true;ig.system.setGame(ListeningRoom)}
  function resume(g){
    if(!returning||!parked)return;
    returning=false;ig.music.pause();g.desk=parked;parked=null;
    if(g.desk.playing)play(g.desk);
  }
  function monitor(grid){
    const c=ig.system.context;
    const n=Math.floor(Math.max(0,ig.music.currentTrack.currentTime-.02)/.15)%32;
    c.save();c.fillStyle=ink;c.fillRect(218,9,204,39);
    for(let j=0;j<32;j++){
      const x=224+j*6;
      if(j===n){c.fillStyle=gold;c.fillRect(x-1,11,6,35)}
      for(let i=0;i<8;i++)if(grid[i*32+j]==='1'){
        c.fillStyle=j===n?ink:hues[i];c.fillRect(x,13+i*4,4,3);
      }
    }
    c.restore();
  }
  function action(g,a){
    const d=g.desk;
    if(!d)return;
    if(a==='battle'){battle(g);return}
    if(a==='back'){close(g);return}
    if(a==='toggle'){if(d.node)stop(d);else play(d);return}
    if(a==='flip'){toggle(d);return}
    if(a==='kit'){
      const toGold=d.legacy&&!!d.mask;
      d.legacy=!d.legacy&&!d.gold;d.gold=toGold;
      persist(d);if(d.node)play(d,true);
      message(d,d.gold?'GOLD RECORDS':d.legacy?'2012 GAME SOUNDS':'SYNTH KIT');return;
    }
    if(a==='bar'){d.bar=1-d.bar;message(d,'EDITING BAR '+'AB'[d.bar]);return}
    if(a==='undo'){
      if(d.history.length){change(d,d.history.pop(),false);message(d,'UNDONE')}
      else message(d,'NO EDITS');
      return;
    }
    if(a==='clear'){
      const rows=d.grid.match(/.{32}/g),empty='0'.repeat(16);
      const next=rows.map(row=>d.bar?row.slice(0,16)+empty:empty+row.slice(16)).join('');
      if(next!==d.grid){change(d,next);message(d,'BAR '+'AB'[d.bar]+' CLEARED   /   UNDO TO RESTORE')}
      return;
    }
    if(a==='demo'){if(d.grid===demo()){message(d,'DEMO ALREADY LOADED');return}change(d,demo());message(d,'DEMO LOADED   /   UNDO TO RESTORE');return}
    if(a==='export'){
      if(!d.grid.includes('1')){message(d,'ADD A NOTE FIRST');return}
      const link=document.createElement('a');
      link.href=URL.createObjectURL(wave(render(encode(d))));
      link.download='First Press - '+(d.gold?'Gold':d.legacy?'2012':'Synth')+' - 100 BPM.wav';link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),15000);
      message(d,'WAV   /   2 BARS');
    }
    if(a==='rap'){
      const data=encode(d);
      persist(d);close(g,false);RhymeLab.start(data);
    }
  }
  // Keep exactly one custom music element. Studio gain, pause, retry and
  // mute use the same path as the original songs.
  let track,url,pattern;
  function accompany(grid){
    const m=ig.music;
    if(!track){track=new Audio();m.tracks.push(track);m.namedTracks.firstPress=track}
    if(grid!==pattern){
      if(url)URL.revokeObjectURL(url);
      pattern=grid;url=URL.createObjectURL(wave(render(grid),10,640));
      track.src=url;
    }
    track.volume=m.volume;track.currentTime=0;m.play('firstPress');
  }
  function update(g){
    const d=g.desk;
    if(d.out)d.out.gain.value=ig.music.volume;
    if(d.battle){
      const hit=a=>ig.input.pressed(a);
      if(hit('back')||hit('battle'))d.battle=false;
      else if(hit('toggle')||hit('flip'))launch(g);
      else if(hit('up')||hit('left'))d.act=(d.act+3)%4;
      else if(hit('down')||hit('right'))d.act=(d.act+1)%4;
      return;
    }
    for(const a of ['battle','back','toggle','flip','kit','bar','undo','clear','export','rap','demo'])if(ig.input.pressed(a)){action(g,a);return}
    const axis=a=>+!!ig.input.state(a);
    const x=axis('right')-axis('left'),y=axis('down')-axis('up');
    if(x||y){
      const id=x+3*y;
      if(d.dir!==id||ig.Timer.time>d.repeat){
        d.repeat=ig.Timer.time+(d.dir===id?.105:.31);d.dir=id;
        d.j=(d.j+x+16)%16;d.r=(d.r+y+8)%8;
      }
    }else d.dir=0;
  }
  const actions=['toggle','bar','undo','clear','export','rap'];
  function tap(g,x,y){
    if(g.desk.battle){
      if(y>=165&&y<365&&x>108&&x<532)return ()=>{g.desk.act=Math.floor((y-165)/50);launch(g)};
      return ()=>{g.desk.battle=false};
    }
    if(y>441&&x<290&&!Campaign.classic)return ()=>action(g,'battle');
    if(y<47&&x>=383&&x<528)return ()=>action(g,'kit');
    if(y<47&&x>=529)return ()=>action(g,'back');
    if(y>=442&&x>=288&&x<508)return ()=>{
      const d=g.desk,bar=+(x>=400);
      if(bar!==d.bar)action(g,'bar');
    };
    if(y>=99&&y<387&&x<72)return ()=>{
      const d=g.desk;
      d.r=Math.floor((y-99)/36);listen(d);message(d,rowName(d,d.r)+'   /   TAP A SQUARE TO ADD');
    };
    if(y>=99&&y<387&&x>=72&&x<616)return ()=>{
      g.desk.j=Math.floor((x-72)/34);g.desk.r=Math.floor((y-99)/36);toggle(g.desk);
    };
    if(y>=393&&y<=440&&x>=17&&x<623)return ()=>action(g,actions[Math.floor((x-17)/101)]);
    if(y>440&&x>=523)return ()=>action(g,'demo');
  }
  function draw(g){
    const d=g.desk,c=ig.system.context;
    const tick=d.node?Math.floor((audio().currentTime-d.start)/.15)%32:-1;
    const rect=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    function text(s,x,y,size,col,align='left',font='Bits',width=620){
      c.fillStyle=col;c.font=size+'px '+font;c.textAlign=align;c.textBaseline='alphabetic';c.fillText(s,x,y,width);
    }
    const pad=EncoreControls.pad,touch=EncoreControls.touch;
    c.save();rect(0,0,640,480,ink);
    const key=(k,p)=>touch?'':(pad?p:k)+' ';
    const current=d.gold?'GOLD':d.legacy?'2012 KIT':'SYNTH';
    const next=d.legacy&&d.mask?'GOLD':d.legacy||d.gold?'SYNTH':'GAME SOUNDS';
    text('FIRST PRESS',17,37,39,paper,'left','Poster',153);
    text(current+'  /  100 BPM',184,31,14,mint,'left','Bits',192);
    rect(386,6,139,36,gold);
    text(key('K','VIEW')+next,455,30,14,ink,'center','Bits',129);
    text(key('ESC','B')+(d.direct?'TITLE':'BACK'),622,30,14,paper,'right','Bits',91);
    const how=touch?'TAP A SQUARE':pad?'D-PAD TO MOVE   /   X':'CLICK OR USE ARROWS + ENTER';
    const learn=d.starter&&!d.edited&&!d.bar&&!d.gold&&!d.awaitPlay;
    const target=d.legacy?2:7;
    const sound=rowName(d,target);
    const column=d.legacy?4:8;
    const hint=!d.saved?'SESSION ONLY   /   DOWNLOAD A WAV TO KEEP IT':
      ig.music.volume===0?'MUSIC OFF   /   CHECK MUTE AND STUDIO VOLUME':
      ig.Timer.time<d.until?d.notice:
      d.awaitPlay?(touch?'TAP PLAY':pad?'PRESS A':'PRESS SPACE OR CLICK PLAY')+' TO HEAR THE LOOP':
      !d.grid.includes('1')?'START WITH '+rowName(d,7)+' ON BEATS 1 AND 3':
      learn?(touch?'TAP':pad?'MOVE TO':'CLICK')+' THE OUTLINED '+sound+' UNDER '+(column/4+1)+(pad?' AND PRESS X':' TO ADD A HIT'):
      d.node&&Math.floor(tick/16)!==d.bar?'HEARING '+'AB'[1-d.bar]+'   /   CHOOSE EDIT '+'AB'[1-d.bar]+' TO CHANGE IT':
      !d.edited?how+' TO ADD OR REMOVE A HIT':
      d.history.length===1&&!d.legacy&&!d.gold&&d.node?(touch?'TAP GAME SOUNDS':pad?'PRESS VIEW':'PRESS K OR CLICK GAME SOUNDS')+' FOR THE 2012 KIT':
      'EDITING '+'AB'[d.bar]+'   /   '+(!d.node?'PRESS PLAY TO HEAR BOTH BARS':tick<16?'PLAYING A':'PLAYING B')+'   /   AUTO-SAVED';
    text(hint,18,62,14,gold,'left','Bits',601);
    for(let j=0;j<16;j++){
      const x=72+j*34,on=j===tick-d.bar*16;
      rect(x,73,31,21,on?gold:j%4===0?'#55425d':'#281d38');
      if(j%4===0)text(''+(1+Math.floor(j/4)),x+16,89,14,on?ink:paper,'center');
      else rect(x+14,83,4,3,on?ink:'#76597a');
    }
    text('BAR '+'AB'[d.bar],38,89,14,gold,'center','Bits',57);
    for(let r=0;r<8;r++){
      const y=99+r*36;
      const sample=d.gold&&(d.mask&(1<<r));
      if(r===d.r)rect(4,y,63,32,'#342845');
      text(rowName(d,r),63,y+22,14,sample?gold:hues[r],'right','Bits',51);
      for(let j=0;j<16;j++){
        const x=72+j*34,on=d.grid[r*32+d.bar*16+j]==='1',now=j===tick-d.bar*16;
        const focus=d.j===j&&d.r===r;
        rect(x,y,31,32,on?hues[r]:now?'#58476c':j%4===0?'#3b2d4c':'#271e39');
        if(on){
          rect(x+2,y+2,27,3,'#ffffff66');rect(x,y+27,31,5,'#120d2744');
          if(now)rect(x+9,y+10,13,10,paper);
        }
        if(learn&&r===target&&j===column&&!focus){
          c.strokeStyle=gold;c.lineWidth=2;c.setLineDash([4,3]);c.strokeRect(x+1,y+1,29,30);c.setLineDash([]);
        }
        if(focus){
          c.lineWidth=2;c.strokeStyle=ink;c.strokeRect(x+2,y+2,27,28);
          c.strokeStyle=paper;c.strokeRect(x,y,31,32);
        }
      }
    }
    const labels=[d.node?'STOP':'PLAY',d.bar?'EDIT A':'EDIT B','UNDO','CLEAR '+'AB'[d.bar],'SAVE WAV','RHYME'];
    const hints=pad?['A','RB','Y','LT','R3','START']:['SPACE','C','U','DEL','E','R'];
    for(let i=0;i<labels.length;i++){
      const x=17+101*i,hi=i===0||i===1&&Math.floor(tick/16)===1-d.bar;
      rect(x,393,96,45,i===0?gold:hi?mint:'#392949');
      text(labels[i],x+48,touch?425:417,23,hi?ink:paper,'center','Poster',86,'Poster');
      if(!touch)text(hints[i],x+48,433,11,hi?ink:mint,'center');
    }
    if(!Campaign.classic){
      rect(17,444,265,30,mint);
      text((touch?'':pad?'LB   ':'F   ')+'FIGHT TO YOUR BEAT',149,465,15,ink,'center','Bits',248);

    }else text('TWO BARS   /   A THEN B',20,466,14,paper,'left','Bits',255);
    for(let bar=0;bar<2;bar++){
      const x=290+bar*111,active=d.bar===bar;
      rect(x,444,107,30,active?'#49375b':'#261e36');
      text('AB'[bar],x+6,465,15,active?gold:paper);
      for(let j=0;j<16;j++){
        const now=tick===bar*16+j;
        rect(x+22+j*5,now?449:455,4,now?20:9,now?gold:tick>=bar*16+j?mint:'#756487');
      }
    }
    text(touch?'DEMO':pad?'L3 DEMO':'H   DEMO',615,466,14,gold,'right','Bits',91);
    if(d.battle){
      rect(0,0,640,480,'#09071ace');rect(99,45,444,412,mint);rect(95,40,444,412,ink);
      text('FIGHT TO YOUR BEAT',320,99,48,paper,'center','Poster',392);
      text('HOLD '+(touch?'FIRE':pad?'X':'ENTER')+' TO SHOOT WHILE YOU DODGE',320,125,14,mint,'center','Bits',402);
      text('BEAT 4   /   BONUS SHOT AIMS FOR YOU',320,150,13,paper,'center','Bits',399);
      for(let k=0;k<4;k++){
        const y=165+k*50,active=k===d.act;
        rect(115,y,405,45,active?tints[k]:'#302741');
        text('0'+(k+1),137,y+29,16,active?ink:tints[k]);
        text(acts[k],178,y+34,33,active?ink:paper,'left','Poster');
        if(active)text('▶',486,y+31,19,ink,'center');
      }
      for(let i=0;i<2;i++){
        const parts=Cadence.arrangement(d.grid,i).map(j=>rowName(d,7-j));
        text('AB'[i]+'  '+parts.join(' → '),208+220*i,391,13,mint,'center','Bits',195);
      }
      text(touch?'TAP A BOSS TO PLAY':pad?'A  PLAY       B  BACK':'ENTER  PLAY       ESC  BACK',320,428,15,gold,'center');
    }
    c.restore();
  }
  return {action,bounce:grid=>wave(render(grid)),open,draw,update,tap,accompany,resume,backstage,monitor};
})();
