const {chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{
 const b=await chromium.launch({channel:'chrome'});try{
 const p=await b.newPage();await p.goto(process.env.URL||'http://127.0.0.1:8173/');
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
 for(const classic of [false,true]){
 if(classic)await p.keyboard.press('v',{delay:85});
 await p.keyboard.press('Space',{delay:85});
 await p.waitForFunction(()=>ig.game.done_loading&&ig.game.allowInput);
 const result=await p.evaluate(()=>{
   ig.system.stopRunLoop();
   const g=ig.game,info={};
   for(const key of ['MegaBase','SmokeMan','MirrorMan','LaserMan','ShadowArena']){
     let level=g.levels[key],str=JSON.stringify(level);
     const base=level.layer.find(l=>l.name==='collision').data;
     g.loadLevel(level);
     const now=g.collisionMap.data;
     let add=0,remove=0,change=0,w=0;
     for(let y=0;y<now.length;y++)for(let x=0;x<now[y].length;x++){
       const v=now[y][x],u=base[y]?.[x]||0;
       if(v&&!u)add++;else if(!v&&u)remove++;else if(v!==u)change++;
       if(u)w++;
     }
     info[key]={oldSolid:w,add,remove,change,entityDelta:g.entities.length-level.entities.length,originalIntact:str===JSON.stringify(level)};
   }
   return [Campaign.name(),info];
 });
 console.log(JSON.stringify(result));
 for(const [k,r] of Object.entries(result[1])){
   assert(r.originalIntact,k);
   assert.equal(r.add===0,classic||k==='MegaBase');
 }
 await p.reload();await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen)
 }
 }finally{await b.close()}
})()
