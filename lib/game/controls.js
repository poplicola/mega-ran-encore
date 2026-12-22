// Normalize held touch and controller buttons into the existing Impact bindings.
window.EncoreControls=(()=>{
  const canvas=document.querySelector('#canvas');
  const touch=document.querySelector('#touch');
  const beatHelp=document.createElement('section');
  beatHelp.id='beatHelp';
  beatHelp.innerHTML='<strong>MAKE YOUR FIRST BEAT</strong><p>Each row is a sound. The loop plays A, then B. Tap a name to hear it. Tap a square to turn a sound on or off.</p><div><button data-action="kit">Change sounds</button><button data-action="undo">Undo</button><button data-action="export">Save WAV</button></div><button data-action="battle">Fight a boss to this beat →</button>';
  touch.after(beatHelp);
  beatHelp.addEventListener('click',event=>{
    const action=event.target.dataset.action,g=window.ig?.game;
    if(!action||!g?.desk||g.desk.battle)return;
    event.target.blur();Plant.action(g,action);
  });
  const fingers=new Map(),held=new Map();
  const layouts={main:[297,29,5],stages:[105,44,6],pause:[235,44,3]};
  const buttons={12:38,13:40,14:37,15:39,0:32,1:27,2:13,3:76,4:67,5:67,6:66,8:86,7:13,9:80};
  let activePad=false;
  function set(key,down){
    const input=window.ig?.input;
    if(!input)return;
    if(down){
      const a=input.bindings[key];
      if(!a||held.has(key))return;
      held.set(key,a);
      delete input.delayedKeyup[a];
      input.actions[a]=true;input.presses[a]=true;input.locks[a]=true;
    }else{
      const a=held.get(key);held.delete(key);
      if(a && !Array.from(held.values()).includes(a)) input.delayedKeyup[a]=true;
    }
  }
  // Keep the strip tied to the actions in the visible mode. Rebuild it
  // only on a mode change, never in the middle of an ordinary frame.
  const keyboard=document.querySelector('.keyboardOnly'),controller=document.querySelector('.padOnly');
  const defaults=[keyboard.innerHTML,controller.innerHTML];
  const guides={
    invite:['Space Play challenge|Esc Title','A Play challenge|B Title'],
    title:['↑↓ Choose|Space Select|M Make beats|V Campaign|T First Bell|, Studio','D-pad Choose|A Select|RB Make beats|View Campaign|Y First Bell'],
    select:['↑↓ Stage|←→ Options|V Campaign|Space Play|Esc Back','D-pad Choose|View Campaign|A Play|B Back'],
    room:['↑↓ Track|Space Play|←→ Seek|Enter Art|C Make beats|Esc Back','D-pad Track / Seek|A Play|X Art|RB Make beats|B Back'],
    art:['←→ Picture|Space Play|Enter Close|C Make beats','D-pad Picture|A Play|X Close|RB Make beats'],
    battle:['↑↓ Choose|Enter Fight|Esc Back','D-pad Choose|A Fight|B Back'],
    desk:['←↑↓→ Move|Enter Edit|C Bar|K Kit|E WAV|R Rhyme|F Fight|Esc Back','D-pad Move|X Edit|A Play|RB Bar|View Kit|Start Rhyme|LB Fight|B Back'],
    pause:['↑↓ Choose|Space Select|Esc Back','D-pad Choose|A Select|B Back'],
    books:['↑↓ Choose|Enter Read / Pin|B Close','D-pad Choose|X Read / Pin|LT Close'],
    upgrade:['↑↓ Choose|Enter Upgrade|L Back','D-pad Choose|X Upgrade|Y Back'],
    credits:['←→ Page|Space Play / Pause|Esc Back','D-pad Page|A Play / Pause|B Back'],
    school:['←→ Move|Space Jump|Enter Fire|C Dash|P Menu','D-pad Move|A Jump|X Fire|RB Dash|Start Menu'],
    duet:['←→ Move|Space Jump|Enter Fire|C Dash|F/G Player 2|P Pause','D-pad Move|A Jump|X Fire|RB Dash|A/B Pad 2|Start Pause'],
    beatFight:['←→ Move|Space Jump|Enter Hold to fire|C Dash|P Pause','D-pad Move|A Jump|X Hold to fire|RB Dash|Start Pause'],
    practice:['←→ Move|Space Jump|Enter Answer|C Dash|P Pause','D-pad Move|A Jump|X Answer|RB Dash|Start Pause'],
    stage:['←→ Move|Space Jump|Enter Fire|C Dash|P Pause','D-pad Move|A Jump|X Fire|RB Dash|Start Pause'],
    train:['←→ Run|Space Jump|C Dash|↑ Express|P Pause','D-pad Run|A Jump|RB Dash|↑ Express|Start Pause']
  };
  let currentGuide;
  function guide(g){
    if(!g||!window.StartScreen)return;
    const name=g instanceof StartScreen?g.invite?'invite':g.selecting?'select':'title':
      g.room?g.desk?.battle?'battle':g.desk?'desk':g.gallery?'art':'room':
      g.displayLibrary?'books':g.levelup?.displayed?'upgrade':g.paused?'pause':
      g instanceof Credits?'credits':g.practice?.beat?'beatFight':g.practice?'practice':g.school?'school':g.dj?'duet':g.rush||g.mixtape?'stage':
      g.track?.[0]==='AfterHours'?'train':'campaign';
    if(name===currentGuide)return;
    currentGuide=name;
    if(name==='desk')beatHelp.querySelector('[data-action="battle"]').hidden=Campaign.classic;
    document.body.classList.toggle('makingBeat',name==='desk'||name==='battle');
    document.body.classList.toggle('beatPicker',name==='battle');
    [keyboard,controller].forEach((el,index)=>{
      const line=guides[name]?.[index];
      if(!line){el.innerHTML=defaults[index];return}
      el.replaceChildren(...line.split('|').map(entry=>{
        const item=document.createElement('span'),key=document.createElement('kbd');
        const i=entry.indexOf(' ');key.textContent=entry.slice(0,i);
        item.append(key,entry.slice(i+1));return item;
      }));
    });
  }
  function poll(){
    if(!window.ig?.input)return;
    const g=ig.game,art=document.getElementById('style');
    guide(g);
    const hide=!g?.artPair||g.paused||g.displayLibrary||g.levelup?.displayed||!!g.clearAt;
    if(art.hidden!==hide)art.hidden=hide;
    const keys=new Set(fingers.values());
    let pad;
    try{if(document.hasFocus())pad=Array.from(navigator.getGamepads?.()||[]).find(p=>p?.connected)}catch{}
    if(g?.dj){
      const second=pad&&Array.from(navigator.getGamepads()).find(p=>p?.connected&&p.index!==pad.index);
      g.dj.pad=!!second;
      if(second?.buttons[0]?.pressed)keys.add(70);
      if(second?.buttons[1]?.pressed)keys.add(71);
    }
    if(pad){
      for(const [id,key] of Object.entries(buttons))if(pad.buttons[id]?.pressed)keys.add(g instanceof StartScreen&&!g.selecting&&id==='5'?77:g.desk&&id==='4'?70:key);
      const [x,y]=pad.axes;
      if(x<-.48)keys.add(37); if(x>.48)keys.add(39);
      if(y<-.48)keys.add(38); if(y>.48)keys.add(40);
      if(keys.size&&!activePad){activePad=true;document.body.classList.add('pad');Encore.unlock()}
    }else if(activePad){activePad=false;document.body.classList.remove('pad')}
    for(const key of held.keys())if(!keys.has(key))set(key,false);
    for(const key of keys)set(key,true);
  }
  function tap(key){set(key,true);set(key,false)}
  function target(e){
    const g=window.ig?.game;
    if(!g||!window.StartScreen)return;
    const r=canvas.getBoundingClientRect(),x=(e.clientX-r.left)*640/r.width,y=(e.clientY-r.top)*480/r.height;
    if(g.dj&&!g.paused&&y<112)return ()=>tap(x<318?70:71);
    if(g.displayLibrary){
      if(y>380)return ()=>tap(27);
      const i=Math.floor((y-122)/42);
      if(x>244&&x<614&&i>=0&&i<Shelf.count(g))return ()=>{g.library.currentBook=i;tap(13)};
    }
    if(!g.practice&&!g.school&&g.paused&&g.gameState?.books&&y>=50&&y<110&&x>100&&x<530&&!g.rush&&!g.win&&!g.mixtape)return ()=>tap(66);
    if(g.levelup?.displayed){
      const i=Math.floor((y-142)/49);
      if(i>=0&&i<4&&x>112&&x<531)return ()=>{g.levelup.selected=i;tap(13)};
      if(y>385)return ()=>tap(27);
    }
    if(g.rhyme)return ()=>RhymeLab.tap(g,x,y);
    if(g.finale)return ()=>Finale.tap(g,x,y);
    if(g.room){
      const a=SoundRoom.tap(g,x,y);
      return typeof a==='function'?a:a?()=>tap({back:27,toggle:32,flip:13,left:37,right:39}[a]):null;
    }
    if(g instanceof StartScreen){
      if(g.invite)return y>385?()=>tap(x>415?27:32):null;
      if(g.selecting&&!Campaign.classic&&g.choice>=1&&g.choice<=4&&x<279&&y>=378&&y<442)return ()=>tap(67);
      if(g.selecting&&y<=48&&x>=285)return ()=>tap(86);
      if(!g.selecting&&(g.choice===1||g.choice===0&&!g.bookmark)&&x>307&&y>350&&y<440)return ()=>tap(86);
      if(!g.selecting&&y>=444&&x<180)return ()=>tap(77);
      if(!g.selecting&&y>=440&&x>370)return ()=>tap(76);
      if(!g.selecting&&g.choice===0&&g.bookmark&&x>300&&y>345&&y<440)return ()=>tap(39);
      if(!g.selecting&&g.choice===2&&Mixtape.tracks?.length>1&&x>307&&y>350&&y<440)return ()=>tap(39);
      if(g.selecting&&x>275&&y>305&&y<364&&g.choice>0&&g.choice<=(window.LevelAfterHours?7:5))return ()=>tap(39);
      if(g.selecting&&y>=440&&x>440)return ()=>tap(27);
      if(y>=440&&x>=(g.selecting?235:178))return ()=>tap(32);
      const [top,h,n]=g.selecting?(window.LevelAfterHours?[106,33,8]:layouts.stages):g.concert?[297,24,6]:layouts.main;
      let i=Math.floor((y-top)/h);
      if(x<260&&i>=0&&i<n)return ()=>{g.choice=i;tap(32)};
    }else if(g.paused&&g.mixtape){
      let i=Math.floor((y-235)/44);
      if(i>=0&&i<(g.finished?2:3)+(Mixtape.tracks?.length>1?1:0)&&x>97&&x<504)return ()=>{g.cursor=i;tap(32)};
    }else if((g.paused&&!g.mixtape)||g instanceof GameOverScreen){
      if(g.win&&g.practice?.beat&&x>94&&x<548&&y>423)return ()=>BeatMatch.save(g.practice);
      if(g.paused&&Samples.allowed(g)&&y>=185&&y<235&&x>95&&x<520)return ()=>tap(x<307?37:39);
      const [top,h,n]=layouts.pause,i=Math.floor((y-top)/h);
      if(i>=0&&i<n&&x>97&&x<504)return ()=>{g.menuIndex=i;tap(32)};
    }else if(g instanceof Credits)return ()=>tap(y>438&&x>483?27:y>438&&x>190?32:x<250?37:39);

  }
  canvas.addEventListener('pointermove',e=>{canvas.style.cursor=target(e)?'pointer':'default'});
  canvas.addEventListener('pointerdown',e=>{if(e.button===0)target(e)?.()});
  for(const b of touch.querySelectorAll('button')){
    b.addEventListener('pointerdown',e=>{
      e.preventDefault();b.setPointerCapture(e.pointerId);
      fingers.set(e.pointerId,+b.dataset.key);b.classList.add('held');poll();
    });
    const release=e=>{fingers.delete(e.pointerId);b.classList.remove('held');poll()};
    for(const event of ['pointerup','lostpointercapture','pointercancel'])b.addEventListener(event,release);
  }
  addEventListener('blur',()=>{fingers.clear();held.clear();touch.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))});
  addEventListener('keydown',()=>{if(activePad){activePad=false;document.body.classList.remove('pad')}});
  return {poll,get pad(){return activePad},get touch(){return matchMedia('(pointer:coarse)').matches}};
})();
