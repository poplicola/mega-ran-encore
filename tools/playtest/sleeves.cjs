// Film the actual gold routes without the HUD. The contact sheets are
// 5x6 frames of one-bar action at native resolution, read top to bottom.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path');
const plan=require('./gold.plan.json');
const out=path.resolve(process.argv[2]);
fs.mkdirSync(out);
const schedule={SmokeMan:[516,5],MirrorMan:[431,5],LaserMan:[1628,5],ShadowArena:[305,5]};
const keys={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',o:'ArrowDown',f:'Enter',j:'Space',d:'c'};
(async()=>{
 const b=await chromium.launch({channel:'chrome'});
 try{
  for(const [n,zone] of Object.keys(plan).entries()){
   const p=await b.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.goto(process.env.URL||'http://127.0.0.1:8173/');
   await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen&&ig.system.delegate===ig.game);
   for(const k of ['ArrowDown','Space',...Array(n).fill('ArrowDown')])await p.keyboard.press(k,{delay:80});
   await p.evaluate(()=>ig.system.stopRunLoop());
   await p.keyboard.down('Enter');await p.evaluate(()=>{ig.system.run();ig.system.stopRunLoop()});await p.keyboard.up('Enter');
   await p.evaluate(([start,interval])=>{
     const g=ig.game,a=document.createElement('canvas');
     a.width=1600;a.height=1440;
     const c=a.getContext('2d');c.imageSmoothingEnabled=false;
     g.drawUI=()=>{};g.drawNotification=()=>{};
     let i=0,n=0;
     window.step=count=>{
       while(count-->0){
         ig.system.tick=1/60;ig.Timer.time+=1/60;g.update();i++;
         if(!g.fader.isFinished)g.fader.draw();
         if(i>=start&&(i-start)%interval===0&&n<30){
           g.draw();
           c.drawImage(ig.system.canvas,(n%5)*320,Math.floor(n/5)*240,320,240);n++;
         }
         ig.input.clearPressed();
       }
     };
     window.finish=()=>({atlas:a.toDataURL('image/webp',.94).split(',')[1],n,gold:Campaign.hasGold(g),deaths:g.gameState.deaths});
   },schedule[zone]);
   let held=[];
   for(const item of plan[zone].split(' ')){
     const [seq,num]=item.split(':');
     const next=seq==='-'?[]:[...seq].map(k=>keys[k]);
     for(const k of held)if(!next.includes(k))await p.keyboard.up(k);
     for(const k of next)if(!held.includes(k))await p.keyboard.down(k);
     held=next;await p.evaluate(n=>step(n),+num);
   }
   const {atlas,n:frames,gold,deaths}=await p.evaluate(()=>finish());
   assert.deepEqual([frames,gold,deaths,errors],[30,true,0,[]]);
   fs.writeFileSync(path.join(out,zone+'.webp'),Buffer.from(atlas,'base64'),{flag:'wx'});
   console.log(zone,frames,Math.round(atlas.length*.75/1024)+' KiB');await p.close();
  }
 }finally{await b.close()}
})()
