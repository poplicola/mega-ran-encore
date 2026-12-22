// Each voice keeps a piece of the original recording. Trim its leading
// silence and shape the tail to leave space between successive drum hits.
// Only the effect buffers pass through here. The song remains the clock.
window.Mixdesk=(()=>{
  'use strict';
  const cache=new WeakMap();
  const series=new Map();
  const turn=[0,2,-1,1,-2,3,-1,2,-2];
  // Offset, length and hold in milliseconds, gain, low-pass frequency,
  // transposition in semitones, then pitched layers under the sample.
  // Each layer is [start Hz, end Hz, peak, decay ms, optional delay ms].
  const voices={
    shot:    [23, 82,  7,.38,5200,  0,[1570,493,.121,26],[747,338,.069,13]],
    zip:     [23, 57,  4,.33,3800,  1,[1950,715,.108,17],[870,478,.046,12]],
    spark:   [26, 78,  6,.30,6100, -1,[846,1404,.084,12],[1806,465,.081,25,8]],
    fourth:  [23,112, 10,.44,6250, -1,[1870,469,.138,32],[973,348,.098,24]],
    precise: [23,154, 14,.54,5700,  0,[1174,1174,.158,41],[1760,1760,.127,34,31],[550,205,.13,31]],
    rocket:  [23,136, 19,.48,4300, -5,[274,915,.141,49],[460,170,.12,23]],
    beam:    [23,190, 39,.50,4650, -1,[940,237,.142,58],[1860,406,.059,51]],
    hit:     [15, 95, 13,.65,5900,  1,[540,278,.119,16],[1830,1467,.114,19]],
    plate:   [25, 78,  7,.62,4600, -2,[621,327,.141,17],[1089,932,.083,23,5]],
    glance:  [41,116,  9,.58,5400,  2,[1432,1980,.091,24],[2100,1930,.095,23,19]],
    nick:    [19, 66,  5,.57,6400,  0,[1676,840,.134,12],[3824,2059,.069,15]],
    // A short, round sixth-octave ping on contact. The upper partials
    // die away first. The brighter rising octave is for accents only.
    steel:   [17,153,  5,.21,5100,  0,[1568,1568,.206,43,9],[3155,3155,.09,26,9],[4122,4122,.106,17,5]],
    rivet:   [30,137,  5,.20,5300,  0,[1319,1319,.20,38,9],[2671,2671,.093,27,9],[3621,3621,.097,15,6]],
    shield:  [22,156,  5,.20,4700,  0,[1480,1480,.221,45,9],[2993,2993,.082,32,9],[3869,3869,.089,14,6]],
    shatter: [15,275,  9,.32,6200,  0,[988,988,.247,46,5],[1981,1981,.115,32,5],[3224,3224,.084,19,5],[1976,1976,.241,63,92],[3956,3956,.09,38,92],[2962,2962,.078,37,92]],
    jet:     [23, 83, 10,.35,4150, -3,[294,617,.089,28],[460,176,.087,14]],
    prime:   [25,166, 17,1.0,4050, -3,[266,144,.137,25],[450,846,.078,60,17]],
    lunge:   [15,175, 18,.74,4900, -4,[299,112,.181,31],[1210,263,.098,34],[2500,1286,.094,21,7]],
    liftOff: [32,150, 53,.48,4620,  2],
    cut:     [32, 92, 15,.33,3250, -3,[741,177,.103,27]],
    accent:  [15,156, 20,.78,6800, -1,[394,172,.168,27],[1980,1680,.164,39],[2980,2614,.114,28,15],[3800,3166,.074,21,32]],
    rush:    [15,229, 22,.86,5350, -5,[299,112,.213,41],[1310,220,.139,58],[2860,1163,.12,34,12]],
    slam:    [15,318, 37,1.0,5700, -6,[261,68,.335,71],[327,124,.174,41],[3260,1430,.158,42],[4110,2600,.099,28,31]],
    wreck:   [15,526, 54,.95,5750, -8,[240,52,.33,91],[720,146,.15,55],[314,77,.11,74,72],[3280,2140,.128,86,12]],
    quake:   [15,243, 24,.83,5200, -5,[250,70,.243,54],[322,122,.137,35],[3180,1310,.143,36],[3700,2520,.118,29,32]],
    knockout:[30,898,334,.41,7100,  0,[270,78,.31,48],[577,154,.26,54],[279,100,.33,80,43],[986,986,.17,95,34],[1318,1318,.141,144,97],[1975,1975,.13,108,157]],
    rupture: [15,819, 58,.79,6600, -2,[290,57,.42,79],[388,141,.35,93,23],[227,63,.41,129,74],[659,659,.145,179,95],[987,987,.108,163,147],[1318,1318,.093,147,230]],
    jump:    [32,218, 96,.61,4900,  1],
    air:     [32,213, 74,.54,5300,  4,[380,1250,.075,41]],
    dash:    [32,151, 23,.47,3700, -4,[954,164,.148,40],[354,128,.111,26]],
    land:    [25, 84, 14,1.0,4500,  2,[353,203,.095,19],[982,651,.044,8,13]],
    step:    [26, 67,  6,.56,3900,  3,[462,243,.061,11],[982,651,.036,7,16]],
    glass:   [26, 77,  7,.52,4600,  4,[525,268,.056,12],[1880,1740,.032,18,7]],
    metal:   [26, 74,  5,.59,4150,  1,[411,215,.064,13],[1214,1025,.041,11,8]],
    brace:   [25,152, 24,1.24,4000, -1,[390,188,.165,23],[1300,910,.098,24]],
    wind:    [25,316, 28,1.22,4350,-4,[266,144,.163,32],[415,1030,.119,116,32]],
    stomp:   [25,296, 48,1.4,4410, -3,[204,66,.348,71],[411,130,.132,28]],
    hurt:    [ 0,261, 79,.93,5800,  0,[562,145,.185,48]],
    death:   [38,1780,685,.52,8500, 0],
    item:    [31,352,137,.40,5800,  1],
    reward:  [30,591,245,.54,6800,  0],
    clear:   [30,1050,446,.57,7100, 0,[587,587,.088,70,87],[880,880,.078,81,179]],
    menu:    [64,108, 19,.29,3850,  1],
    confirm: [64,202, 53,.34,4800,  1,[1760,1760,.083,42,55]],
    warp:    [70,464,128,.38,5400,  0],
    open:    [21,378, 86,.36,4850,  0],
    close:   [24,362,132,.55,5000,  0],
    lift:    [33,413, 78,.35,4750,  0],
    motor:   [41,1460,1120,.81,5400,0]
  };
  const fixed={
    ranSingleJump:'jump',damageTaken:'hurt',death:'death',
    doorOpen:'open',doorClose:'close',elevatorA:'lift',elevatorB:'motor',
    teleporterActivated:'warp'
  };
  // A different cut and pitch contour on successive contacts. The
  // transient is always immediate. Only the ring or ricochet moves.
  const alternates={
    shot:['shot','zip','spark','zip','shot','spark','shot'],
    hit:['hit','plate','glance','nick','plate','hit','nick','glance'],
    steel:['steel','rivet','shield','rivet','steel','shield']
  };
  // Only the boss's damage callback triggers these. Use damped modes
  // instead of a pitch slide. The brief crack sits above the drum kit.
  const armor={
    steel:   [147,311,.22,.016,.252],
    rivet:   [174,415,.18,.014,.254],
    shield:  [123,361,.22,.018,.251],
    shatter: [ 87,222,.34,.032,.245]
  };
  function strike(data,rate,[low,high,body,decay,snap]){
    let seed=low*771,lp=0;
    for(let i=0;i<data.length;i++){
      const t=i/rate,phase=t*2*Math.PI;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      lp+=.48*(noise-lp);
      const shell=Math.sin(phase*low)+.55*Math.sin(phase*high)+.25*Math.sin(phase*low*3.2);
      const crack=noise-lp+.56*Math.sin(phase*high*7.1);
      data[i]=.82*Math.tanh(1.32*(data[i]+body*shell*Math.exp(-t/decay)+snap*crack*Math.exp(-t/.006)));
    }
  }
  // The final blow tears the shell. Its lower, longer second burst
  // lands on the wreck's release frame, followed by ringing fragments.
  function fracture(data,rate,burst){
    let seed=burst?35116:71927,low=0,mid=0,fast=0,grit=0,body=0;
    const cutoff=1-Math.exp(-Math.PI*2*317/rate);
    for(let i=0;i<data.length;i++){
      const t=i/rate;
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const noise=seed/2147483648-1;
      low+=cutoff*(noise-low);
      mid+=.23*(noise-mid);
      fast+=.66*(noise-fast);
      // Start with the shear of metal, then stagger three short cracks
      // below the ringing notes. The second burst throws off lower debris.
      const snap=Math.exp(-t/.029)+.71*Math.exp(-Math.abs(t-.046)/.011);
      const flakes=.56*Math.exp(-Math.abs(t-.098)/.017)+.38*Math.exp(-Math.abs(t-.147)/.021);
      const tear=Math.sin(3570*t+6*Math.sin(1047*t))*Math.exp(-t/.042);
      const edge=.56*(noise-mid)+.52*(fast-mid);
      const crack=(snap+flakes)*(edge+.34*tear);
      const tail=Math.exp(-t/(burst?.123:.112));
      body+=.018*(noise-body);
      if(i%6===0)grit=Math.round(mid*9)/9;
      const grind=low*2.02+body*2.6+mid*.83+grit*(.86+.30*Math.sin(294*t));
      // A descending drum head settles on E before its octave fades.
      const rise=1-Math.exp(-t*70);
      const phase=2*Math.PI*((burst?69:82.4)*t+2.54*rise);
      const drum=.68*Math.sin(phase)+.32*Math.sin(2*phase)+.23*Math.sin(phase*3.04);
      const punch=rise*drum*Math.exp(-t/(burst?.122:.100));
      const level=burst?.71:Math.min(.76,.20+t*18);
      data[i]=level*Math.tanh(1.63*(data[i]+punch+.68*tail*grind+.84*crack));
    }
  }
  // A boss's entrance, the sample earned by clearing its zone and its
  // Homecoming solo share the same short sound. The original buster
  // attack and the four-note on-beat reward still play underneath.
  const samples=['SmokeMan','MirrorMan','LaserMan','ShadowArena'];
  const motifs={
    SmokeMan:    [[781,242,.118,42],[659,488,.086,54,9],[612,946,.067,48,18]],
    MirrorMan:   [[1046,1318,.112,30],[1568,1976,.095,31,32],[2093,1568,.084,31,64]],
    LaserMan:    [[2430,442,.152,44],[3220,809,.071,38]],
    ShadowArena: [[353,105,.157,42],[925,385,.115,29,16],[1370,748,.068,19,43]]
  };
  function motif(g,key){
    if(key==='stomp'&&g.boss?.actionState==='powerup')return g.track?.[0];
    if(key==='precise'||key==='fourth'||key==='shot'){
      if(g.finale)return g.playback&&g.playback.at===g.beat?samples[g.playback.sample]:null;
      if(key!=='shot'&&g.gameState?.sample)return window.Samples?.equipped(g).key;
    }
  }

  // Use the existing foot-contact event. A short landing fragment is
  // enough for a sole on concrete. Steel and glass add a little ring.
  function step(p){
    const m=ig.soundManager,path=p.ranLandsSFX?.path,clip=m?.clips[path];
    if(!ig.Sound.enabled||!m?.volume||!clip?.buffer||m.audioContext.state!=='running')return;
    if(p.landTime>0||p.dropShock>0||p.hurtTime>0||p.warping)return;
    clip.play({path,foot:p});
  }

  // Identical source files are shared by very different moves. Distinguish
  // the emitter, even when both characters play the same clip this frame.
  function role(sound,name,g){
    const p=g.player,b=g.boss;
    if(g.clearAt&&window.ShadowScore?.solo(g)){
      if(name==='powerUp')return 'knockout';
      if(name==='enemyHitC')return 'rupture';
    }
    if(window.ShadowScore?.active(g)){
      if(sound===b.hitSFX)return 'steel';
      if(sound===b.heavySFX)return 'shatter';
      if(sound===b.rocketSFX)return 'jet';
      if(sound===b.plantSFX&&!b.retracted)return 'prime';
      if(sound===b.launchSFX)return b.actionState==='groundslam'?'quake':'lunge';
      if(sound===p?.jumpSFX)return 'liftOff';
      if(sound===p?.dashSFX)return 'cut';
    }
    if(sound.foot){
      const stage=g.track?.[0];
      return stage==='MirrorMan'?'glass':['LaserMan','ShadowArena','AfterHours'].includes(stage)?'metal':'step';
    }
    if(name.startsWith('fireball')){
      if(sound===b?.rocketSFX)return 'rocket';
      if(sound===b?.laserSFX||sound!==g[name])return 'beam';
      if(g.finale&&name==='fireballD'&&g.swing?.at!==g.beat)return 'slam';
      if(g.flashBeat===ig.Timer.time||g.finale&&g.swing?.at===g.beat&&g.swing.precise)return 'precise';
      return name==='fireballD'?'fourth':'shot';
    }
    if(name.startsWith('enemyHit')){
      if(g.clearAt&&name==='enemyHitC')return 'wreck';
      if(sound===b?.launchSFX)return b.actionState==='groundslam'?'slam':'rush';
      if(sound===b?.heavySFX)return 'accent';
      return 'hit';
    }
    if(name==='ranLands'){
      if(sound===b?.plantSFX)return b.retracted?'brace':'wind';
      if(sound===b?.landingSFX||sound===p?.ranLandsSFX&&p.dropShock>.22)return 'stomp';
      return 'land';
    }
    if(name==='ranDoubleJump')return sound===p?.dashSFX?'dash':'air';
    if(name==='powerUp')return g.clearAt||g.finished?'clear':'reward';
    if(name==='gameItem')return 'item';
    if(name==='menuSelect')return ig.input.pressed('start')||ig.input.pressed('confirm')?'confirm':'menu';
    return fixed[name];
  }

  // Build each sample once at the actual device rate. Two gentle low-pass
  // stages soften the glass in the original shots without a ringing cutoff.
  function render(ctx,original,key,sample){
    let bank=cache.get(original);
    if(!bank){bank={};cache.set(original,bank)}
    const id=sample?key+sample:key;
    if(bank[id])return bank[id];
    let [offset,length,hold,gain,hz,,...layers]=voices[key];
    if(sample){
      layers.push(...motifs[sample]);
      length=Math.max(length,163);
      gain*=.82;
    }
    const rate=original.sampleRate,ms=rate/1000;
    const l=original.getChannelData(0),r=original.numberOfChannels>1?original.getChannelData(1):l;
    // Damage's MP3 and Vorbis masters have different amounts of pre-roll.
    if(key==='hurt'&&original.duration>.72)offset=51;
    const start=Math.round(offset*ms),n=Math.round(length*ms);
    const buffer=ctx.createBuffer(1,n,rate),data=buffer.getChannelData(0);
    const alpha=1-Math.exp(-2*Math.PI*hz/rate);
    let a=0,b=0;
    for(let i=0;i<n;i++){
      const j=start+i,t=i/ms;
      a+=alpha*((j<l.length?(l[j]+r[j])*.5:0)-a);
      b+=alpha*(a-b);
      const tail=Math.min(1,(length-t)/(length-hold));
      data[i]=b*gain*tail*tail;
    }
    for(const [from,to,amp,decay,delay=0] of layers){
      const begin=Math.round(delay*ms);
      const fall=Math.exp(-1/(ms*decay)),bend=Math.exp(-3/(ms*decay));
      let angle=0,freq=from,level=amp;
      for(let i=begin;i<n;i++){
        angle+=2*Math.PI*freq/rate;
        data[i]+=level*Math.min(1,(i-begin)/(ms*1.3))*Math.sin(angle);
        freq=to+(freq-to)*bend;
        level*=fall;
      }
    }
    if(armor[key])strike(data,rate,armor[key]);
    if(key==='quake')strike(data,rate,[73,242,.127,.042,.222]);
    if(key==='knockout'||key==='rupture')fracture(data,rate,key==='rupture');
    for(let i=0;i<n;i++)data[i]*=Math.min(1,i/ms,(n-1-i)/(ms*6));
    return bank[id]=buffer;
  }

  function voice(ctx,original,sound){
    const g=ig.game;
    if(!g||!sound)return;
    const name=sound.path.slice(sound.path.lastIndexOf('/')+1).split('.')[0];
    const key=role(sound,name,g);
    if(!voices[key])return;
    const color=motif(g,key),sample=motifs[color]?color:null;
    const now=ctx.currentTime;
    let v=series.get(key);
    if(!v||now-v.time>1.8)v={time:-1,index:0};
    const cuts=alternates[key],cut=cuts?cuts[v.index%cuts.length]:key;
    const delta=now-v.time,variation=turn[v.index++%turn.length];
    v.time=now;series.set(key,v);
    let level=1,tune=voices[cut][5],attack=0;
    // A ground slam and a successful counter can land in the same frame.
    // Keep the armor transient above the lower, shorter shock wave.
    if(key==='quake')level=.82;
    if(['shot','fourth','hit','accent','land','rocket','brace','jump','jet','liftOff'].includes(key)){
      tune+=variation*.83;
      attack=Math.abs(variation)*.0014;
      level=1-.046*Math.abs(variation);
      if(key==='shot'&&delta<.22)level*=.74;
      if(delta<.045)level*=.34;
    }
    if(sound.foot){
      tune+=(v.index%2?1.6:-1.1)+variation*.37;
      level=(v.index%2 ? .95 : .76)*(sound.foot.firePose>0||g.finale||g.mixtape ? .5 : 1);
    }
    if(key==='item'&&delta<.45){tune+=variation+3;level*=.69}
    if(key==='menu'&&ig.input.pressed('up'))tune+=3;
    if(key==='precise')tune+=[0,3,7,12][((g.rhythm||g.chain||1)-1)%4];
    const p=g.player,b=g.boss;
    let actor=sound.foot;
    if(b&&(sound===b.hitSFX||sound===b.heavySFX||sound===b.landingSFX||sound===b.rocketSFX||
        sound===b.plantSFX||sound===b.launchSFX||sound===b.laserSFX))actor=b;
    else if(p&&['jump','air','dash','land','shot','fourth','precise','hurt','liftOff','cut'].includes(key))actor=p;
    const x=actor?(actor.pos.x+actor.size.x/2-(g._rscreen?.x||0))/ig.system.width-.5:0;
    const pan=actor?Math.max(-.38,Math.min(.38,x*.8)):null;
    const buffer=render(ctx,original,cut,sample);
    if(armor[cut]&&ig.soundManager.volume&&sound.volume)ShadowScore.contact(cut==='shatter');
    return {buffer,rate:2**(tune/12),level,attack,pan};
  }
  return {voice,step};
})();
