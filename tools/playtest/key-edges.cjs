const {chromium,webkit}=require('playwright');
(async()=>{
 for(let engine of [chromium,webkit]){
  const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
   let p=await b.newPage();
   p.on('pageerror',err=>console.error(err.message));
   await p.goto('http://127.0.0.1:'+(process.env.PORT||8173)+'/');
   await p.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
   await p.evaluate(()=>ig.system.stopRunLoop());
   const frame=()=>p.evaluate(()=>{
     const v=[ig.input.state('start')===true,ig.input.pressed('start')===true];
     ig.input.clearPressed();return v.map(Number).join('');
   });
   await p.keyboard.down('Space');
   const seq=[await frame()];
   await p.keyboard.up('Space');await p.keyboard.down('Space');
   seq.push(await frame(),await frame());
   await p.keyboard.down('Space');seq.push(await frame());
   await p.keyboard.up('Space');seq.push(await frame(),await frame());
   console.log(engine.name(),seq.join(' '));
   if(seq.join(' ')!=='11 11 10 10 10 00')process.exitCode=1;
  }finally{await b.close()}
 }
})();
