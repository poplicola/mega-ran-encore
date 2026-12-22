module.exports=async({step,get})=>{
 let prev='';for(let n=0;n<320&&get().boss&&!get().clear;n++){
  const {stage,x,y,cd,s,flip,boss,projectiles}=get(),[name,bx,by,hp,action,age,hidden]=boss;
  const dx=bx-x,dir=dx<0?'l':'r';
  let keys='f';
  if(Math.abs(dx)>110||flip!==(dx<0))keys+=dir;
  const close=projectiles.find(j=>j[0]!=='lasermanbossbeam'&&Math.abs(j[1]-x-6)<37&&Math.abs(j[2]-y-14)<24);
  if(stage==='ShadowArena'){
    if(close&&cd<=0)keys=dir+'d';
    else if(action==='smash'&&age>.14&&age<.68)keys=dx>0?'lf':'rf';
    else if(Math.abs(dx)<61&&cd<=0)keys=dir+'d';
    else if(Math.abs(dx)>60&&Math.abs(dx)<99&&action==='fireswarm')keys='fj';
  }else if(hidden){
    const lane=projectiles.find(e=>e[0]==='lasermanbossbeam'&&e[3]<.55);
    if(lane&&Math.abs(lane[1]+7-x-11)<29)keys=x<5240?'r':'l';
  }else if(Math.abs(dx)<46&&cd<=0)keys=dir+'d';
  else if(s&&(action==='fastskate'||action==='dash')&&Math.abs(dx)<94&&age>.3)keys+='j';
  if(keys.includes('d')&&(get().hit>0||get().air&&!s||prev.includes('d')))keys='f'+dir;prev=keys;await step(keys,6);
 }
 await step('',100,'win','win');
 if(!get().clear||!get().doors.every(x=>x))throw Error('Boss clear not recorded');
};
