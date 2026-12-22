module.exports=async({step,run,go,to,land,jump,pic,get})=>{
 await run('gr:176 Jr gr:423 Jr:0:upper f:40');
 await run('gr:571 Jr:0:high1 Jr:17:high2 f:37 gr:873 Jr:0:high3 gr:1086 f:43 Jr:0:high4 gr:1199 Jr:0:high5 gr:1306 Jr:0:high6 Jr:19:high7 f:50');
 await run('gr:1618 Jr:23:high8 gr:1773 Jr:22:high9 f:42 gr:2020 Jr:0:high10 gr:2265 Jr:0:high11');
 const wait=1185+346-get().frame; if(wait>0)await step('f',wait); await run('gr:2369');
 await to('f','y>=243','dropA');
 await run('gl:2334 f:56:dropB gr:2380 f:53:dropC');
 await land('r','lowA'); await run('gr:2430 Jr:47:midA gr:2688');
 await run('gr:2708 Jr:0:bottomA gr:2876 Jr:25:bottomB');
 await run('gr:3236 f:50 Jr:27:bottomC Jr:0:bottomC2 gr:3501 f:26 Jr:23:bottomD Jr:0:bottomE');
 await run('gr:3720');
 await run('gr:3844 Jr:26:bottomF gr:4013 Jr:30:bottomG');
 await run('gr:4288 Jr:0:walk1 gr:4460 Jr:0:walk2 rd:10 gr:4680');
 await run('gr:4879 gr:5111:boss');
 await require('./fight.cjs')({step,get});
};
