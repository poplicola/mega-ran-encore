const {chromium}=require('playwright'),fs=require('fs');
async function capture(page){
await page.evaluate(()=>{
  const a=ig.soundManager.audioContext,dest=a.createMediaStreamDestination();
  const stream=ig.system.canvas.captureStream(60);
  stream.addTrack(dest.stream.getAudioTracks()[0]);
  const music=a.createMediaElementSource(ig.music.currentTrack);music.connect(dest);
  for(let clip of Object.values(ig.soundManager.clips))if(clip.gain)clip.gain.connect(dest);
  window.parts=[];let rec=window.rec=new MediaRecorder(stream,{mimeType:'video/webm;codecs=vp9,opus',videoBitsPerSecond:6500000});rec.ondataavailable=e=>parts.push(e.data);rec.start();
})
}
async function save(page,file){
let data=await page.evaluate(()=>new Promise(done=>{rec.onstop=async()=>{let r=new FileReader;r.onload=()=>done(r.result.split(',')[1]);r.readAsDataURL(new Blob(parts))};rec.stop()}))
fs.writeFileSync(file+'.webm',Buffer.from(data,'base64'));
}
module.exports={capture,save};
