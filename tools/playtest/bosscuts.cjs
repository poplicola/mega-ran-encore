const {webkit,chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('fs');
(async()=>{
 const name=process.argv[2],dir=process.argv[3];fs.mkdirSync(dir);
 for(const wk of [false,true]){
  const b=wk?await webkit.launch():await chromium.launch({channel:'chrome'}),prefix=dir+'/'+(wk?'wk':'cr');
  try{
   const p=await b.newPage({hasTouch:wk,viewport:wk?{width:390,height:844}:{width:1280,height:860}}),err=[];
   await p.context().setOffline(true);
   p.on('pageerror',e=>{err.push(e.message);console.log(e.message)});
   const url=process.env.ONLINE||require('node:url').pathToFileURL(name).href;
   if(process.env.ONLINE)await p.context().setOffline(false);
   for(let i=0;i<4;i++){
    await p.goto(url);await p.evaluate(()=>document.fonts.ready);
    await p.locator('button').nth(i).click();
    await p.waitForFunction(()=>document.querySelector('audio').currentTime>.13,null,{timeout:4300});
    await p.screenshot({fullPage:true,path:prefix+i+'.png'});
    const info=await p.evaluate(()=>[document.querySelector('audio').duration,innerWidth,document.body.scrollWidth]);
    assert.equal(info[0],4.8);assert.equal(info[1],info[2]);
    const dl=p.waitForEvent('download',{timeout:4000});await p.click('#save');
    const f=await dl,copy=prefix+i+'.wav';await f.saveAs(copy);
    assert.deepEqual(fs.readFileSync(copy),fs.readFileSync(require('node:path').join(__dirname,'../records/'+(i+1)+'.wav')));
    await p.click('#fight');
    await p.waitForFunction(()=>window.StartScreen&&ig.game?.invite,null,{timeout:18000});
    const data=await p.evaluate(()=>[ig.game.invite.index,ig.game.invite.score,ig.game.invite.beat.slice(256)]);
    assert.deepEqual(data,[i+1,i===1?8:6,'Gf']);console.log(prefix,...data);
    await p.waitForTimeout(200);await p.screenshot({path:prefix+'arena'+i+'.png'});
    if(!process.env.FAST){
      await p.keyboard.press('Space',{delay:86});await p.waitForFunction(()=>ig.game?.cadence?.bar===0,null,{timeout:6000});
      assert.equal(await p.evaluate(()=>ig.game.practice.index),i+1);
    }
   }
   assert.deepEqual(err,[]);
  }finally{await b.close()}
 }
})().catch(e=>{console.log(e);process.exitCode=1})
