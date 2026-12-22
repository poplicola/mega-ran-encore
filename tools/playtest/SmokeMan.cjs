module.exports=async ({run,go,step,to,land,jump,pic,get})=>{
 if(!process.env.GOLD){
 await run('gr:130 Jr gr:425 Jr gr:472 Jr gr:610 Jr gr:875');
 await to('f','y>=390 && s','second');
 await run('gl:747 f:75 gl:686 Jl:0:plat1 lfj:24 fj:12 L:plat2 Jl:25 gl:357 Jl  gl:148 f:190 gl:110 f:110:shaft gr:180 f:42 gr:225 Jr:0:third');
 await run('Jr Jr gr:382 Jr:24:thirdtop gr:710 Jr gr:788 f:45 gr:895 f:90:fourth gl:854 Jl');
 await run('gl:756 Jl:0:pipe Jl:0:ledge gl:645 Jl:0:top gl:490 L:cross');
 await run('gl:394 Jl:0:fourthgear gl:318 Jl:5:tosser');
 await run('gl:164 Jl gl:40 f:84:fifth');
 }
 await run('gr:61 Jr:0:spike1 f:45');
 await run('Jr:23:spike2 gr:415 f:53 gr:430');
 if(process.env.GOLD){
   await step('f',35);
   await step('fj',17);
   await to('rf','x>=452');
 }else await to('rfj','x>=452');
 await run('f:79:spike3');
 await run('fj:14 f:47 gr:469 Jr:0:spike4 Jr:0:spike5');
 await to('rfj','x>=714');
 await run('f:30:spike6');
 await run('gr:729 Jr:0:spike7 gr:870 f:83:sixth gl:878');
 const mark=process.env.GOLD?1880:3454;
 if(get().frame<mark)await step('f',mark-get().frame);
 await run('gl:853 Jl:0:spike8');
 await run('Jl:22:spike9 gl:484 Jl:0:steam5 gl:265 lfj:8 lf:31:spike10 gl:38 f:88:seventh');
 await run('gr:86 Jr gr:246 Jr gr:482 Jr gr:594 Jr gr:850 f:76:eighth gl:311 Jl gl:46 f:85:ninth');
 await run('gr:68 Jr:28:finalpipe f:46:finalhill gr:266 f:36:door Jr:0:gate gr:570');
 await run('gr:671:boss');
 await require('./fight.cjs')({step,get});
};
