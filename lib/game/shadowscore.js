// Shadow Fist's counterline. DN3's original recording supplies the kit
// and bass. Its first kick is 28 ms in, with the backbeat a little late.
window.ShadowScore=(()=>{
  'use strict';
  const beat=60/98, sixteenth=beat/4, zero=.028;
  const events=[];
  const pitch={C:60,c:61,D:62,d:63,E:64,F:65,f:66,G:67,g:68,A:69,a:70,B:71};
  const midi=n=>pitch[n[0]]+(Number(n[1])-4)*12;
  // Lower-case notes are sharps. Positions and durations are sixteenths.
  function place(bar,t,n,l,amp,part,pan){
    const at=zero+(bar*16+t)*sixteenth+(t%2?.012:0);
    events.push({at,n:midi(n),span:l*sixteenth,amp,part,pan});
  }
  function melody(bar,line,level){
    for(const [i,word] of line.split(' ').entries()){
      const [t,n,l,w]=word.split('/');
      place(bar,+t,n,+l,level*(+w||(+l>=2.5?1.09:+l<1.5?.81:.94)),'lead',i%2?.09:-.07);
      // A light dotted-eighth pickup on the other side of the kit.
      if(+l>=1.5)place(bar,+t+3,n,1.6,level*.235,'keys',i%2?-.59:.59);
    }
  }
  function chord(bar,t,voicing,span,level){
    for(const [i,n] of voicing.split(' ').entries()){
      place(bar,t+i*.038,n,span,level*(i===0?.92:1),'keys',[-.43,.33,-.17,.46][i]);
    }
  }

  // The opening already has a lead. Answer it in the gaps, then take
  // the upper register when that lead drops out at the fifth bar.
  function intro(b){
    chord(b,2,'G3 B3 E4',4,.041); chord(b,11,'B3 D4 G4',2.5,.035);
    chord(b+1,2,'A3 D4 f4',4,.044); chord(b+1,11,'A3 D4 E4',2.5,.035);
    chord(b+2,2,'B3 E4 G4',5,.041);chord(b+2,10,'A3 c4 E4',3,.036);
    chord(b+3,1,'A3 c4 f4',4,.041);
    melody(b+3,'9/f4/1.5 11/A4/1 12/B4/1.6 15/D5/1',.087);
  }
  function opening(b){
    intro(b);
    melody(b+4,'0/E5/3.2 3/B4/1 5/G4/1.35 7/A4/1 8/B4/3.6 13/D5/1 14/E5/1.5',.119);
    melody(b+5,'1/G5/2.5 4/f5/1.4 6/E5/1.3 8/B4/2.8 12/A4/1 14/B4/1.8',.112);
    melody(b+6,'0/D5/3.3 3/B4/1.25 6/A4/1.45 7/B4/1 8/D5/3 12/E5/1.5 14/B4/1.4',.111);
    melody(b+7,'1/G4/2.5 5/A4/1 6/B4/1 8/A4/4.2 14/B4/1 15/D5/1',.106);
    melody(b+8,'0/E5/3 3/B4/1.1 5/G4/1.2 7/A4/1 8/B4/2.75 11/E5/1 13/f5/1.8',.118);
    melody(b+9,'0/G5/3.2 4/B5/1.6 7/A5/2.6 10/G5/1 11/f5/1 12/E5/3.1',.102);
    melody(b+10,'2/D5/2.2 5/B4/1.5 7/G4/1 8/A4/2.2 11/B4/1.5 14/D5/1',.112);
    melody(b+11,'0/E5/2.8 3/D5/2 6/B4/1.2 8/A4/2.9 12/G4/1 14/B4/1.7',.109);
    for(const j of [b+4,b+8]){
      chord(j,0,'G3 B3 D4',5,.052);chord(j,7,'B3 D4 f4',3,.045);
      chord(j+1,2,'G3 B3 E4',3.1,.051);chord(j+1,10,'A3 D4 E4',4,.047);
      chord(j+2,0,'B3 D4 G4',5.1,.05);chord(j+2,7,'A3 B3 D4',3,.041);
      chord(j+3,2,'G3 B3 D4',2.8,.049);chord(j+3,10,'A3 D4 f4',3,.039);
    }
    // The bridge brings the record's own high line back. Drop below
    // it for four bars, then turn the pickup around into the reprise.
    for(const j of [b+12,b+16]){
      chord(j,0,'G3 B3 E4',5,.055);chord(j,10,'G3 D4 E4',2.8,.041);
      chord(j+1,2,'B3 E4 G4',3,.051);chord(j+1,9,'B3 D4 f4',4,.048);
      chord(j+2,0,'A3 c4 E4',5.5,.054);chord(j+2,7,'A3 c4 E4',3,.042);
      chord(j+3,0,'G3 B3 E4',5,.049);chord(j+3,8,'f3 B3 D4',2.5,.048);
      chord(j+3,12,'A3 D4 f4',2.6,.05);
    }
    melody(b+12,'0/E4/2.8 3/G4/1.1 6/B4/1.3 8/D5/2.75 12/B4/2.1',.091);
    melody(b+13,'1/G4/1.5 4/E4/2.8 7/G4/1.15 9/A4/1.3 11/B4/1.5 14/D5/1.4',.094);
    melody(b+14,'0/E5/2.7 3/c5/1.5 6/A4/1.3 8/E4/2.5 11/f4/1.2 13/A4/1.8',.101);
    melody(b+15,'0/G4/2.7 3/B4/1.5 6/D5/1.65 8/B4/2.5 12/A4/1.3 14/D5/1.7',.104);
    melody(b+16,'0/E5/3 3/B4/1.2 5/G4/1 8/E4/2.7 11/G4/1.4 13/B4/1.5',.094);
    melody(b+17,'1/D5/2 4/E5/3 8/D5/2 11/B4/1.4 14/A4/1',.09);
    melody(b+18,'0/f4/3 4/A4/1.5 6/c5/1 8/E5/3 12/c5/1.2 14/A4/1.35',.094);
    melody(b+19,'0/G4/3.4 4/E4/1.4 7/f4/1 8/B4/2.8 12/A4/2',.086);
  }
  opening(0);opening(20);intro(40);
  // Double the hook an octave below the reed. Leave its breath audible
  // before the shorter, slightly flat pulse voice enters.
  for(const e of events.filter(e=>e.part==='lead')){
    events.push({...e,part:'pulse',at:e.at+.009,n:e.n-12,amp:e.amp*.60,
      span:e.span*.88,pan:-e.pan*3});
  }

  // Interlock with the bass line, leaving holes at the kick and snare.
  // The two-note pickup doubles in speed on every fourth bar.
  const runs=[
    'E4 G4 B4 D5 E5','D4 f4 A4 B4 D5','c4 E4 G4 B4 E5','f4 A4 c5 E5 f5',
    'E4 G4 B4 D5 E5','E4 G4 B4 E5 G5','G4 B4 D5 E5 G5','D4 G4 A4 B4 D5',
    'E4 G4 B4 D5 E5','E4 G4 B4 E5 G5','G4 B4 D5 E5 G5','D4 G4 A4 B4 D5',
    'C4 E4 G4 B4 D5','E4 G4 B4 D5 E5','f4 A4 c5 E5 f5','E4 G4 B4 D5 f5',
    'C4 E4 G4 B4 D5','E4 G4 B4 D5 E5','f4 A4 c5 E5 f5','E4 G4 B4 D5 f5'
  ].map(v=>v.split(' '));
  // Muted fifths outline the bass without doubling the sub. The short
  // strokes are mostly off the floor kick, opening up every fourth bar.
  const roots='E3 D3 c3 f3 E3 E3 G3 G3 E3 E3 G3 G3 C3 C3 f3 C3 C3 C3 f3 C3'.split(' ');
  for(let b=0;b<44;b++){
    const notes=runs[b%20],turn=b%4===3;
    const strikes=turn?[0,3,4,6,8,10,12]:b%2?[0,2,3,6,7,8,11,14]:[0,1,3,6,8,9,11,13,14];
    for(const slot of strikes){
      const root=b%20>=12&&turn&&slot>=8?(slot>=12?'D3':'B2'):roots[b%20];
      const strong=slot%4===0;
      place(b,slot,root,strong?1.61:.74,strong?.136:.113,'strings',slot%2?.21:-.22);
    }
    const pattern=b%2?' 321 21  034 2  ':' 012 21  123 2  ';
    for(let i=0;i<16;i++){
      if(pattern[i]!==' '){
        const n=notes[+pattern[i]],accent=i%4===2;
        place(b,i,n,accent?.85:.66,accent?.097:.078,'arp',i%2?.46:-.49);
      }
      // Closed sixteenths fill in under the open offbeat in phase two.
      if(i%4===2)place(b,i,'E5',i===6||i===14?.98:.55,.108,'hat',.31);
      else if(i%2)place(b,i,'E5',.3,i%4===3?.072:.051,'tick',-.35);
    }
    const pickup=turn?[1,2,3,4]:[0,2];
    pickup.forEach((p,i)=>place(b,14+i*2/pickup.length,notes[p],
      .50,.097,'fill',i%2?-.38:.38));
  }
  events.sort((a,b)=>a.at-b.at);

  // A reed-like lead and electric piano, struck a little harder on long
  // notes. Tails and pitch motion stay inside their individual envelopes.
  const rate=24000, tau=Math.PI*2;
  function synth({n,part,span}){
    const lead=part==='lead',release=lead?.126:part==='keys'?.26:part==='pulse'?.075:.043;
    let seed=813512,previous=0;
    const data=new Float32Array(Math.ceil((span+release)*rate));
    const hz=440*2**((n-69)/12);
    for(let i=0;i<data.length;i++){
      const t=i/rate,tail=Math.min(1,(span+release-t)/release);
      const attack=Math.min(1,t/(lead?.012:.004));
      const a=tau*hz*t;
      if(lead){
        const fall=Math.exp(-31*t),air=Math.exp(-9*t);
        const depth=span>.32?.00138:.00029;
        const phase=a-tau*hz*depth*(1-fall)+.13*Math.sin(32*t)*Math.min(1,t*5);
        const reed=Math.sin(phase+.27*air*Math.sin(2*phase))
          +.39*Math.sin(phase*2)+.31*Math.sin(phase*3)+.174*Math.sin(phase*4)
          +.12*Math.sin(phase*5)+.073*Math.sin(phase*6)+.056*Math.sin(phase*7);
        const body=.45*Math.sin(phase*.499)+.30*Math.sin(phase*1.0043)
          +.14*Math.sin(phase*2.011);
        const edge=air*(.23*Math.sin(phase*3.5)+.11*Math.sin(phase*5.002));
        data[i]=1.65*attack*tail*tail*(.72+.27*air)*(reed+body+edge);
      }else if(part==='pulse'){
        const edge=Math.exp(-12*t),p=a*.995;
        const pulse=Math.sin(p)+.66*Math.sin(2*p)+.26*Math.sin(3*p)
          -.29*Math.sin(5*p)-.21*Math.sin(6*p)-.12*Math.sin(7*p);
        data[i]=attack*tail*tail*(.78+edge*.45)*(pulse+.46*Math.sin(a*2.01)
          +.19*Math.sin(a*4.02)+edge*.28*Math.sin(a*8.04));
      }else if(part==='strings'){
        const edge=Math.exp(-23*t);
        const p=a+.26*(1-edge),q=a*1.503;
        const wire=Math.sin(p)+.61*Math.sin(q)+.68*Math.sin(p*2.012)
          +.31*Math.sin(q*2)+.25*Math.sin(p*4.01)+.15*Math.sin(q*3.02);
        const pick=edge*(.51*Math.sin(a*7.2)+.36*Math.sin(a*13));
        data[i]=1.26*attack*tail*tail*Math.exp(-4*t)*Math.tanh(1.27*wire+pick);
      }else if(part==='arp'||part==='fill'){
        const tone=Math.sin(a+.62*Math.exp(-30*t)*Math.sin(2*a))
          +.51*Math.sin(2.006*a)+.26*Math.sin(3*a)+.17*Math.sin(5.01*a);
        data[i]=1.68*attack*tail*Math.exp(-12*t)*tone;
      }else if(part==='hat'||part==='tick'){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const noise=seed/2147483648-1;
        const metal=Math.sin(a*7.27+Math.sin(a*3.99)*4)+Math.sin(a*9.19+Math.sin(a*2.73)*3);
        data[i]=attack*tail*Math.exp(-3*t/span)*(.84*(noise-previous)+.25*metal);
        previous=noise;
      }else{
        const bell=1.16*Math.exp(-14*t);
        const wave=Math.sin(a+bell*Math.sin(3*a))+.33*Math.sin(2.005*a)
          +.16*Math.sin(3.01*a)+.25*Math.sin(a*.995)+.08*Math.sin(a*4.01);
        data[i]=1.48*attack*tail*tail*Math.exp(-1.87*t)*wave;
      }
    }
    return data;
  }
  function solo(g){
    return g?.track?.[0]==='ShadowArena'&&!g.originalArt&&!g.rush&&!g.duo;
  }
  function active(g){
    return solo(g)&&g.boss?.name==='shadowfistboss'&&
      !g.boss._killed&&!g.clearAt&&!g.over&&!g.win&&
      !g.displayLibrary&&!g.levelup?.displayed;
  }

  // Pull the synths back briefly when the player cracks the armor.
  let lead;
  function contact(heavy){
    if(!lead)return;
    const now=lead.context.currentTime,gain=lead.gain;
    const dip=heavy ? .40 : .67;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(gain.value,now);
    gain.linearRampToValueAtTime(dip,now+.004);
    gain.setValueAtTime(dip,now+(heavy ? .055 : .028));
    gain.linearRampToValueAtTime(1,now+(heavy ? .16 : .095));
  }
  function attach(song){
    const manager=ig.soundManager,ctx=manager.audioContext;
    if(!ctx)return;
    // A music channel in the same output graph as all the other sounds.
    // It follows the streaming song's volume, independent of the FX slider.
    const bus=manager.clips['shadowArena.score']=new ig.Sound.WebAudioSource();
    bus.music=true;bus.volume=0;
    lead=ctx.createGain();lead.connect(bus.gain);
    const cache=new Map();
    let frame=0,cursor=-1,offset=0,lastTime=0,trim=null;
    // A short dip around the backbeat gives the armor cues some room.
    // Keep a separate master level so a user volume change always wins.
    function backbeat(time){
      const pos=(time-zero)/beat,x=(pos%2-1)*beat;
      const depth=Math.floor(pos/4)%20<4?0:Math.max(0,Math.min(1,(x+.066)/.06,(.22-x)/.137));
      trim=ig.music.volume*(.81-.38*depth*depth*(3-2*depth));
      if(Math.abs(song.volume-trim)>.0001)song.volume=trim;
    }
    function play(note,at){
      const b=ig.game.boss,life=Math.max(0,b.health/b.maxHealth);
      const drive=Math.min(1,1.30*(1-life));
      const rush=Math.max(0,Math.min(1,(.59-life)*4));
      const weight={pulse:.72+.38*drive,arp:.30+.70*drive,hat:.70+.55*drive,
        tick:rush*1.29,fill:.20+.80*rush,strings:.34+.66*drive,lead:.88,keys:.84}[note.part];
      if(!weight)return;
      const key=note.part+note.n+'/'+note.span;
      if(!cache.has(key)){
        const samples=synth(note),buffer=ctx.createBuffer(1,samples.length,rate);
        buffer.getChannelData(0).set(samples);
        cache.set(key,buffer);
      }
      const source=ctx.createBufferSource(),amp=ctx.createGain();
      source.buffer=cache.get(key);
      amp.gain.value=note.amp*weight;
      source.connect(amp);
      let out=amp;
      if(ctx.createStereoPanner){
        out=ctx.createStereoPanner();
        out.pan.value=note.pan;
        amp.connect(out);
      }
      out.connect(note.part==='keys' ? bus.gain : lead);
      bus.sources.push(source);
      source.onended=()=>{
        bus.sources.erase(source);source.disconnect();amp.disconnect();
        if(out!==amp)out.disconnect();
      };
      source.start(at);
    }
    function silence(finish=false){
      if(cursor!==-1){
        cursor=-1;
        bus.volume=0;
        bus.pause();
      }
      if(finish){
        trim=ig.music.volume*.39;
        if(song.volume!==trim)song.volume=trim;
      }else if(trim!==null){
        if(Math.abs(song.volume-trim)<.0002)song.volume=ig.music.volume;
        trim=null;
      }
    }
    function stop(){
      if(frame)cancelAnimationFrame(frame);
      frame=0;
      silence();
    }
    function frameStep(){
      frame=0;
      if(song.paused||song.ended||song!==ig.music.currentTrack){silence();return}
      frame=requestAnimationFrame(frameStep);
      const g=ig.game;
      if(!g||g.paused||Studio.open||song.muted||!ig.music.volume||!song.volume||
        ctx.state!=='running'||song.seeking||song.readyState<2){
        silence();return;
      }
      if(!active(g)){
        silence(g.clearAt&&solo(g));
        return;
      }
      const time=song.currentTime,now=ctx.currentTime;
      // Follow media time after a seek, loop, pause or decoding stall.
      // Never seek, restart or change the rate of the underlying song.
      if(cursor!==-1&&(time<lastTime-.04||Math.abs(time+offset-now)>.09))silence();
      if(cursor===-1){
        cursor=0;
        while(cursor<events.length&&events[cursor].at<time-.014)cursor++;
      }
      lastTime=time;
      offset=now-time;
      backbeat(time);
      bus.volume=ig.music.volume;
      // The audio thread gets exact start times ahead of the next paint.
      while(cursor<events.length&&events[cursor].at<time+.115){
        const event=events[cursor++];
        if(event.at>=time-.025)play(event,Math.max(now,event.at+offset));
      }
    }
    song.addEventListener('playing',()=>{if(!frame)frame=requestAnimationFrame(frameStep)});
    song.addEventListener('pause',stop);
    song.addEventListener('seeking',()=>silence());
    song.addEventListener('emptied',stop);
    song.addEventListener('volumechange',()=>{if(cursor!==-1)bus.volume=song.muted||!song.volume?0:ig.music.volume});
  }
  return {solo,active,contact,attach};
})();
