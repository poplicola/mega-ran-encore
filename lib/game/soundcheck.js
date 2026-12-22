// Eight taps on the 100 BPM title groove. Keep world and hazard simulation
// on the source timeline. Adjust only judgment and the four-pad display.
window.Soundcheck=(()=>{
  'use strict';
  const $=k=>document.getElementById(k);
  const key='megaRan.timing.v1',label=ms=>(ms>0?'+':'')+ms+' ms';
  const range=$('offset'),pads=Array.from($('timingPads').children);
  let active=false,samples=[],last=null,shift=0,proposed=null;
  try{const v=Number(localStorage.getItem(key));if(Number.isInteger(v)&&Math.abs(v)<=180)shift=v}catch{}
  const tell=msg=>{$('tapFeedback').textContent=msg};
  function set(value){
    range.value=value;$('offsetValue').value=label(value);
    $('applyTiming').textContent='Use '+label(value);
  }
  function prepare(title){
    $('testBeat').hidden=!title||ig.game.selecting;
    $('testBeat').textContent='Beat check   /   '+label(shift);
    $('studio').classList.remove('testing');
    active=false;
  }
  function finish(){
    active=false;
    $('studio').classList.remove('testing');
    $('testBeat').textContent='Beat check   /   '+label(shift);
    $('testBeat').focus();
  }
  function reset(){
    samples=[];last=null;proposed=null;
    $('tapCount').textContent='0 / 8';
    set(shift);
    tell('Tap along with the drums eight times. Use Space, Enter or the pad.');
    $('tapBeat').focus();
  }
  function draw(){
    if(!active)return;
    const clock=ig.music.currentTrack;
    if(clock){
      const pulse=Encore.pulse({},clock.currentTime-Number(range.value)/1000);
      for(let i=0;i<4;i++)pads[i].classList.toggle('hot',i===(pulse.index&3)&&Math.abs(pulse.delta)<.088);
    }
    requestAnimationFrame(draw);
  }
  function hit(){
    if(!active||samples.length===8)return;
    const song=ig.music.currentTrack;
    if(!song||song.paused||!ig.music.volume){tell('Turn music on in Studio first.');return}
    const beat=Encore.pulse({},song.currentTime);
    if(last===beat.index)return;
    last=beat.index;
    const offset=Math.round(beat.delta*1000);
    samples.push(offset);$('tapCount').textContent=samples.length+' / 8';
    tell(Math.abs(offset)<24?'Right on the beat.':Math.abs(offset)+' ms '+(offset>0?'late.':'early.'));
    if(samples.length===8){
      const sorted=[...samples].sort((a,b)=>a-b);
      const n=Math.round((sorted[3]+sorted[4])/2);
      if(sorted[6]-sorted[1]>115||Math.abs(n)>180){
        tell('The taps varied. Try again or adjust the slider by ear.');
      }else{
        proposed=n;
        set(proposed);tell('Try '+label(n)+' to line up your shots with the drums.');
      }
    }
  }
  $('testBeat').onclick=()=>{
    if(!ig.music.currentTrack||ig.music.currentTrack.paused||ig.music.currentTrack!==ig.music.namedTracks.splash)Encore.music('splash');
    active=true;$('studio').classList.add('testing');
    reset();draw();
  };
  $('tapBeat').onpointerdown=e=>{e.preventDefault();hit()};
  $('tapBeat').onclick=e=>{if(e.detail===0)hit()};
  range.oninput=()=>{set(+range.value);tell('Positive values let you tap later. Negative values let you tap earlier.')};
  $('again').onclick=reset;
  $('zero').onclick=()=>set(0);
  $('applyTiming').onclick=()=>{
    shift=Number(range.value);
    try{localStorage.setItem(key,shift)}catch{$('settingNote').textContent='Timing lasts for this session.'}
    finish();
  };
  $('cancelTiming').onclick=finish;
  $('studio').addEventListener('close',()=>{active=false});
  window.addEventListener('keydown',e=>{
    if(!active)return;
    if(e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();finish()}
    else if((e.code==='Space'||e.key==='Enter')&&document.activeElement===$('tapBeat')){
      e.preventDefault();e.stopImmediatePropagation();if(!e.repeat)hit();
    }
  },true);
  return {prepare,get shift(){return shift/1000}};
})();
