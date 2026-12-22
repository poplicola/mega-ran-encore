// Reproduce the high route with real key events. Each number is a frame count
// at 60 Hz from a successful, fresh-profile run. No inventory or position edits.
module.exports=async (zone,driver)=>{
 const {run,step,get,pic}=driver;
 await run(require('./gold.plan.json')[zone]);
 await pic('rejoin');
 if(zone==='SmokeMan')return require('./SmokeMan.cjs')(driver);
 if(zone==='MirrorMan'){
   await run('gr:2100 f:30 gr:2150 Jr gr:2210 f:40 Jr:23 gr:2402 rf:6 Jr:23 gr:2820 gr:3070');
 }
 await require('./fight.cjs')({step,get});
};
