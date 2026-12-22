ig.module('game.entities.AfterHoursRoute')
.requires('impact.entity', 'game.entities.projectile')
.defines(function(){
    'use strict';

    const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));

    // Course state belongs to a single run. A missed jump costs time, not a
    // campaign life. The gold records already collected stay in the sleeve.
    window.EntityAfterHoursRoute = ig.Entity.extend({
        name:'afterHours', zIndex:160, gravityFactor:0,
        section:1, distance:0, records:0, misses:0, finished:false,
        beats:0, checkpoint:0, express:null, expressWins:0,

        ready:function(){
            this.parts=ig.game.getEntitiesByType(EntityAfterHoursPart);
            this.boundaries=[];
            this.effects=[];
            this.tones={};
            this.grind=null;
            this.thrust=0;
            this.strike=0;
            this.expressOpen=!!ig.game.gameState.clears.AfterHours;
            this.completedLines=new Set();
            for(let i=1;i<this.cars.length;i++) {
                const car=this.cars[i],prev=this.cars[i-1];
                if(car.section!==prev.section) this.boundaries.push((prev.x+prev.width+car.x)/2);
            }
            this.total=this.parts.filter(p=>p.kind==='record').length;
        },

        effect:function(kind,x,y,span){
            const beat=Math.abs(this.beats-Math.round(this.beats))<.18;
            this.effects.push({kind,x,y,age:0,beat,span,life:kind==='land' ? .34 : .56});
        },

        // Original pitched percussion. Reuse the game item volume channel,
        // including its mute control. Cache the short envelopes locally.
        sound:function(kind){
            const m=ig.soundManager,ctx=m.audioContext,item=ig.game.gameItem;
            const bus=m.clips[item.path];
            if(!ig.Sound.enabled||!bus?.gain||!m.volume||ctx?.state!=='running')return;
            if(!this.tones[kind]){
                const [notes,volume,slide]={
                    release:[[440,220],.075,-1.5],warn:[[880,880],.045,0],
                    launch:[[293.66,440,587.33],.115,1],
                    record:[[587.33,880,1174.66],.095,0],
                    rail:[[146.83,440],.09,-.4],
                    slide:[[220,293.66,440,587.33],.09,.84],
                    crash:[[146.83,73.42,55],.26,-1.8]
                }[kind];
                const rate=ctx.sampleRate,step=15/Encore.pulse(ig.game).bpm;
                const buffer=ctx.createBuffer(1,Math.ceil(rate*((notes.length-1)*step+.24)),rate);
                const data=buffer.getChannelData(0);
                for(let n=0;n<notes.length;n++){
                    const start=Math.round(n*step*rate),hz=notes[n];
                    for(let i=0;i<rate*.24;i++){
                        const t=i/rate,amp=volume*Math.min(t*600,1)*Math.pow(1-t/.24,4);
                        const a=2*Math.PI*hz*t*(1+slide*t);
                        data[start+i]+=amp*(Math.sin(a)+.28*Math.sin(a*2)+.13*Math.sin(3*a));
                    }
                }
                if(kind==='crash'||kind==='slide'){
                    // A short snare transient breaks up the pitch of the
                    // speaker hit. Lower, filtered hiss follows the wheels.
                    let state=377,lp=0;
                    for(let i=0;i<data.length;i++){
                        state=(Math.imul(1664525,state)+1013904223)>>>0;
                        const t=i/rate,n=state/2147483648-1;
                        lp+=.27*(n-lp);
                        data[i]+=kind==='crash'?lp*.7*Math.exp(-t*19):
                            (n-lp)*.042*(1-i/data.length)*Math.min(1,t*110);
                    }
                }
                this.tones[kind]=buffer;
            }
            bus.volume=m.volume*item.volume;
            const source=ctx.createBufferSource();
            source.buffer=this.tones[kind];
            source.connect(bus.gain);
            // Keep input response immediate except when the next sixteenth
            // is close enough to catch without delaying the cue by three frames.
            const tick=15/Encore.pulse(ig.game).bpm;
            const ahead=(1-(this.beats*4)%1)*tick;
            source.start(ctx.currentTime+(ahead<.045?ahead:0));
        },

        launch:function(p,x,y,power){
            p.dashTime=p.jumpCount=p.grace=p.jumpBuffer=0;
            p.dashTrail=[];
            p.airDashUsed=p.canCutJump=p.standing=false;
            p.last_action_jump=true;
            p.vel.y=-power;
            p.doubleJumpSFX.play();
            this.wasGrounded=false;
            this.effect('launch',x,y);
            this.sound('launch');
            EncoreFeel.jump(p,true);
        },

        updateExpress:function(g,p){
            if(!this.expressOpen||p.warping||this.finished)return;
            let x=p.pos.x+p.size.x/2;
            if(!this.express){
                if(!p.standing||!ig.input.state('right')||!ig.input.state('up'))return;
                const line=this.expressLines.find(s=>x>=s.start&&x<=s.start+32);
                if(!line)return;
                this.express=line;
                this.launch(p,x,line.y,282);
            }
            const line=this.express;
            // This electric conveyor supplies extra horizontal motion through
            // the same collision map. Braking and jumping stay in the player's hands.
            if(ig.input.state('right')&&p.vel.x>0&&p.dashTime<=0){
                p.pos.x=g.collisionMap.trace(p.pos.x,p.pos.y,62*ig.system.tick,0,p.size.x,p.size.y).pos.x;
                x=p.pos.x+p.size.x/2;
            }
            const feet=p.pos.y+p.size.y;
            if(p.vel.y>=0){
                const rail=line.pads.find(d=>x>d.x-8&&x<d.x+d.width+8&&
                    p.last.y+p.size.y<=d.y+.01&&feet>=d.y);
                if(rail){
                    p.pos.y=rail.y-p.size.y;
                    p.vel.y=0;
                    p.standing=true;
                    return rail;
                }
            }
            if(x>=line.end&&feet<=147){
                if(!this.completedLines.has(line.start)){
                    this.completedLines.add(line.start);
                    this.expressWins++;
                    EncoreFeel.pickup(p,'EXPRESS '+this.expressWins+'/3');
                    this.sound('record');
                }
                this.express=null;
            } else if(p.standing||feet>152&&p.vel.y>=0||x<line.start-12)this.express=null;
        },

        railY:function(d,x){
            const t=clamp((x-d.from)/(d.to-d.from),0,1);
            return d.y+(d.landing-d.y)*t*t*(3-2*t);
        },

        // Catch a downward crossing, including a jump onto the cable.
        // Players can brake or jump off. Holding right carries them through
        // a smooth acceleration, measured in beats between launch and exit.
        updateRails:function(g,p,bpm){
            if(p.warping||this.finished||this.express)return;
            const mid=p.size.x/2,dt=ig.system.tick;
            const right=ig.input.state('right')&&!ig.input.state('left');
            let x=p.pos.x+mid;
            if(this.thrust){
                if(p.standing||p.vel.x<=0||!right)this.thrust=0;
                else if(p.dashTime<=0){
                    p.pos.x=g.collisionMap.trace(p.pos.x,p.pos.y,this.thrust*dt,0,p.size.x,p.size.y).pos.x;
                    x=p.pos.x+mid;
                }
            }
            if(!this.grind&&p.vel.y>=0){
                const d=this.rails.find(r=>x>=r.start&&x<r.end&&
                    p.last.y+p.size.y<=this.railY(r,p.last.x+mid)+1&&
                    p.pos.y+p.size.y>=this.railY(r,x)-1);
                if(d){
                    this.grind=d;
                    this.thrust=0;
                    this.effect('grind',x,this.railY(d,x));
                    this.sound('slide');
                }
            }
            const d=this.grind;
            if(!d)return;
            if(p.vel.y<0||x<d.start||x>d.end+16){
                this.grind=null;
                return;
            }
            if(right){
                const speed=(d.end-d.start)*bpm/(60*d.beats);
                const t=clamp((x-d.start)/(d.end-d.start),0,1);
                x=Math.max(x,p.last.x+mid+speed*(.79+.45*t)*dt);
            }
            x=Math.min(x,d.end);
            p.pos.x=x-mid;
            p.pos.y=this.railY(d,x)-p.size.y;
            p.vel.y=0;
            p.standing=true;
            if(right){
                const pose=this.strike>0?28:d.y>d.landing?48:27;
                p.currentAnim=p.anims['pose'+(pose+(p.firePose>0?10:0))];
                p.currentAnim.flip.x=false;
            }
            if(x>=d.end){
                this.grind=null;
                if(d.index===30){
                    this.launch(p,x,d.landing,270);
                    this.thrust=36;
                }
            }
        },

        retry:function(p){
            const g=ig.game;
            this.misses++;
            this.strike=0;
            for(const e of this.parts)if(e.kind==='woofer'&&e.pos.x>this.checkpoint)e.broken=false;
            this.grind=null;
            this.thrust=0;
            this.express=null;
            this.wasGrounded=false;
            p.deathSFX.play();
            EncoreFeel.hurt(p);
            for(const shot of g.getEntitiesByType(EntityProjectile)) shot.kill();
            p.pos={...g.respawnPosition};
            p.last={...p.pos};
            p.vel.x=p.accel.x=p.jumpBuffer=p.fireBuffer=p.grace=p.dashTime=0;
            p.hurtTime=p.hurtTint=p.dashCooldown=p.jumpCount=p.firePose=0;
            p.airDashUsed=p.canCutJump=p.standing=p.flip=false;
            p.gravityFactor=1;
            p.maxVel.x=124;
            p.dashTrail=[];
            p.health=g.gameState.maxHealth;
            p.makeInvincible(1);
            p.warpin();
        },

        update:function(){
            const g=ig.game,p=g.player;
            if(!p||p._killed) return;
            // Smooth the musical clock across decoding stalls, looping and
            // audio-disabled browsers. A signal never skips its warning.
            const audio=ig.music.currentTrack;
            const beat=Encore.pulse(g);
            const step=ig.system.tick*beat.bpm/60;
            this.beats+=step;
            if(audio&&!audio.paused&&audio.currentTime!==this.lastAudio) {
                this.lastAudio=audio.currentTime;
                let offset=beat.index+beat.delta*beat.bpm/60-this.beats;
                offset-=Math.round(offset/4)*4;
                this.beats+=clamp(offset,-step*.15,step*.15);
            }
            this.strike=Math.max(0,this.strike-ig.system.tick);
            this.effects=this.effects.filter(f=>(f.age+=ig.system.tick)<f.life);
            if(!this.finished&&p.pos.y>225) this.retry(p);
            const deck=this.updateExpress(g,p);
            this.updateRails(g,p,beat.bpm);
            p.pos.x=clamp(p.pos.x,3,this.length-p.size.x-3);
            const x=p.pos.x+p.size.x/2;
            if(p.standing&&!this.wasGrounded&&!p.warping){
                const span=deck||this.cars.find(c=>x>c.x-11&&x<c.x+c.width+11&&p.pos.y+p.size.y===c.y);
                if(span)this.effect('land',x,span.y,span);
                if(deck)this.sound('rail');
            }
            this.wasGrounded=p.standing;
            g.screen.x=clamp(x-123,0,this.length-320);
            g.screen.y=0;
            this.distance=clamp((x-67)/(this.finishX-67),0,1);
            if(this.finished) this.distance=1;
        }
    });

    // Every interactive piece is an Impact entity. Its drawn position,
    // signal state, dimensions and collision test come from the same object.
    window.EntityAfterHoursPart = ig.Entity.extend({
        type:ig.Entity.TYPE.B,checkAgainst:ig.Entity.TYPE.A,
        collides:ig.Entity.COLLIDES.NEVER,gravityFactor:0,zIndex:165,
        flash:0,lit:false,phase:0,

        ready:function(){
            this.route=ig.game.getEntityByName('afterHours');
            if(this.kind==='speaker') this.collides=ig.Entity.COLLIDES.FIXED;
        },
        update:function(){
            this.flash=Math.max(0,this.flash-ig.system.tick);
            if(this.kind==='pulse') {
                const wasHot=this.hot,wasWarning=this.warning;
                this.phase=(this.route.beats+this.delay)%4;
                this.hot=this.phase<1.15;
                this.warning=this.phase>=2.95;
                this.height=this.hot?Math.max(2,Math.round(this.size.y*Math.min(1,(1.15-this.phase)/.55))):0;
                const dx=this.pos.x-ig.game.screen.x;
                if(dx>-24&&dx<315){
                    if(!wasWarning&&this.warning)this.route.sound('warn');
                    if(wasHot&&!this.hot){
                        this.route.sound('release');
                        this.flash=.24;
                    }
                }
            }
        },
        check:function(other){
            const g=ig.game,p=g.player,r=this.route;
            if(this._killed||r.finished||other._killed) return;
            if(this.kind==='woofer'&&!this.broken&&(other===p||other instanceof EntityProjectile)){
                this.broken=true;
                if(other===p)r.strike=.16;
                else other.burst();
                EncoreFeel.heavy(this,1);
                r.effect('crash',this.pos.x+11,this.pos.y+12);
                r.sound('crash');
                return;
            }
            if(this.kind==='speaker' && other instanceof EntityProjectile) {
                this.kill();
                other.burst();
                EncoreFeel.heavy(this,other.flip?-1:1);
                r.effect('speaker',this.pos.x+13,this.pos.y+18);
                g.selectSFX.play();
                return;
            }
            if(other!==p||p.warping) return;
            const center=p.pos.x+p.size.x/2, u=this.pos.x;
            switch(this.kind) {
                case 'record':
                    r.records++;
                    r.effect('record',u+10,this.pos.y+10);
                    r.sound('record');
                    if(!ig.soundManager.audioContext)g.gameItem.play();
                    EncoreFeel.pickup(this,r.records+'/'+r.total);
                    this.kill();
                    break;
                case 'station':
                    if(center<u || u<=r.checkpoint) break;
                    r.section=this.section;
                    r.checkpoint=u;
                    g.respawnPosition={x:u-4,y:42};
                    Encore.checkpoint(g,this);
                    this.lit=true;
                    this.flash=.85;
                    g.powerUp.play();
                    EncoreFeel.pickup(p,'CHECKPOINT');
                    break;
                case 'spring':
                    if(center<u || center>u+this.size.x || !p.standing) break;
                    r.launch(p,u+15,this.pos.y+6,this.boost?338:307);
                    if(this.boost)r.thrust=56;
                    this.flash=.32;
                    break;
                case 'pulse':
                    if(!this.hot||p.invincible||p.dashTime>0||p.parryGuard>0) break;
                    if(p.pos.y+p.size.y<=this.pos.y+this.size.y-this.height)break;
                    p.damageSFX.play();
                    EncoreFeel.hurt(p);
                    p.health-=15;
                    if(p.health<=0) r.retry(p);
                    else {
                        p.makeInvincible(1);
                        p.hurtTint=.12;
                    }
                    break;
                case 'finish':
                    if(center<u || r.finished) break;
                    r.finished=this.lit=true;
                    r.distance=1;
                    this.flash=1;
                    Encore.finishCourse(g);
                    break;
            }
        }
    });
});
