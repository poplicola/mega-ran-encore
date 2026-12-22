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
  const buttons={10:0,11:0,12:38,13:40,14:37,15:39,0:32,1:27,2:13,3:76,4:67,5:67,6:66,8:86,7:13,9:80};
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
    title:['↑↓ Choose|Space Select|M Make beats|V Campaign|T First Bell|, Studio','D-pad Choose|A Select|RB Make beats|View Campaign|Y First Bell|Start Studio'],
    select:['↑↓ Stage|←→ Options|V Campaign|Space Play|Esc Back','D-pad Choose|View Campaign|A Play|B Back'],
    room:['↑↓ Track|Space Play|←→ Seek|Enter Art|C Make beats|Esc Back','D-pad Track / Seek|A Play|X Art|RB Make beats|B Back'],
    art:['←→ Picture|Space Play|Enter Close|C Make beats','D-pad Picture|A Play|X Close|RB Make beats'],
    battle:['↑↓ Choose|Enter Fight|Esc Back','D-pad Choose|A Fight|B Back'],
    desk:['←↑↓→ Move|Enter Edit|C Bar|K Kit|E WAV|R Rhyme|F Fight|Esc Back','D-pad Move|X Edit|A Play|RB Bar|View Kit|Start Rhyme|LB Fight|B Back'],
    pause:['↑↓ Choose|Space Select|Esc Back','D-pad Choose|A Select|B Back'],
    books:['↑↓ Choose|Enter Read / Pin|B Close','D-pad Choose|A Read / Pin|LT Close'],
    upgrade:['↑↓ Choose|Enter Upgrade|L Back','D-pad Choose|A Upgrade|Y Back'],
    credits:['←→ Page|Space Play / Pause|Esc Back','D-pad Page|A Play / Pause|B Back'],
    school:['←→ Move|Space Jump|Enter Fire|C Dash|P Menu','D-pad Move|A Jump|X Fire|RB Dash|Start Menu'],
    duet:['←→ Move|Space Jump|Enter Fire|C Dash|F/G Player 2|P Pause','D-pad Move|A Jump|X Fire|RB Dash|A/B Pad 2|Start Pause'],
    beatFight:['←→ Move|Space Jump|Enter Hold to fire|C Dash|P Pause','D-pad Move|A Jump|X Hold to fire|RB Dash|Start Pause'],
    practice:['←→ Move|Space Jump|Enter Answer|C Dash|P Pause','D-pad Move|A Jump|X Answer|RB Dash|Start Pause'],
    campaign:['←→ Move|↑ Use|Space Jump|Enter Fire|C Dash|L Level up|P Pause','D-pad Move / Use|A Jump|X/RT Fire|RB Dash|LT Books|Y Level up|Start Pause'],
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
  // Claim the first pad actually used, even if another controller occupies slot zero.
  // Keep Duet's drummer separate when the lead controller goes away.
  let lead, drummer, previous=new Set(), blocked=new Set(), stick=[0,0];
  const pressed=(pad,id)=>pad?.buttons[id]?.pressed||pad?.buttons[id]?.value>.55;
  const used=pad=>Object.keys(buttons).some(id=>pressed(pad,id))||
    Math.abs(pad.axes[0])>.5||Math.abs(pad.axes[1])>.5;
  function readPad(g){
    let pads=[];
    try{pads=Array.from(navigator.getGamepads?.()||[]).filter(p=>p?.connected)}catch{}
    if(!document.hasFocus())return new Set();
    const bySlot=index=>index==null?null:pads.find(p=>p.index===index);
    let pad=bySlot(lead);
    if(lead!=null&&!pad){
      lead=null;stick=[0,0];previous.clear();
      if(activePad&&g?.gameState&&!g.paused&&!g.over&&!g.clearAt&&!g.displayLibrary&&!g.levelup?.displayed&&!Studio.open){
        if(g.rhyme)RhymeLab.pause(g);
        else if(g.finale)Finale.pause(g);
        else if(g.mixtape)Mixtape.pause(g);
        else Encore.pause(g);
      }
      activePad=false;document.body.classList.remove('pad');
    }
    if(!g?.dj||!bySlot(drummer))drummer=null;
    if(!pad)pad=pads.find(p=>(drummer==null||p.index!==drummer)&&used(p));
    const ids=new Set();
    if(pad){
      lead=pad.index;
      for(const id of Object.keys(buttons))if(pressed(pad,id))ids.add(+id);
      // Use separate engage/release thresholds so menu selections don't chatter.
      for(let i=0;i<2;i++){
        const v=pad.axes[i]||0;
        stick[i]=Math.abs(v)>.5?Math.sign(v):Math.abs(v)<.32?0:stick[i];
        if(stick[i])ids.add(i?(stick[i]<0?12:13):(stick[i]<0?14:15));
      }
      if(ids.size&&!activePad){activePad=true;document.body.classList.add('pad');Encore.unlock()}
    }
    if(g?.dj){
      const second=bySlot(drummer)||pads.find(p=>p.index!==lead&&lead!=null);
      drummer=second?.index;g.dj.pad=!!second;
      if(pressed(second,0))ids.add(20);
      if(pressed(second,1))ids.add(21);
    }
    return ids;
  }
  function poll(){
    if(!window.ig?.input)return;
    const g=ig.game,art=document.getElementById('style');
    guide(g);
    const hide=!g?.artPair||g.paused||g.displayLibrary||g.levelup?.displayed||!!g.clearAt;
    if(art.hidden!==hide)art.hidden=hide;
    const ids=readPad(g);
    const edge=id=>ids.has(id)&&!previous.has(id);
    const title=g instanceof StartScreen&&!g.selecting&&!g.invite;
    if(Studio.open||(title&&edge(9))){
      if(!Studio.open)document.getElementById('studioButton').click();
      else Studio.navigate(edge);
      for(const key of held.keys())set(key,false);
      blocked=new Set(ids);previous=ids;return true;
    }
    const keys=new Set(fingers.values());
    for(const id of blocked)if(!ids.has(id))blocked.delete(id);
    for(const id of ids){
      if(blocked.has(id))continue;
      let key=id===20?70:id===21?71:buttons[id];
      if(title&&id===5)key=77;
      if(g.desk&&id===4)key=70;
      if(g.desk&&id===10)key=72;
      if(g.desk&&id===11)key=69;
      if((g.displayLibrary||g.levelup?.displayed)&&id===0)key=13;
      // Require release before a held shortcut can become a different action.
      if(previous.has(id)&&!held.has(key)&&id<12)continue;
      if(key)keys.add(key);
    }
    previous=ids;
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
      activePad=false;document.body.classList.remove('pad');fingers.set(e.pointerId,+b.dataset.key);b.classList.add('held');poll();
    });
    const release=e=>{fingers.delete(e.pointerId);b.classList.remove('held');poll()};
    for(const event of ['pointerup','lostpointercapture','pointercancel'])b.addEventListener(event,release);
  }
  addEventListener('blur',()=>{fingers.clear();held.clear();touch.querySelectorAll('.held').forEach(b=>b.classList.remove('held'))});
  addEventListener('keydown',()=>{if(activePad){activePad=false;document.body.classList.remove('pad')}});
  return {poll,get pad(){return activePad},get touch(){return !activePad&&matchMedia('(pointer:coarse)').matches}};
})();
