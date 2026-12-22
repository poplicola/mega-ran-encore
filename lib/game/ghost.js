// A personal best is a timeline of sprite poses. It never enters the physics world.
window.RunGhost=(()=>{
  const rate=20, limit=rate*600;
  const key=id=>Campaign.slot('megaRan.ghost.v1.'+id);
  const cache=new Map();
  let enabled=false;
  const guests=new Map();
  function load(collection){
    guests.clear();
    for(const [id,take] of Object.entries(collection))guests.set(id,{...take,guest:true});
    enabled=guests.size>0;
  }
  function target(id,seconds){return guests.get(id)||best(id,seconds)}
  function best(id,seconds){
    if(!seconds)return;
    if(!cache.has(key(id))){
      let take;
      try{take=JSON.parse(localStorage.getItem(key(id)))}catch{}
      const f=take?.frames;
      if(!Array.isArray(f)||!f.length||f.length>limit*3||f.length%3||!f.every(Number.isFinite))take=null;
      cache.set(key(id),take);
    }
    const take=cache.get(key(id));
    if(take?.seconds===seconds)return take;
  }
  function begin(g){
    g.tape=g.replay=null;
    if(g.rush||g.track[0]==='MegaBase'||g.mixtape)return;
    const id=g.track[0];
    g.tape=[];
    if(enabled)g.replay=target(id,g.gameState.clears[id]?.best);
  }
  function record(g){
    if(!g.tape||g.clearAt||g.paused)return;
    const sample=Math.floor((ig.Timer.time-g.startTime)*rate);
    if(sample>=limit){g.tape=null;return}
    const p=g.player,a=p?.currentAnim;
    while(g.tape.length<=sample*3){
      if(!a||p._killed)g.tape.push(0,0,0);
      else g.tape.push(Math.round(p.pos.x-p.offset.x),Math.round(p.pos.y-p.offset.y),(a.tile+1)*(a.flip.x?-1:1));
    }
  }
  function finish(g){
    if(!g.tape?.length||!g.newBest||g.rush)return;
    const id=g.track[0],take={seconds:g.runSeconds,frames:g.tape};
    cache.set(key(id),take);
    try{localStorage.setItem(key(id),JSON.stringify(take))}catch{}
  }
  function draw(g){
    if(!g.replay||g.clearAt||!g.player)return;
    const f=g.replay.frames,n=Math.max(0,(ig.Timer.time-g.startTime)*rate);
    const i=Math.floor(n)*3,t=n%1,pose=f[i+2];
    if(!pose||Math.abs(pose)>256)return;
    const smooth=f[i+5]&&Math.abs(f[i]-f[i+3])+Math.abs(f[i+1]-f[i+4])<32;
    const x=f[i]+(smooth?(f[i+3]-f[i])*t:0),y=f[i+1]+(smooth?(f[i+4]-f[i+1])*t:0);
    const sx=Math.round(x-g._rscreen.x),sy=Math.round(y-g._rscreen.y);
    if(sx < -32 || sx>320 || sy< -40 || sy>240)return;
    const apart=Math.hypot(x+16-g.player.pos.x-11,y+22-g.player.pos.y-15);
    if(apart<14)return;
    const c=ig.system.context;
    c.save();
    c.globalAlpha=Math.min(.52,(apart-14)/58);
    g.megaRanAnim.image.drawTile(sx,sy,Math.abs(pose)-1,32,40,pose<0,false);
    c.fillStyle=g.replay.guest?'#ffca52':'#55f1ce';
    c.fillRect(sx*2+26,sy*2+2,12,3);c.fillRect(sx*2+29,sy*2+5,6,3);
    c.restore();
  }
  return {begin,record,finish,draw,best,target,load,guest:id=>guests.get(id),get loaded(){return guests.size>0},toggle(){enabled=!enabled},get on(){return enabled}};
})();
