module.exports=async ({run,step,pic,get})=>{
 await run(require('fs').readFileSync(__dirname+'/shadow.plan','utf8'));
 let prev='',punches=0,parry=-10,attack=0;
 for(let i=0;i<650&&get().boss&&!get().clear;i++){
  const {frame,x,y,h:hp,cd,flip:face,hit:hurt,boss,projectiles}=get(),[name,bx,by,h,action,t]=boss;
  const now=frame/60,missiles=projectiles.map(m=>[m[1],m[2]]);
   let dx=bx-x,gap=Math.abs(dx),dir=dx<0?'l':'r',away=dx<0?'r':'l',out='f';
   let melee=action==='dash'||action==='smash';
   if(action!==prev){if(melee)punches++;attack++}
   let missile=missiles.find(([mx,my])=>Math.abs(my-y-12)<20&&Math.abs(mx-x-10)<37);
   if(gap>106||face!==(dx<0))out+=dir;
   if(melee){
    const jump=action==='dash'?.34:.26;
    if(punches%3===1&&t>=jump&&t<jump+.61)out='jf';
    else if(punches%3===2&&t>=jump+.16&&t<jump+.31&&cd<=0)out=away+'d';
    else if(t<1.04)out='f';
   }else if(action==='firehoming'&&punches===0){
    out='f';
   }else if(action==='fireswarm'){
    if(t>.08&&t<.78)out='jf';
    if(t>=.96&&t<1.42&&now-parry>.85)out='';
    if(missile&&cd<=0&&gap>68&&now-parry>.85){out=dir+'d';parry=now}
    else if(gap<68&&now-parry<.65)out=away;
   }else if(action==='firehoming'){
    if(t>.57&&t<1.06)out+='j';
   }else if(action==='walk'&&gap<71)out=away;
   if(hurt>0)out='';

  prev=action;await step(out,3)
 }
 await step('',86,'','win');
 if(!get().clear)throw Error('Boss clear missing');
 await pic('end')
};
