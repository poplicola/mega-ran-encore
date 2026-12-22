module.exports=async ({run,step,pic,get})=>{
 await run(require('fs').readFileSync(__dirname+'/mirror.plan','utf8'));
 await require('./fight.cjs')({step,get});
 await pic('end')
};
