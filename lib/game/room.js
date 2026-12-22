// A listening room for the original six level mixes and Encore material.
window.SoundRoom=(()=>{
  const ink='#130f22',paper='#fff1d2',gold='#ffcb37',mint='#55f1ce',coral='#ff5942';
  const tracks=[
    ['splash','Title Theme',100,gold,0],
    ['8bitFly','8 Bit Fly',100,mint,2],
    ['smokeman','Smoke Zone',115,coral,1],
    ['mirrorZone','Mirror Zone',98,mint,2],
    ['laserZone','Laser Zone',93,'#ff88b0',1],
    ['shadowArena','Shadow Arena',98,'#b599ff',0],
    ['nightshift','Night Shift',120,mint,2],
    ['homecoming','Homecoming',100,gold,0]
  ];
  const ctx=()=>ig.system.context;
  const box=(x,y,w,h,col)=>{const c=ctx();c.fillStyle=col;c.fillRect(x,y,w,h)};
  function txt(s,x,y,n,col=paper,f='Bits',a='left',w=640){
    const c=ctx();c.font=n+'px '+f;c.textAlign=a;c.textBaseline='alphabetic';c.fillStyle=col;c.fillText(s,x,y,w);
  }
  const time=n=>Number.isFinite(n)?Math.floor(n/60)+':'+('0'+Math.floor(n%60)).slice(-2):'–:––';
  let direct=false;
  function makeBeat(link=false){direct=link?'link':'title';ig.system.setGame(ListeningRoom)}
  function open(g){
    ig.input.unbindAll();
    for(const [key,action] of Object.entries({F:'battle',K:'kit',V:'kit',C:'bar',U:'undo',L:'undo',B:'clear',E:'export',R:'rap',P:'rap',H:'demo',ESC:'back',SPACE:'toggle',ENTER:'flip',UP_ARROW:'up',DOWN_ARROW:'down',LEFT_ARROW:'left',RIGHT_ARROW:'right',W:'up',S:'down',A:'left',D:'right'}))ig.input.bind(ig.KEY[key],action);
    ig.input.bind(46,'clear');ig.input.bind(8,'clear');
    g.room=true;g.song=0;g.gallery=false;g.art=0;
    g.songs=tracks.filter(t=>t[0]!=='nightshift'||Mixtape.tracks?.length>1);
    g.bonus=Encore.albumComplete();g.goldMask=Encore.goldMask();
    g.available=g.songs.length-(g.bonus?0:1);
    ig.music.stop();
    if(direct){Plant.open(g,direct==='link');direct=false;g.desk.direct=true;return}
    choose(g,0);
    Plant.resume(g);
  }
  function choose(g,n){
    if(n===g.available){g.lockNotice=ig.Timer.time+2;return}
    g.song=(n+g.available)%g.available;
    const [id,name,bpm,color,art]=g.songs[g.song];
    g.art=art;g.lockNotice=0;g.seekError=false;
    Encore.music(id);
  }
  function duration(g){
    const d=ig.music.currentTrack?.duration;
    return Number.isFinite(d)&&d>0?d:TrackLengths[g.songs[g.song][0]];
  }
  function seek(g,at){
    const t=ig.music.currentTrack;
    if(!t||!Number.isFinite(at))return;
    const target=Math.max(0,Math.min(duration(g)-.06,at));
    if(!target||t.src.startsWith('blob:')||(Number.isFinite(t.duration)&&t.seekable.length&&t.seekable.end(0)>=target)){
      t.currentTime=target;return;
    }
    // Simple static hosts may send the full file but never serve byte ranges.
    // Cache that file once on the existing audio element so seeking still works.
    g.seekTo=target;
    if(g.loading===t)return;
    g.loading=t;
    fetch(t.src).then(response=>{
      if(!response.ok)throw Error('Missing track');
      return response.blob();
    }).then(blob=>{
      if(ig.game!==g||ig.music.currentTrack!==t)return;
      const resume=!t.paused;
      t.addEventListener('loadedmetadata',()=>{
        if(ig.game===g&&ig.music.currentTrack===t)t.currentTime=g.seekTo;
      },{once:true});
      t.src=URL.createObjectURL(blob);
      t.load();
      if(resume)ig.music.play();
    }).catch(()=>{g.seekError=true}).finally(()=>{if(g.loading===t)g.loading=null});
  }
  function update(g){
    if(g.desk){Plant.update(g);return}
    if(ig.input.pressed('bar')){Plant.open(g);return}
    const p=a=>ig.input.pressed(a)?1:0;
    if(p('back')){
      if(g.gallery){g.gallery=false;return}
      ig.music.stop();ig.system.setGame(StartScreen);return;
    }
    if(p('flip'))g.gallery=!g.gallery;
    const t=ig.music.currentTrack;
    if(p('toggle')&&t){if(t.paused)ig.music.play();else ig.music.pause()}
    const h=p('right')-p('left'),v=p('down')-p('up');
    if(g.gallery){
      if(h||v)g.art=(g.art+3+(h||v))%3;
    }else{
      if(h&&t)seek(g,t.currentTime+h*5);
      if(v)choose(g,(g.song+g.available+v)%g.available);
    }
  }
  function tap(g,x,y){
    if(g.desk)return Plant.tap(g,x,y);
    if(y>436&&x>=328&&x<495)return ()=>Plant.open(g);
    if(y>436&&x>495)return 'back';
    if(y>436&&x<194)return 'toggle';
    if(g.gallery){
      if(y>435)return 'flip';
      return x<320?'left':'right';
    }
    if(y>=94&&y<369&&x>315){
      const n=Math.floor((y-94)/34);
      if(n<g.songs.length)return ()=>choose(g,n);
    }
    if(y>374&&y<436){
      return ()=>seek(g,(x-22)/596*duration(g));
    }
    if(x<315||y>436)return 'flip';
  }
  function draw(g){
    if(g.desk){Plant.draw(g);return}
    const c=ctx(),[id,name,bpm,color]=g.songs[g.song],im=g.sleeves[g.art].data;
    const t=ig.music.currentTrack,at=t?.currentTime||0,progress=at/duration(g);
    const beat=at*bpm/60;
    const still=Studio.motion.matches;
    c.save();box(0,0,640,480,ink);
    if(g.gallery){
      const z=Math.min(608/im.width,385/im.height),w=Math.round(im.width*z),h=Math.round(im.height*z);
      c.imageSmoothingEnabled=true;c.drawImage(im,(640-w)/2,8,w,h);
      box(0,398,640,38,'#090714e8');
      txt('←   '+['ALBUM COVER','POSTER','COMIC ART'][g.art]+'   →',320,423,15,color,'Bits','center');
    }else{
      txt('SOUND ROOM',19,66,63,paper,'Poster');
      txt(g.goldMask?'GOLD KIT  /  MAKE BEATS':'LANGUAGE ARTS',617,36,16,g.goldMask?gold:color,'Bits','right',248);
      txt('MEGA RAN   /   DN3',617,63,16,paper,'Bits','right');
      box(22,80,596,3,color);
      c.save();c.translate(159,227);c.rotate(-.035);
      box(-131,-125,271,258,color);box(-136,-130,267,258,paper);box(-130,-124,255,246,'#080815');
      c.imageSmoothingEnabled=true;
      const scale=Math.min(255/im.width,246/im.height),w=scale*im.width,h=scale*im.height;
      c.drawImage(im,-3-w/2,-1-h/2,w,h);
      c.restore();
      g.songs.forEach(([key,label,speed,tint],i)=>{
        const on=i===g.song,locked=i>=g.available,y=94+i*34;
        box(318,y,300,31,on?tint:'#261d37');
        txt(('0'+(i+1)).slice(-2),326,y+22,14,on?ink:tint);
        txt(locked?'Clear all four stages':label,361,y+24,25,on?ink:paper,'Poster','left',174);
        if(on){
          for(let k=0;k<5;k++){
            const h=still||t?.paused?4:6+Math.round(13*Math.abs(Math.sin(beat*Math.PI+k*.95)));
            box(565+8*k,y+25-h,5,h,ink);
          }
        }else txt(locked?'LOCKED':speed+' BPM',607,y+21,12,locked?coral:paper,'Bits','right');
      });
      if(g.lockNotice>ig.Timer.time){
        box(318,332,300,31,coral);txt('4 STAGE CLEARS UNLOCK THE MIX',468,353,13,ink,'Bits','center',286);
      }
      txt(g.seekError?'–:––':time(at),22,390,14,paper);
      txt(name.toUpperCase()+'    /    '+bpm+' BPM',320,390,14,color,'Bits','center');
      txt(time(duration(g)),618,390,14,paper,'Bits','right');
      const a=TrackWaves[id]||[];
      for(let k=0;k<a.length;k++){
        const x=22+Math.floor(k*596/a.length);
        box(x,415-a[k]/2,3,a[k],k/a.length<=progress?color:'#73536d');
      }
      box(22+Math.round(594*progress),398,2,33,paper);
    }
    box(0,439,640,41,'#080714');
    const pad=EncoreControls.pad,touch=EncoreControls.touch;
    txt((pad?'A  ':touch?'':'SPACE  ')+(t?.paused?'PLAY':'PAUSE'),18,465,14,gold);
    txt((pad?'X  ':touch?'':'ENTER  ')+(g.gallery?'CLOSE':'ART'),229,465,14,paper,'Bits','center');
    box(328,443,164,33,mint);
    txt(pad?'RB  MAKE BEATS':touch?'MAKE BEATS':'C  MAKE BEATS',410,465,14,ink,'Bits','center',159);
    txt(pad?'B  BACK':touch?'BACK':'ESC  BACK',618,465,14,paper,'Bits','right');
    c.restore();
  }
  return {open,update,draw,tap,makeBeat};
})();
