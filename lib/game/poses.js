// Keep the original tiles numbered 0–19 so earlier recordings still play.
// New key poses use the original face and colors on a 32 by 40 pixel grid.
// Points are the crown, belt, rear knee/ankle, front knee/ankle,
// rear elbow/fist, front elbow/fist. The front arm also has a firing take.
window.RanPoses=(()=>{
 const shapes=[
  [19,8,12,27, 7,31,4,36, 21,25,18,30, 8,20,3,24, 23,21,25,15], // launch
  [16,4,12,23, 9,29,5,34, 22,23,20,28, 6,18,4,23, 21,12,22,4], // rise
  [17,7,13,25, 8,25,4,23, 22,22,23,27, 6,16,3,10, 23,16,28,12], // hang
  [17,7,12,25, 6,26,4,22, 20,28,24,35, 7,17,3,16, 22,20,27,23], // descent
  [17,10,13,28, 9,31,5,29, 21,31,20,36, 7,19,3,15, 21,24,26,24], // brace
  [17,16,13,33, 6,32,6,37, 21,32,19,37, 7,32,10,36, 23,30,26,33], // contact
  [16,13,13,31, 7,33,6,37, 20,32,18,37, 7,28,10,32, 22,27,24,29], // settle
  [18,14,12,31, 7,32,4,36, 19,31,17,37, 8,27,4,31, 22,27,26,23], // dash windup
  [22,14,11,32, 8,32,4,34, 19,31,18,36, 9,23,3,21, 22,27,28,25], // drive
  [14,10,13,27, 9,30,9,36, 17,30,17,36, 6,19,5,13, 21,18,21,13], // needle
  // One stride, sampled by displacement. A tucked back foot passes the
  // supporting knee before each extension. Soles stay on row 39 on contact.
  [17,11,12,29, 8,31,4,32, 20,31,22,36, 7,25,13,26, 23,20,25,17],
  [17,13,13,30, 7,31,4,29, 19,32,16,36, 8,26,12,28, 22,23,25,20],
  [17,11,13,29, 13,31,8,30, 15,34,11,36, 9,27,9,30, 20,25,23,23],
  [17,9,13,27, 19,27,16,33, 10,32,5,35, 6,24,5,28, 22,21,25,17],
  [17,10,13,28, 19,29,22,36, 8,31,4,30, 6,22,4,25, 22,21,26,17],
  [18,13,13,30, 19,32,16,36, 7,31,4,29, 6,25,5,29, 22,24,25,20],
  [17,11,13,29, 14,34,11,36, 13,31,8,30, 8,27,8,30, 21,26,23,25],
  [16,9,12,27, 9,32,5,35, 19,27,16,33, 9,25,13,26, 22,22,25,23],
  [12,13,14,31, 7,32,6,36, 21,32,23,36, 5,24,4,28, 21,22,24,19], // brake
  [18,14,12,30, 8,33,5,36, 20,31,18,36, 7,24,4,28, 22,26,26,23] // push

 ];
 function extend(sheet){
  const image=sheet.image,scale=ig.system.scale;
  if(image.height!==80||!image.data)return;
  const canvas=document.createElement('canvas');
  canvas.width=320*scale;canvas.height=240*scale;
  const view=canvas.getContext('2d');
  view.imageSmoothingEnabled=false;
  view.drawImage(image.data,0,0);
  const stamp=document.createElement('canvas');
  stamp.width=32;stamp.height=40;
  const c=stamp.getContext('2d',{willReadFrequently:true});
  c.imageSmoothingEnabled=false;
  const dark='#050505',skin='#855b02',blue='#3763b2',shoe='#d0bc80',white='#f8f8f8',shirt='#5b5b5b';
  function box(x,y,w,h,col){c.fillStyle=col;c.fillRect(x,y,w,h)}
  function dot(x,y,r,col){
   for(let j=-r;j<=r;j++){
    const a=Math.min(r,Math.floor(Math.sqrt((r+.2)**2-j*j)));
    box(x-a,y+j,2*a+1,1,col);
   }
  }
  function stroke(x,y,u,v,r,col){
   const n=Math.max(1,Math.abs(x-u),Math.abs(y-v));
   for(let i=0;i<=n;i++)dot(Math.round(x+(u-x)*i/n),Math.round(y+(v-y)*i/n),r,col);
  }
  function arm(x,y,a,b,u,v,fire){
   if(fire){a=24;b=y;u=28;v=y}
   for(const border of [1,0]){
    const col=border?dark:skin;
    stroke(x,y,a,b,2+border,col);
    stroke(a,b,u,v,2+border,col);
    dot(u,v,2+border,col);
    if(fire)box(u-1-border,v-3-border,3+2*border,7+2*border,col);
   }
   stroke(x,y,x+(a>x?1:-1),y,2,shirt);
   // A knuckle and a bent thumb distinguish the hands from the sleeve.
   if(!fire){
    const sign=u>x?1:-1;
    box(u-sign,v-1,1,2,'#593704');
    box(u,v-2,2,1,'#ae790e');
   }else box(u,v-2,1,5,'#ac7611');
  }
  function leg(x,y,a,b,u,v,dir){
   for(const border of [1,0]){
    const col=border?dark:blue;
    stroke(x,y,a,b,2+border,col);
    stroke(a,b,u,v,2+border,col);
   }
   const l=dir>0?u-2:u-4;
   box(l-1,v,9,4,dark);box(l,v-1,7,4,dark);
   box(u-2,v-2,5,3,shoe);box(l,v,7,2,shoe);
   box(l,v+1,7,1,white);
  }
  shapes.forEach(([hx,hy,x,y,k1,k2,f1,f2,k3,k4,f3,f4,a,b,u,v,d,e,w,z],i)=>{
   for(let fire=0;fire<2;fire++){
    c.clearRect(0,0,32,40);
    const chest=Math.round((x+hx)/2),sy=hy+11;
    leg(x+2,y,k3,k4,f3,f4,1);
    leg(x-2,y,k1,k2,f1,f2,i===0||i===1||i===8?-1:1);
    arm(chest+4,sy,d,e,w,z,fire);
    stroke(chest,sy+1,x,y-4,5,dark);
    stroke(chest,sy+1,x,y-4,4,shirt);
    box(x-2,y-3,6,2,shirt);
    arm(chest-4,sy,a,b,u,v,false);
    for(const [j,col] of ['#ec162c','#ffe839','#36bd70'].entries())box(chest-2,sy+3+j,6,1,col);
    // Copy the hair, glasses, eyes and mouth one scanline at a time.
    const spans=[[11,6],[10,8],[9,10],[9,10],[9,11],[8,12],[8,13],[8,12],[9,11],[10,10],[11,8],[12,7],[12,7],[13,5]];
    spans.forEach(([l,width],j)=>{
     c.drawImage(image.data,(288+l)*scale,(4+j)*scale,width*scale,scale,hx+l-14,hy+j,width,1);
    });
    view.drawImage(stamp,(i%10)*32*scale,(80+Math.floor(i/10)*80+fire*40)*scale,32*scale,40*scale);
   }
  });
  image.data=canvas;image.height=240;
 }
 return {extend};
})();
