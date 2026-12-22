const {start,image,file}=require('./train-title.cjs');
const {capture,save}=require('./record.cjs');
const fs=require('node:fs');
const name=process.argv[2]||'through';
(async()=>{
 const {b,p,errors}=await start();
 const events=[];
 try{
   const {cars,finishX,expressLines,expressOpen}=await p.evaluate(()=>{
    const r=ig.game.getEntityByName('afterHours');
    return {cars:r.cars,finishX:r.finishX,expressLines:r.expressLines,expressOpen:r.expressOpen};
   });
   if(process.env.GHOST){
      const replay=await p.evaluate(()=>({on:RunGhost.on,frames:ig.game.replay?.frames.length/3,secs:ig.game.replay?.seconds}));
      console.log("replay on start",replay);
      if(!replay.on||!replay.frames)throw new Error('Saved ghost missing');
   }
   const status=()=>p.evaluate(()=>{
    const g=ig.game,p=g.player,r=g.getEntityByName('afterHours');
    return {t:+(ig.Timer.time-g.startTime).toFixed(3),music:+ig.music.currentTrack.currentTime.toFixed(3),x:Math.round(p.pos.x+11),y:Math.round(p.pos.y+30),hp:p.health,records:r.records,misses:r.misses,gate:r.checkpoint,express:r.express?.start||0,fast:r.expressWins};
   });
   let held=new Set();
   const input=async(key,down=true)=>{
    if(held.has(key)===down)return;
    if(down){held.add(key);await p.keyboard.down(key)}else{held.delete(key);await p.keyboard.up(key)}
    events.push({key,down,...await status()});
   };
   const at=async x=>{
     await p.waitForFunction(x=>ig.game.player.pos.x+11>=x||ig.game.getEntityByName('afterHours').misses>0,x,{timeout:5800});
     const sample=await status();
     if(sample.misses) throw Error('missed jump '+JSON.stringify(sample));
   };
   await capture(p);
   await p.waitForFunction(()=>ig.music.currentTrack.currentTime>=.62&&ig.game.player.standing,undefined,{timeout:2000});
   await input('ArrowRight');

   const jump=async(dash=false)=>{
      await input('Space');
      await p.waitForFunction(()=>ig.game.player.vel.y>=0&&!ig.game.player.standing,undefined,{timeout:1350});
      if(dash){await input('Shift');await p.waitForTimeout(62);await input('Shift',false)}
      await input('Space',false);
   };
   for(let i=0;i<cars.length-1;i++){
      const from=cars[i],to=cars[i+1],end=from.x+from.width,gap=to.x-end;
      const speaker=[0,9,11,17,22].includes(i);
      if(speaker) {
         if(i)await at(from.x-8);
         await input('Enter');
      }
      if(expressOpen&&[0,11,22].includes(i)){
         const segment=[0,11,22].indexOf(i),line=expressLines[segment];
         await input('ArrowUp');
         await at(line.start+35);
         await input('ArrowUp',false);
         await input('Enter',false);
         console.log('start',segment,await status());
         for(const d of line.pads){
            await at(d.x+d.width-(d.dash?13:17));
            await jump(!!d.dash);
         }
         await at(line.end);
         console.log('finish',segment,await status());
         i=[5,14,26][segment];
         continue;
      }
      if(i===19||i===27){await at(to.x);continue}
      if(i===30){
         await at(cars[31].x+42);
         await p.waitForFunction(()=>ig.game.player.vel.y>=0&&!ig.game.player.standing,undefined,{timeout:1400});
         await input('Shift');await p.waitForTimeout(62);await input('Shift',false);
         i=31;
         continue;
      }
      if(to.y<=from.y-60){await at(to.x);continue}
      await at(end-(gap>108?14:gap>=64?16:22));
      await jump(gap>108);
      if(speaker) await input('Enter',false);
      if(!(i%5))console.log(i,await status());
   }
   await at(finishX);
   for(const k of held)await input(k,false);
   await p.waitForFunction(()=>ig.game.win,undefined,{timeout:3200});
   const end=await p.evaluate(()=>({save:ig.game.gameState.clears.AfterHours,stats:ig.game.courseStats,complete:ig.game.courseComplete,won:ig.game.win,fast:ig.game.getEntityByName("afterHours").expressWins}));
   console.log(end,errors);
   if(!end.won||end.save.records!==12||end.fast!==(process.env.USE_SAVE?3:0)||errors.length)throw new Error('Course checks failed');
   const stored=await p.evaluate(()=>({profile:JSON.parse(localStorage.getItem('gameState.state')),ghost:JSON.parse(localStorage.getItem('megaRan.ghost.v1.AfterHours'))}));
   fs.writeFileSync(file(name+'-saved.json'),JSON.stringify(stored));
   console.log('ghost frames',stored.ghost?.frames?.length/3,'seconds',stored.ghost?.seconds);
   await p.waitForTimeout(1300);
   image(name+'-clear',await p.evaluate(()=>ig.system.canvas.toDataURL()));
   await save(p,file(name));fs.writeFileSync(file(name+'.json'),JSON.stringify({end,errors,events},null,2));
 }catch(e){
   console.error(e);
   image(name+'-error',await p.evaluate(()=>ig.system.canvas.toDataURL()));
   console.log(events.slice(-3));
   fs.writeFileSync(file(name+'-failed.json'),JSON.stringify({errors,events},null,2));
   await save(p,file(name+'-failed'));process.exitCode=1;
 }finally{await b.close()}
})();
