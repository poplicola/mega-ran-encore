// A Challenge WAV is a regular, two-bar First Press bounce plus a private
// 40-byte RIFF chunk. Only the grid, kit, fight and result travel. Rebuild
// the music locally on import, without decoding any supplied audio.
window.BeatMatch=(()=>{
  'use strict';
  const names=['','Smoke Man','Mirror Man','Laser Man','Shadow Fist'];
  const pcm=307200,end=44+pcm,bytes=end+48;
  const id=k=>document.getElementById(k);
  const file=id('beatFile'),choose=id('chooseBeat'),go=id('acceptBeat'),studio=id('studio');
  const note=s=>{id('saveNote').textContent=s};
  function mark(r){
    const clean=6-r.touched.filter(Boolean).length;
    return {clean,hits:r.total,score:r.total+clean};
  }
  function pack(r){
    const {clean,hits}=mark(r),grid=r.beat;
    const kit=grid[256]==='X'?16:grid[256]==='G'?parseInt(grid[257],16):0;
    const info=new Uint8Array(48);
    info.set([109,114,66,84,40,0,0,0,1,r.index,hits,clean,kit]);
    for(let i=0;i<256;i++)info[16+(i>>3)]|=Number(grid[i])<<(i%8);
    return info;
  }
  function save(r){
    const info=pack(r),{hits,clean}=mark(r);
    const wave=Plant.bounce(r.beat);
    const size=new DataView(new ArrayBuffer(4));size.setUint32(0,bytes-8,true);
    const url=URL.createObjectURL(new Blob([wave.slice(0,4),size,wave.slice(8),info],{type:'audio/wav'}));
    const a=document.createElement('a');a.href=url;
    a.download='Beat Match - '+names[r.index]+' - '+(hits+clean)+' of 12.wav';
    a.click();setTimeout(()=>URL.revokeObjectURL(url),15000);
    r.exported=true;
  }
  async function parse(f){
    if(f.size!==bytes)return;
    const data=new Uint8Array(await f.arrayBuffer()),v=new DataView(data.buffer);
    const tag=i=>String.fromCharCode(...data.subarray(i,i+4));
    const n=i=>v.getUint32(i,true);
    if(tag(0)!=='RIFF'||n(4)!==bytes-8||tag(8)!=='WAVE'||tag(12)!=='fmt '||n(16)!==16||
       n(20)!==65537||n(24)!==32000||n(28)!==64000||n(32)!==1048578||tag(36)!=='data'||
       n(40)!==pcm||tag(end)!=='mrBT'||n(end+4)!==40)return;
    return read(data.subarray(end+8));
  }
  function read(data){
    const [version,index,hits,clean,kit,a,b,c]=data;
    if(version!==1||!names[index]||hits>6||clean>6||kit>16||a||b||c)return;
    let grid='';
    for(let i=0;i<256;i++)grid+=(data[8+(i>>3)]>>(i%8))&1;
    if(!grid.includes('1'))return;
    const beat=grid+(kit===16?'X':kit?'G'+kit.toString(16):'');
    return {index,beat,hits,clean,score:hits+clean};
  }
  // Include only the 40-byte score and steps in a link. URL fragments
  // stay in the browser and never include a filename, profile or recording.
  const section=id('beatLinkBox'),link=id('beatLink');
  function offer(){
    const g=ig.game;
    section.hidden=!(g?.win&&g.practice?.beat&&/^https?:$/.test(location.protocol));
    if(!section.hidden){
      const code=Array.from(pack(g.practice).subarray(8),v=>v.toString(16).padStart(2,'0')).join('');
      link.value=location.origin+location.pathname+'#beat-'+code;
      id('copyBeat').textContent='Copy fight link';
    }
  }
  id('copyBeat').onclick=async()=>{
    link.focus();link.select();
    try{await navigator.clipboard.writeText(link.value);id('copyBeat').textContent='Copied'}
    catch{id('copyBeat').textContent='Select and copy the link above'}
  };
  let first=true;
  function receive(){
    if(!first)return;
    first=false;
    const hash=location.hash;
    if(/^#beat-[0-9a-f]{80}$/.test(hash))return read(Uint8Array.from(hash.slice(6).match(/../g),v=>parseInt(v,16)));
  }
  let pending,serial=0;
  function reset(){
    offer();++serial;pending=null;go.hidden=true;file.value='';choose.hidden=Campaign.classic;
  }
  choose.onclick=()=>{SaveCase.reset();file.click()};
  file.onchange=async()=>{
    const f=file.files[0],stamp=++serial;
    go.hidden=true;pending=null;
    if(!f)return;
    const match=await parse(f).catch(()=>null);
    if(stamp!==serial||!studio.open)return;
    if(!match){note('Choose the original Beat Match WAV from a fight result.');return}
    pending=match;
    note(names[match.index]+' · '+match.score+'/12 to beat. One point per answer and one per bar without a hit. Your save stays put.');
    go.hidden=false;go.focus();
  };
  go.onclick=()=>{
    if(!pending||Campaign.classic||!(ig.game instanceof StartScreen))return;
    const match=pending;reset();studio.close();Encore.unlock();
    Encore.perform(match.index,match.beat,match);
  };
  studio.addEventListener('close',reset);
  return {mark,save,reset,receive,names};
})();
