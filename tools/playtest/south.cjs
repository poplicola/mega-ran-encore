// Both Encore branches from Stage Select. Real browser key events, fresh
// profiles and fixed 60 Hz steps. No position, item, health or enemy edits.
// PORT=8173 node tools/playtest/south.cjs [new output folder]
// Optional ENGINE=webkit, QUICK=1, CASE=skyline|recovery|lantern|passage.
'use strict';
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const out=path.resolve(process.argv[2]||'south-'+Date.now());
const url=process.env.URL||'http://127.0.0.1:'+(process.env.PORT||8173)+'/';
const engine=process.env.ENGINE==='webkit'?webkit:chromium;
const keys={l:'ArrowLeft',r:'ArrowRight',u:'ArrowUp',o:'ArrowDown',f:'Enter',j:'Space',d:'c',v:'v'};
const ascent='gr:176 Jr gr:423 Jr f:40 gr:571 Jr Jr:17 f:37 gr:873 Jr gr:1086 f:43 Jr gr:1199 Jr gr:1306 Jr Jr:19 f:50 gr:1618 Jr:23 gr:1773 Jr:22 f:42 gr:2020 Jr gr:2265 Jr';
const rooftop='gr:3410 Jr:27 gr:3602 Jr:24 gr:3825 Jr:0:gate';
const laserBoss='gr:4262 -:100:merge gr:4288 Jr gr:4460 Jr rd:10 gr:4680 gr:4879 gr:5111:boss';
const shadowEntry='gr:97:fork gr:204 -:85:fall gr:335:begin';
const drum='Jr:0:drum rj:9 rod:12 r:18:bounce r:22:rise Lr gr:660:gold';
const shadowBoss='gr:922 Jr gr:1080 -:40:room gl:952 f:90 gl:875 f:145:boss';
const plans={skyline:'LaserMan',recovery:'LaserMan',lantern:'ShadowArena',passage:'ShadowArena'};
(async()=>{
    fs.mkdirSync(out,{recursive:true});
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    const events=[],errors=[],passed=[];
    let page,held=[],state,stage,route,frame=0;
    async function pic(tag){
        assert(/^[\w-]+$/.test(tag));
        await page.screenshot({path:path.join(out,route+'-'+tag+'.png')});
    }
    async function input(seq){
        const next=seq==='-'?[]:[...seq].map(k=>keys[k]);
        assert(next.every(Boolean),'Bad key in '+seq);
        for(const k of held)if(!next.includes(k))await page.keyboard.up(k);
        for(const k of next)if(!held.includes(k))await page.keyboard.down(k);
        held=next;
    }
    async function step(seq,limit,until='',tag=''){
        await input(seq);
        const result=await page.evaluate(({limit,until,full})=>{
            let elapsed=0,drawn=false,hit=!until,offscreen=null,contact=null;
            const g=ig.game;
            EncoreControls.poll();
            const test=p=>until==='land'?p.standing&&p.hurtTime<=0:
                until[1]==='<'?p.pos[until[0]]<=Number(until.slice(2)):
                p.pos[until[0]]>=Number(until.slice(2));
            while(elapsed<limit){
                ig.system.tick=ig.Timer.timeScale/60;
                ig.Timer.time+=ig.system.tick;
                g.update();
                elapsed++;
                // Watch the handoff from each new passage into the old map
                // on every frame, even when screenshots are sampled sparsely.
                if(g.player&&g.encoreZone&&!g.player.warping){
                    const {x,y}=g.player.pos;
                    const cut=g.encoreZone==='LaserMan'?x>2432&&x<4352&&y<1307:
                        x>80&&x<970&&y>220&&y<1250;
                    const sx=x-g.screen.x, sy=y-g.screen.y;
                    if(cut&&(sx<0||sx+22>320||sy<0||sy+30>240))offscreen={x,y,sx,sy};
                }
                const collected=g.namedEntities.southSet?.goldAt===ig.Timer.time;
                drawn=full||collected||g.paused||!g.fader?.isFinished||g.introTime>0;
                if(drawn)g.draw();
                if(collected)contact=ig.system.canvas.toDataURL();
                ig.input.clearPressed();
                if(!g.player||g.player._killed)break;
                if(until&&test(g.player)){hit=true;break}
            }
            if(!drawn)g.draw();
            const p=g.player,s=g.gameState,r=g.namedEntities.southSet;
            const saved=JSON.parse(localStorage.getItem('gameState.state')||'{}');
            return {elapsed,hit,offscreen,contact,x:p?.pos.x,y:p?.pos.y,vy:p?.vel.y,standing:p?.standing,
                camera:[g.screen.x,g.screen.y],hp:p?.health,deaths:s.deaths,archive:g.originalArt,
                killed:!p||p._killed,lives:s.lives,points:s.statPoints,level:s.level,
                triggers:r?.flashes?.map(v=>!!v),notes:r?.notes?.size,boost:!!r?.recoveryAt,
                gold:Campaign.hasGold(g),earned:r?.goldAt!=null,saved:saved.goldRecords?.[g.encoreZone],
                gate:saved.bookmark?.gate,splits:Object.keys(g.splits),boss:g.boss?.name,zone:g.track[0]};
        },{limit,until,full:!process.env.QUICK});
        if(result.contact){
            fs.writeFileSync(path.join(out,route+'-contact.png'),Buffer.from(result.contact.split(',')[1],'base64'));
            result.contact=true;
        }
        frame+=result.elapsed;
        state={route,frame,seq,until,tag,...result};events.push(state);
        if(process.env.VERBOSE||tag)console.log(route,frame,seq,until,tag,
            Math.round(state.x),Math.round(state.y),state.standing?'floor':Math.round(state.vy),
            state.hp,state.triggers,state.gold?'GOLD':'');
        if(tag)await pic(tag);
        assert.equal(state.zone,stage);
        assert(!state.killed&&!state.deaths&&state.hp>0,'Player died at '+frame);
        assert.equal(state.offscreen,null,'Camera lost the player at '+frame);
        assert(state.hit,'Missed '+until+' at '+frame);
    }
    // Re-entering with Continue proves the added checkpoints survive a reload.
    async function start(gate){
        await input('-');
        await page.goto(url);
        await page.waitForFunction(()=>window.StartScreen&&ig.game instanceof StartScreen);
        const press=async key=>{await page.keyboard.press(key,{delay:60});await page.waitForTimeout(65)};
        if(gate){
            assert.equal(await page.evaluate(()=>ig.game.bookmark?.gate),gate);
        }else{
            await press('ArrowDown');await press('Space');
            await page.waitForFunction(()=>ig.game.selecting);
            for(let i=1;i<(stage==='LaserMan'?3:4);i++)await press('ArrowDown');
        }
        await page.evaluate(()=>ig.system.stopRunLoop());
        await page.keyboard.down('Enter');
        await page.evaluate(()=>{ig.system.run();ig.system.stopRunLoop()});
        await page.keyboard.up('Enter');
        await step('-',70,'',gate?'resumed':'');
        assert(await page.evaluate(()=>{
            const g=ig.game,key=g.encoreZone,old=g.levels[key]?.layer.find(l=>l.name==='collision');
            if(!g.namedEntities.southSet||g.gameState.has_double_jump||g.gameState.has_wall_buster)return false;
            const [j,i]=key==='LaserMan'?[8,190]:[30,26];
            return !old.data[j][i]&&g.collisionMap.data[j][i]===1;
        }),'The original map must stay untouched and the route needs no books');
        if(gate)assert(state.splits.includes(gate)&&state.standing);
    }
    // "gr" and "gl" run to an X. "Jr:23" jumps, dashes after 23 frames
    // and steers until landing. Other tokens hold the listed keys for N frames.
    async function play(plan,fire=false){
        const shot=fire?'f':'';
        for(const token of plan.trim().split(/\s+/)){
            const [key,n,tag]=token.split(':');
            if(key==='shot')await pic(n);
            else if(key==='gr'||key==='gl')await step(key[1]+shot,400,(key==='gr'?'x>':'x<')+n,tag);
            else if(key[0]==='J'||key[0]==='L'){
                const dir=key.slice(1);
                if(key[0]==='J'){
                    await step(dir+shot+'j',+n||29);
                    if(+n)await step(dir+shot+'d',10);
                }
                await step(dir+shot,160,'land',tag);
            }else await step(key,+n||1,'',tag);
        }
    }
    function checkGold(){
        assert(state.gold&&state.earned&&state.saved,'Gold record must be earned and saved');
        // No points spent. Levelling awards one point per level after the first.
        assert.equal(state.points,state.level);
    }
    async function run(){
        await start();
        if(stage==='LaserMan'){
            await play(ascent,true);
            await play('shot:fork Jr');
            if(route==='skyline'){
                await play('gr:2554 Jr:0:skyline gr:2700 Jr gr:2878:launch rj:27 rd:10:relay Lr');
                await play('gr:3112:approach rj:26 rd:11:double Lr::gold');
                checkGold();
                await play(rooftop);
                assert.deepEqual(state.triggers,[true,true,true,true,true]);
                assert(!state.boost&&state.notes>=8);
                await play('gr:4090 -:53:exit gr:4238:shaft gr:4290 -:48 gl:4130 -:48 gr:4280 -:48 gl:4140 -:48');
            }else{
                // Deliberately walk off the first edge. The service passage
                // has a vertical ring that can still reach the gold record.
                await play('gr:2680 -:55:floor gr:2710 Jr gr:2890 Jr gr:3050 Jr gr:3184:pad',true);
                await play('rj:18 rd:12:launch r:38:rise Lr::recovered gr:3404');
                assert(state.boost);
                checkGold();
                await play(rooftop);
                await start('3936,112');
                assert(state.saved&&state.gold&&state.x>=3900&&state.y===130);
                await play('gr:4188 -:116:plunge');
            }
            await play(laserBoss,true);
            assert(state.splits.includes('4888,1312')&&state.boss==='lasermanboss');
        }else{
            await play(shadowEntry);
            assert.equal(state.gate,'298,432');
            if(route==='lantern'){
                await play(drum);
                checkGold();
                await play('gr:855 -:60:drop gl:710 Jl gl:630 Jl gl:451 lj:8 lod:11 l:32 ld:8 Ll::heal');
                await play('gl:168 -:62:low gr:246 Jr gr:390 rj:9 rod:12 r:25:high rd:8 Lr gr:623:life');
                assert.deepEqual(state.triggers,[true,true,true]);
                assert.equal(state.lives,4);
                assert(state.notes>=8);
                await play('gl:532 -:110:bell gr:770 -:20:door '+shadowBoss);
                assert(state.splits.includes('944,1452')&&state.boss==='shadowfistboss');
            }else{
                await play(drum);
                checkGold();
                await start('298,432');
                assert(state.gold&&state.saved&&state.x>=276&&state.y===450);
                await play('gr:335 Jr rj:9 rod:12 r:40 Lr gr:660');
                assert(state.gold&&state.saved&&!state.earned&&state.points===state.level,
                    'Replaying the first drum must not award another point');
                await play('v:2 -:22:archive');
                assert(state.archive);
                await play('v:2 -:22:restored');
                assert(!state.archive);
                await play('gr:854 -:65 gl:583 -:35:second gl:431 Jl gl:145 -:72 gr:300 -:26:third Jr');
                await play('gr:545 -:80:end gr:929 Jr -:3:warp u:3');
                stage='MegaBase';
                await step('-',180,'','home');
            }
        }
    }
    try{
        for(const [name,zone] of Object.entries(plans)){
            if(process.env.CASE&&name!==process.env.CASE)continue;
            route=name;stage=zone;held=[];frame=0;
            page=await browser.newPage({viewport:{width:960,height:720}});
            page.on('pageerror',e=>{errors.push(e.stack);console.error(e)});
            await run();
            await page.close();
            passed.push(route);
        }
        assert(passed.length,'Unknown CASE');
        assert.deepEqual(errors,[]);
        console.log('PASS',engine.name(),passed.join(', '),out);
    }catch(e){
        console.error(e,state);if(page&&!page.isClosed())await pic('failed');process.exitCode=1;
    }finally{
        fs.writeFileSync(path.join(out,'trace.json'),JSON.stringify({passed,events,errors},null,2));
        await browser.close();
    }
})().catch(e=>{console.error(e);process.exitCode=1});
