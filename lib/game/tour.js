// An illustrated ticket for the player's own record. The PNG contains
// aggregate results only. No device ID, name, account or hidden save data.
(()=>{
  const $=id=>document.getElementById(id);
  const studio=$('studio');
  const ink='#120e23',gold='#ffc842',coral='#ff5438',white='#fff0d1',mint='#60f2d5';
  const records=['SmokeMan','MirrorMan','LaserMan','ShadowArena'];
  const titles=['SMOKE','MIRROR','LASER','SHADOW'];
  const seconds=v=>v>0?Number(v).toFixed(2)+' s':'—';
  const score=v=>v?String(v).padStart(6,'0'):'—';
  const time=id=>{try{return seconds(localStorage.getItem('megaRan.'+id+'.seconds.v1'))}catch{return '—'}};
  function print(g){
    const s=g.profile||{},clears=s.clears||{},books=(s.books||[]).filter(b=>b.read).length;
    const done=records.filter(k=>clears[k]).length;
    const a=document.createElement('canvas');a.width=1200;a.height=1500;
    const c=a.getContext('2d');c.scale(2,2);
    const box=(x,y,w,h,col)=>{c.fillStyle=col;c.fillRect(x,y,w,h)};
    const txt=(v,x,y,size,col,font='Bits',side='left',width=552)=>{
      c.fillStyle=col;c.textAlign=side;c.font=size+'px '+font;c.fillText(v,x,y,width);
    };
    const disc=(x,y,r,col)=>{
      c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fill();
    };
    box(0,0,600,750,ink);box(10,10,580,730,gold);box(14,14,572,722,ink);
    for(let y=30;y<287;y+=11)for(let x=21;x<363;x+=11)box(x,y,2,2,'#45293c');
    c.save();c.beginPath();c.moveTo(363,14);c.lineTo(586,14);c.lineTo(586,291);c.lineTo(290,291);c.closePath();c.clip();
    c.drawImage(g.background.data,247,14,370,277);c.restore();
    c.save();c.translate(355,14);c.transform(1,0,-.263,1,0,0);
    box(-10,0,16,277,coral);box(6,0,7,277,gold);c.restore();
    c.save();c.translate(37,48);c.rotate(-.045);
    txt('LUNAR GIANT    /    CHICAGO',1,0,14,gold);
    for(const [k,y,col] of [['MEGA',94,white],['RAN',181,gold]]){
      txt(k,-3,y+7,121,coral,'Poster','left',255);
      txt(k,0,y,121,col,'Poster','left',255);
    }
    box(-2,199,233,34,white);txt('IN LANGUAGE ARTS',9,225,29,ink,'Poster','left',212);c.restore();
    box(14,291,572,47,gold);
    txt(Campaign.name()+' TOUR PASS',32,326,35,ink,'Poster');
    const rank=Finale.cleared()?'HEADLINER':done===4?'ALL ACCESS':done?'ON TOUR':'SOUNDCHECK';
    txt(rank,566,321,16,ink,'Bits','right',180);
    for(let i=0;i<4;i++){
      const x=32+i*136,col=[coral,mint,'#ff83ae','#b497ff'][i],r=clears[records[i]];
      box(x,355,127,90,'#261c39');box(x,355,127,4,col);
      txt(titles[i],x+9,391,27,white,'Poster','left',103);
      txt(r?seconds(r.best):'OPEN',x+9,424,15,r?col:'#b6a6bd','Bits','left',108);
      if(Campaign.owned(s,records[i])){
        disc(x+110,374,8,gold);disc(x+110,374,3,ink);
      }else if(r)disc(x+111,374,4,col);
    }
    const side=i=>Mixtape.best(i)?Mixtape.bestGrade(i)+' '+score(Mixtape.best(i)):'—';
    const lines=[
      ['STAGES',done+' / 4'],['MIXTAPE',side(0)],
      ['BOOKS READ',books+' / 6'],['NIGHT SHIFT',side(1)],
      ['BOSS RUSH',time('rush')],['RHYME LAB',score(RhymeLab.best())],
      ['DUET',time('duet')],['HOMECOMING',done===4?score(Finale.best()):'LOCKED'],
      ['AFTER HOURS',seconds(clears.AfterHours?.best)],['VINYL',(clears.AfterHours?.records||0)+' / 12']
    ];
    lines.forEach(([name,value],i)=>{
      const x=i%2?313:31,y=480+Math.floor(i/2)*33;
      txt(name,x,y,15,white,'Bits','left',136);
      txt(value,x+250,y,15,mint,'Bits','right',111);
      box(x,y+8,250,1,'#4e3c59');
    });
    for(let j=0;j<34;j++)box(14+j*17,645,10,2,gold);
    disc(11,646,9,ink);disc(589,646,9,ink);
    txt('MEGA RAN  +  DN3',31,691,35,gold,'Poster','left',302);
    txt(Campaign.count(s)?'GOLD RECORDS   /   '+Campaign.count(s)+' OF 4':'2012    /    '+Campaign.name()+'    /    2026',32,716,14,white);
    for(let j=0;j<42;j++){
      const k=(13*j*j+done*7+j*17+books*11)%23;
      box(365+j*5,668,k%4+1,34+(k%5)*3,white);
    }
    $('passPreview').src=a.toDataURL('image/png');
    $('passPreview').alt='Encore Tour Pass. '+rank+'. '+lines.map(v=>v.join(' ')).join('. ');
  }
  function leave(){studio.classList.remove('tour');studio.scrollTop=0}
  $('tour').onclick=()=>{
    if(!(ig.game instanceof StartScreen))return;
    print(ig.game);studio.classList.add('tour');studio.scrollTop=0;
  };
  $('passBack').onclick=leave;
  studio.addEventListener('close',leave);
  $('passDownload').onclick=()=>{
    const link=document.createElement('a');
    link.href=$('passPreview').src;link.download='Encore Tour Pass.png';link.click();
  };
})();
