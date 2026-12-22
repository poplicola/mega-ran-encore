const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),path=require('node:path');
const file=n=>path.resolve(n);
function image(name,data){fs.writeFileSync(file(name+'.png'),Buffer.from(data.split(',')[1],'base64'))}
async function start(){
 const b=process.env.WEBKIT?await webkit.launch():await chromium.launch({channel:'chrome',args:['--autoplay-policy=no-user-gesture-required']});
 try{
 const p=await b.newPage({viewport:{width:1200,height:900}});
 const errors=[];
 p.on('pageerror',e=>{console.warn(e.stack||e.message);errors.push(e.message)});
 p.on('response',r=>{if(r.status()>=400)errors.push([r.status(),r.url()])});
 if(process.env.USE_SAVE){
   const stored=JSON.parse(fs.readFileSync(file(process.env.USE_SAVE+'-saved.json'),'utf8'));
   await p.addInitScript(s=>{
      localStorage.setItem('gameState.state',JSON.stringify(s.profile));
      localStorage.setItem('megaRan.ghost.v1.AfterHours',JSON.stringify(s.ghost));
   },stored);
 }
 await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
 await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen,undefined,{timeout:6500});
 for(const key of ['ArrowDown','Space','ArrowUp','ArrowUp','ArrowUp',...(process.env.GHOST?['ArrowRight']:[]),'Space']){
    await p.keyboard.press(key,{delay:55});await p.waitForTimeout(25);
 }
 await p.waitForFunction(()=>ig.game?.track?.[0]==='AfterHours'&&ig.game?.player,undefined,{timeout:3500});
 return {b,p,errors};
 } catch(e){await b.close();throw e}
}
module.exports={start,file,image};
