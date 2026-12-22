// Sound and motion settings apply immediately. The title's save tools use
// their own list of game keys, separate from these preferences.
window.Studio=(()=>{
  'use strict';
  const $=id=>document.getElementById(id);
  const panel=$('studio'),pref='megaRan.studio.v1',os=matchMedia('(prefers-reduced-motion: reduce)');
  let values={},muted=false;
  try{values=JSON.parse(localStorage.getItem(pref))||{}}catch{}
  for(const [key,normal] of [['music',65],['effects',68]]){
    const n=values[key];
    $(key).value=values[key]=Number.isInteger(n)&&n>=0&&n<=100?n:normal;
    $(key+'Value').value=values[key]+'%';
  }
  if(!['auto','on','off'].includes(values.motion))values.motion='auto';
  $('motion').value=values.motion;
  const motion={get matches(){return values.motion==='auto'?os.matches:values.motion==='on'}};
  function apply(){
    if(!window.ig?.music)return;
    ig.music.volume=muted?0:values.music/100;
    ig.soundManager.volume=muted?0:values.effects/100;
  }
  function mute(){
    muted=!muted;apply();
    $('mute').textContent=muted?'Sound on':'Mute';
    $('mute').blur();
  }
  $('mute').onclick=mute;
  for(const key of ['music','effects','motion']){
    $(key).oninput=()=>{
      values[key]=key==='motion'?$(key).value:+$(key).value;
      if(key!=='motion'){
        $(key+'Value').value=values[key]+'%';
        if(muted)mute();
      }
      apply();
      try{localStorage.setItem(pref,JSON.stringify(values))}catch{$('settingNote').textContent='Settings last for this session.'}
    };
  }
  $('effects').onchange=()=>ig.game.selectSFX?.play();
  function open(){
    const g=window.ig?.game;
    if(!g||panel.open)return;
    if(!(g instanceof StartScreen)&&!g.over&&!g.paused&&g.gameState){
      if(g.clearAt||g.levelup?.displayed||g.displayLibrary)return;
      if(g.rhyme)RhymeLab.pause(g);
      else if(g.finale)Finale.pause(g);
      else if(g.mixtape)Mixtape.pause(g);
      else Encore.pause(g);
    }
    ig.input.actions={};ig.input.locks={};ig.input.presses={};ig.input.delayedKeyup={};
    Soundcheck.prepare(g instanceof StartScreen);SaveCase.reset();
    panel.showModal();
  }
  $('studioButton').onclick=open;
  panel.addEventListener('close',()=>{if(panel.contains(document.activeElement))document.activeElement.blur();$('studioButton').blur()});
  for(const event of ['keydown','keyup'])addEventListener(event,e=>{
    if(panel.open){
      e.stopImmediatePropagation();
      if(event==='keydown'&&e.key==='Escape'){e.preventDefault();panel.close()}
    }else if(event==='keydown'&&e.key===','&&!e.repeat&&!e.metaKey&&!e.ctrlKey){
      e.preventDefault();open();
    }
  },true);
  return {apply,motion,get open(){return panel.open}};
})();
