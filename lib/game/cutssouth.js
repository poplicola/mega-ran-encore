// Two continuous routes through blank space on the original 16px maps.
// The original cave and beam shaft still lead to the same checkpoints.
(function (root) {
    'use strict';
    const {round,abs,sin,cos,PI,min,max} = Math;
    const clamp = (v,a,b) => min(b,max(a,v));
    const tracks = {
        LaserMan: {
            gold:[3376,108],
            notes:[[2420,61],[2610,61],[2768,78],[3018,49],[3113,89],
                [3360,59],[3576,79],[3760,56],[3896,61],[4008,131],
                [2800,310],[3248,260],[3248,205],[3712,294],
                [4208,400],[4208,558],[4208,718],[4208,878],[4208,1038]],
            shelves:[
                [2432,112,144,2], [2640,144,80,2], [2800,112,96,2],
                [3040,128,96,2], [3328,144,96,2], [3536,112,96,2],
                [3776,128,64,2], [3920,160,96,2],
                [2544,336,176], [2816,352,128], [3072,352,128],
                [3248,352,80], [3456,336,112], [3664,336,96], [3856,352,112],
                [4000,384,160], [4240,560,128], [4048,736,128],
                [4240,896,128]
            ],
            // Gate centres are a little less than one extended dash apart.
            relays:[[2952,54],[3184,64],[3264,64],[3480,78],[3696,54]],
            recovery:[3264,331],
            arrows:[[2508,73,1,0],[4064,341,1,0],[4240,432,0,1],
                [4252,518,-1,0],[4136,604,0,1],[4160,692,1,0],
                [4256,796,0,1],[4248,854,-1,0],[4272,1072,0,1]],
            cues:[[2464,57,'JUMP'],[2848,57,'AIR DASH'],[3138,174,'CHAIN THE RINGS'],
                [3264,289,'DASH'],[4208,304,'BASS DROP']]
        },
        ShadowArena: {
            gold:[648,374],
            notes:[[236,264],[236,356],[386,411],[534,370],[755,412],
                [864,610],[678,671],[540,622],[367,607],[162,888],
                [306,945],[516,869],[556,1090],[752,1236]],
            shelves:[
                [80,480,272,2], [416,480,96,2], [560,400,160,2], [592,512,208],
                [704,752,288,2], [576,720,64], [432,688,96,2], [256,640,96],
                [80,1024,192,2], [368,1008,96,2], [576,928,96], [736,1040,160],
                [400,1168,96], [624,1216,64]
            ],
            drums:[[416,480,96],[432,688,96],[368,1008,96]],
            arrows:[[232,212,0,1],[232,284,0,1],[316,446,1,0],[876,553,0,1],
                [788,716,-1,0],[172,812,0,1],[236,992,1,0],[572,1082,0,1],
                [580,1204,1,0],[710,1240,1,0]],
            cues:[[232,187,'DROP'],[464,423,'JUMP THEN ↓ + DASH'],
                [480,632,'↓ + DASH'],[415,951,'↓ + DASH']]
        }
    };

    // The set sits between the terrain and actors. Its state is local to
    // the current level so a retry can't carry a boost through the warp.
    let SouthSet;
    function build(key,level) {
        const def=tracks[key];
        if(!def)return;
        SouthSet ||= ig.Entity.extend({
            name:'southSet',gravityFactor:0,zIndex:-200,
            ready(){this.flashes=[];this.notes=new Set()},
            update(){},
            draw(){scenery(ig.game,this)}
        });
        level.entities.push({type:SouthSet,x:0,y:0});
        const laser=key==='LaserMan';
        const collision=level.layer.find(l=>l.name==='collision').data;
        const art=level.layer.find(l=>l.name.toLowerCase()==='foreground').data;
        function rect(x,y,w,h=1,clear=false) {
            for(let j=y/16;j<y/16+h;j++)for(let i=x/16;i<(x+w)/16;i++){
                const tile=laser?(j===y/16 ? 1+(i*7+j)%5 : 6+(i+j)%4)
                    :(j===y/16 ? 49+(i+j)%4 : 55+(i*3+j)%4);
                collision[j][i]=clear?0:1;
                art[j][i]=clear?0:tile;
            }
        }
        const add=(kind,x,y,settings={})=>level.entities.push({type:'Entity'+kind,x,y,settings});
        if(laser){
            // Open the wall above the shaft. Walking still drops into the
            // original beam sequence. Jumping right reaches the skyline.
            rect(2432,32,48,5,true);
            rect(2496,144,32,19);
            rect(2496,400,1552,3);
            rect(4032,448,32,41);
            rect(4368,0,32,68);
            rect(4352,448,16,41);
            // Funnel back through the existing 96px opening in the roof.
            rect(4048,1104,176,5);
            rect(4320,1104,48,5);
            rect(4032,1088,16,6);
            rect(4368,1088,32,6);
            rect(2768,368,48,2);
            rect(3248,368,80,2);
            rect(3616,368,48,2);
            for(const [x,y] of [[2784,342],[2992,372],[3416,372],[3784,372]])
                add('LaserBlockhead',x,y);
            add('PufferFat',3096,324);
            add('Puffer',3528,276);
            add('PickupHealth',3872,342,{value:20});
            add('Checkpoint',3936,112,{size:{x:20,y:48}});
        } else {
            // Split just the death strip under the west book. The two
            // cheeks of the opening keep falls out of the neighbouring pits.
            const pit=level.entities.find(e=>e.type==='EntityDeathZone'&&e.y===272);
            const end=pit.x+pit.settings.size.x;
            pit.settings.size.x=176-pit.x;
            add('DeathZone',304,272,{size:{x:end-304,y:pit.settings.size.y}});
            rect(160,224,16,7);
            rect(304,224,16,7);
            rect(64,320,16,60);
            rect(80,320,80,1);
            rect(320,320,672,1);
            rect(992,320,16,53);
            rect(80,544,720,2);
            rect(544,528,48);
            rect(240,816,752,2);
            rect(352,784,48,2);
            rect(80,1088,416,2);
            rect(320,1056,48,2);
            rect(704,1088,288,2);
            rect(80,1264,704,2);
            // The east exit is just left of the return teleporter.
            rect(736,1216,16,3,true);
            add('PickupHealth',286,630,{value:20});
            add('PickupOneUp',616,912,{style:0});
            add('Checkpoint',298,432,{size:{x:24,y:48}});
        }
        for(const shelf of def.shelves){
            rect(...shelf);
            const [x,y,w]=shelf;
            // The narrow decks over the service passage are one-way.
            // Jump through them from below to regain the upper platforms.
            if(laser&&y>=336&&y<=352&&x!==3248)
                collision[y/16].fill(12,x/16,(x+w)/16);
        }
    }

    function laserCamera(g,x,y,s) {
        const fork=x>2336&&y<124, street=x>2528&&y<448;
        // Hand the camera back to the original lower path at exactly its
        // locked Y. The player stays in frame through the hole in the roof.
        if(x<4032||x>4400||y<448||y>=1322)s.inShaft=false;
        else if(y<1100)s.inShaft=true;
        if(s.inShaft){
            g.screen.x=4048+(x-171-4048)*clamp((y-1120)/202,0,1);
            g.screen.y=y-106;
            return;
        }
        if(!fork&&!street)return;
        g.screen.x=clamp(x-146,2176,4048);
        // Keep jumps within a single skyline or speaker-wall panorama.
        // Only the plunge and the optional rebound scroll between tiers.
        g.screen.y=clamp(16-(x-2390)*.13,0,16)+clamp((y-132)*1.68,0,220)+max(0,(y-385)*1.92);
    }
    function shadowCamera(g,x,y) {
        if(x>=992||y>1280||x>=944&&y>=1168)return;
        if(y<320&&(x<=176||x>=304||y<176))return;
        const exit=y<1140?0:clamp((x-808)*.13,0,16);
        g.screen.x=clamp(x-160+exit,64,y<1140?688:800);
        // Hold the frame while the player jumps. Each change of direction
        // takes place in the open well at the far end of a room.
        g.screen.y=8+clamp((y-176)*1.38,0,308)+clamp((y-516)*1.68,0,255)
            +clamp((y-788)*1.7,0,272)+clamp((y-1055)*1.76,0,333);
    }
    function rebound(s,p,power){
        s.launch={at:ig.Timer.time,x:p.pos.x+11,y:p.pos.y+30,trail:[]};
        p.vel.y=-power;
        p.jumpCount=1;
        p.dropShock=p.dashTime=p.dashCooldown=p.grace=p.jumpBuffer=0;
        p.standing=p.airDashUsed=p.canCutJump=false;
        p.last_action_jump=true;
        p.currentAnim=p.anims.rise;
        p.doubleJumpSFX.play();
        EncoreFeel.jump(p,true);
    }
    function update(g) {
        const key=g.encoreZone, def=tracks[key], p=g.player,s=g.namedEntities.southSet;
        if(!def||!s||!p||p._killed||g.boss)return;
        const x=p.pos.x+11,y=p.pos.y+15,now=ig.Timer.time;
        (key==='LaserMan'?laserCamera:shadowCamera)(g,x,y,s);
        if(!g.allowInput||p.warping||p.hurtTime>0)return;
        if(key==='LaserMan'){
            for(const [i,[u,v]] of def.relays.entries()){
                if(p.dashTime<=0||p.flip||abs(x-u)>16||abs(y-v)>23||
                   now-s.flashes[i]<.45)continue;
                s.flashes[i]=now;
                p.dashTime=max(p.dashTime,.278);
                p.airDashUsed=false;
                p.dashCooldown=.16;
                EncoreFeel.dash(p);
                (i%2?g.rim:g.kick).play();
            }
            // A missed ring drops into a separate, fully walkable passage.
            // Dash through the upward ring to try for the record again.
            const [rx,ry]=def.recovery;
            if(p.dashTime>0&&abs(x-rx)<16&&abs(y-ry)<22){
                s.recoveryAt=now;
                p.vel.x=0;
                // Aim for the same apex whether the dash began in midair
                // or on the deck. The player still steers the ascent.
                rebound(s,p,Math.sqrt(2*g.gravity*1.18*(p.pos.y-75))+4);
                g.kick.play();
            }
        } else {
            for(const [i,[u,v,w]] of def.drums.entries()){
                if(!p.standing||abs(y+15-v)>.1||x<u-8||x>u+w+8||
                    p.dropShock<=0||p.dropPoint?.y!==v-1||now-s.flashes[i]<.3)continue;
                s.flashes[i]=now;
                rebound(s,p,342);
                g.kick.play();
            }
        }
        if(s.launch){
            if(now-s.launch.at>.56)s.launch=null;
            else if(p.vel.y<0)s.launch.trail.push([x,y+12,now]);
        }
        for(const [i,[u,v]] of def.notes.entries()){
            if(s.notes.has(i)||abs(x-u)>16||abs(y-v)>21)continue;
            s.notes.add(i);
            g.gameState.experience+=4;
            p.health=min(g.gameState.maxHealth,p.health+2);
            g.rim.play();
            EncoreFeel.pickup({pos:{x:u-4,y:v-4},size:{x:8,y:8}});
        }
        const [u,v]=def.gold;
        if(!Campaign.hasGold(g)&&abs(x-u)<22&&abs(y-v)<27&&Campaign.gold(g)){
            s.goldAt=now;
            g.gameItem.play();
        }
    }

    const ink='#100e2c', cyan='#5cfff0', gold='#ffcc49', cream='#fff7cb';
    function box(c,color,x,y,w,h){
        c.fillStyle=color;
        c.fillRect(round(x),round(y),w,h);
    }
    function line(c,color,x,y,u,v) {
        const d=max(1,abs(x-u),abs(y-v));
        for(let i=0;i<=d;++i)box(c,color,x+(u-x)*i/d,y+(v-y)*i/d,1,1);
    }
    function oval(c,color,x,y,rx,ry,rim=0) {
        for(let i=-ry;i<=ry;i++){
            const edge=round(rx*Math.sqrt(1-(i/ry)**2));
            if(!rim||abs(i)>=ry-rim)box(c,color,x-edge,y+i,edge*2+1,1);
            else {
                const d=round((rx-rim)*Math.sqrt(1-(i/(ry-rim))**2));
                box(c,color,x-edge,y+i,edge-d+1,1);
                box(c,color,x+d,y+i,edge-d+1,1);
            }
        }
    }
    function glow(c,x,y,r,color) {
        const gradient=c.createRadialGradient(x,y,0,x,y,r);
        gradient.addColorStop(0,color+'70');
        gradient.addColorStop(1,color+'00');
        box(c,gradient,x-r,y-r,r*2,r*2);
    }
    function arrow(c,x,y,dx,dy,t,color){
        for(let k=0;k<2;k++)for(let i=-5;i<=5;i++) {
            const d=k*6-abs(i);
            box(c,ink,x+dx*d+dy*i-1,y+dy*d+dx*i-1,4,4);
        }
        for(let k=0;k<2;k++)for(let i=-5;i<=5;i++){
            const d=k*6-abs(i);
            box(c,sin(t*6+k)>0?cream:color,x+dx*d+dy*i,y+dy*d+dx*i,2,2);
        }
    }
    function caption(c,x,y,word,color,title=false){
        c.save();
        c.scale(.5,.5);
        c.font=title?'23px Poster':'14px Bits';
        c.textAlign='center';
        const w=round(c.measureText(word).width*.5)+11,h=title?16:12;
        const u=2*x-w,v=2*y-h;
        box(c,ink,u+4,v-2,2*w-8,h*2+4);
        box(c,ink,u,v+2,2*w,h*2-4);
        box(c,color,u+5,v+1,2*w-10,1);
        box(c,color,u+5,v+h*2-2,2*w-10,1);
        box(c,color,u+1,2*y-2,3,4);
        box(c,color,u+2*w-4,2*y-2,3,4);
        c.fillStyle=color;
        c.fillText(word,x*2,y*2+(title?8:5));
        c.restore();
    }
    function note(c,x,y,t) {
        y+=round(sin(t*4+x)*2);
        glow(c,x,y,12,'#6affcb');
        box(c,ink,x-1,y-7,5,11);
        box(c,ink,x+2,y-6,4,5);
        oval(c,ink,x-2,y+3,4,3);
        box(c,cyan,x,y-6,2,10);
        box(c,cyan,x+2,y-5,2,2);
        box(c,'#23aab7',x+3,y-3,2,1);
        oval(c,'#4feec9',x-2,y+3,2,2);
        box(c,cream,x-3,y+2,2,1);
    }
    function record(c,x,y,t,owned){
        if(owned){
            oval(c,'#ffe89780',x,y,10,10,1);
            oval(c,'#ffe89780',x,y,3,3,1);
            return;
        }
        y+=round(2*sin(t*4));
        glow(c,x,y,30,gold);
        oval(c,ink,x,y,13,13);
        for(const [r,col] of [[11,'#f07b32'],[10,gold],[9,'#cd5b24'],[8,gold],[6,'#f59427'],[5,cream],[4,'#882f46'],[2,ink],[1,cream]])
            oval(c,col,x,y,r,r);
        for(const dir of [1,-1])for(let i=5;i<=10;i++){
            const a=t*1.4;
            box(c,cream,x+cos(a)*i*dir-1,y+sin(a)*i*dir-1,2,2);
        }
        for(let i=0;i<4;i++){
            const a=t+i*PI/2;
            box(c,cream,x+cos(a)*16,y+sin(a)*16,1,2);
        }
    }

    // The skyline has hard-panned speaker pairs with tiny level meters.
    // Wire harnesses follow the undersides, leaving jump arcs unobscured.
    function speaker(c,x,y,t,beat) {
        for(const [r,col] of [[11,ink],[10,'#9d5799'],[9,'#452358'],[8,'#160f30'],[7,'#36234c'],
                               [6,'#271b41'],[5,'#110e29'],[3+round(beat),'#d85caa'],[2,'#572c6c']])
            oval(c,col,x,y,r,r);
        box(c,'#ff99cd',x-6,y-7,4,1);
        box(c,'#ff9fda',x-2,y-2,2,1);
        for(let i=0;i<4;i++){
            const a=i*PI/2+t*2;
            box(c,'#fff6db',x+8*cos(a),y+8*sin(a),1,1);
        }
    }
    function stereo(c,x,y,w,h,t,beat,accent){
        const bright=accent?cyan:'#ff81c1';
        box(c,'#130f32',x,y,w,h);
        box(c,'#77376d',x+1,y+2,w-2,h-5);
        box(c,'#362144',x+2,y+5,w-4,h-9);
        box(c,'#e065a4',x+1,y+h-4,w-2,1);
        box(c,'#f9f0ee',x,y,w,1);
        box(c,bright,x,y+1,w,1);
        for(let i=0;i<w;i+=16){
            box(c,ink,x+i+1,y+3,14,2);
            box(c,bright,x+i+3,y+3,10,1);
            box(c,ink,x+i+6,y+h-4,4,2);
        }
        if(h===32){
            for(const u of [x+14,x+w-14])speaker(c,u,y+16,t,beat);
            box(c,ink,x+27,y+6,w-54,21);
            for(let i=0;i<w-57;i+=4){
                const count=2+round((1.7+2.3*beat)*abs(sin(i*.18+t*2.1+x)));
                for(let j=0;j<6;j++){
                    const color=j<count?j===5?cream:j>3?bright:'#5793cd':'#302149';
                    box(c,color,x+29+i,y+24-j*3,3,2);
                }
            }
        } else {
            for(let i=4;i<w-4;i+=8){
                box(c,ink,x+i,y+6,6,5);
                box(c,((i+t*36)%48)<13?bright:'#92528f',x+i+1,y+7,4,2);
            }
        }
    }
    function wire(c,x,y,u,v,sag,t){
        const span=u-x;
        for(let i=0;i<=span;i++){
            const f=i/span,h=y+f*(v-y)+4*sag*f*(1-f);
            box(c,ink,x+i,h,1,3);
            box(c,'#653466',x+i,h,1,1);
            if(i%24===10){
                box(c,ink,x+i-1,h+2,4,4);
                box(c,((i-t*30+7500)%96)<27?cream:'#b44f8f',x+i,h+3,2,2);
            }
        }
    }
    function relay(c,x,y,t,age,vertical=false){
        const lit=age<.29,color=lit?cream:cyan;
        glow(c,x,y,lit?41:27,color);
        c.save();
        c.translate(x,y);
        if(vertical)c.rotate(-PI/2);
        oval(c,'#14113680',0,0,11,21);
        oval(c,ink,0,0,14,24,4);
        oval(c,'#3a779e',1,0,12,22,2);
        oval(c,color,-1,0,12,22,1);
        for(let i=0;i<8;i++){
            const a=i*PI/4+t*.97;
            box(c,'#f9ffff',cos(a)*12-2,sin(a)*22-1,2,2);
        }
        for(let i=0;i<7;i++){
            const dx=(i*4+round(t*40))%28;
            const dy=(i%2?-1:1)*(10+i);
            box(c,dx>19?color:'#4eeefe70',dx-31,dy,5,1);
        }
        if(lit&&!EncoreFeel.reduced()){
            const f=age/.29;
            for(let i=0;i<12;i++){
                const a=i*PI/6;
                const u=cos(a)*(12+11*f),v=sin(a)*(21+14*f);
                box(c,i%3?cyan:cream,u+f*10,v,round(5-4*f),1);
            }
        }
        arrow(c,0,0,1,0,t,color);
        c.restore();
    }
    function skyline(c,def,s,seen,t,beat,now,archive){
        if(!archive){
            for(let i=1;i<8;i++){
                const [x,y,w]=def.shelves[i-1],[u,v]=def.shelves[i];
                if(!seen(x+w,y,u-x-w,98))continue;
                wire(c,x+w-12,y+30,u+11,v+30,18+i%3*8,t);
                wire(c,x+w-24,y+30,u+22,v+30,34+i%3*10,t*.67);
            }
            // Two signs hang below the skyline. Both are below the jump.
            if(seen(2640,196,100,18)){
                for(const u of [2650,2710])box(c,ink,u,174,3,32);
                caption(c,2680,208,'SKYLINE',cyan,true);
            }
            for(const [x,y,w,n=1] of def.shelves){
                if(seen(x,y,w,32))stereo(c,x,y,w,n*16,t,beat,x===3328||x===3248);
            }
            for(const x of [4051,4354]){
                if(!seen(x,448,15,656))continue;
                box(c,ink,x,448,11,656);
                box(c,'#592751',x+1,448,9,656);
                box(c,'#120c2d',x+3,448,5,656);
                for(let i=0;i<40;i++){
                    const lit=(i-round(t*9)+4000)%8===0;
                    box(c,lit?cyan:'#cc4884',x+4,452+i*16,3,9);
                    box(c,lit?cream:'#ff94c8',x+5,454+i*16,1,4);
                }
            }
        }
        for(const [i,[u,v]] of def.relays.entries()){
            if(seen(u,v))relay(c,u,v,t,now-s.flashes[i]);
        }
        if(seen(...def.recovery))relay(c,...def.recovery,t,now-s.recoveryAt,true);
    }

    // Painted rice paper lanterns and lacquered wood. The hanging cords
    // belong to the roof above them, including in the camera transitions.
    function lantern(c,x,top,drop,t) {
        const y=top+drop,u=x+round(2*sin(t*1.5+x));
        line(c,ink,x,top,u,y-9);
        line(c,'#d87552',u,y+8,u,y+19);
        box(c,'#ec6552',u-1,y+13,3,6);
        glow(c,u,y,26,'#ff7c45');
        oval(c,ink,u,y,8,11);
        oval(c,'#a13a48',u,y,7,10);
        oval(c,'#f65d43',u,y,6,9);
        oval(c,'#ffb348',u,y,4,8);
        for(let i=-6;i<=6;i+=3)box(c,'#b23d424e',u-6,y+i,13,1);
        box(c,cream,u-2,y-4,2,7);
        for(const v of [y-10,y+8]){
            box(c,ink,u-5,v,11,3);
            box(c,'#d58d64',u-3,v+1,7,1);
        }
    }
    function arch(c,x,y,w,h,t,name){
        const left=x-w/2,right=x+w/2,top=y-h;
        for(const u of [left+14,right-14]){
            box(c,ink,u-6,top+4,12,h-4);
            box(c,'#742f4b',u-5,top+6,9,h-6);
            box(c,'#ac4752',u-4,top+8,3,h-8);
            for(const v of [top+14,y-19]){
                box(c,ink,u-8,v,16,6);
                box(c,'#b47857',u-7,v+1,14,2);
            }
            box(c,ink,u-9,y-7,18,7);
            box(c,'#493858',u-8,y-5,16,4);
        }
        box(c,ink,left+3,top+11,w-6,8);
        box(c,'#b74e57',left+4,top+12,w-8,4);
        box(c,'#542646',left+4,top+15,w-8,3);
        for(let i=-w/2;i<w/2;i++){
            const d=abs(i)/(w/2);
            const v=top-round(8*d**5);
            box(c,ink,x+i,v-2,1,11);
            box(c,'#709892',x+i,v,1,1);
            box(c,i%5===0?'#29283b':'#3b475d',x+i,v+1,1,3);
            box(c,'#bf624e',x+i,v+5,1,2);
        }
        lantern(c,left+32,top+19,23,t);
        lantern(c,right-32,top+19,23,t);
        if(name)caption(c,x,top+15,name,gold,true);
    }
    function wood(c,x,y,w,h) {
        box(c,ink,x,y,w,h);
        box(c,'#abffe5',x,y,w,1);
        box(c,'#4fbdad',x,y+1,w,2);
        box(c,'#9c5451',x+1,y+5,w-2,4);
        box(c,'#dc9067',x+1,y+5,w-2,1);
        box(c,'#582847',x+2,y+8,w-4,2);
        box(c,'#543d50',x+3,y+12,w-6,2);
        for(let i=4;i<w;i+=8){
            box(c,ink,x+i-1,y+3,4,4);
            box(c,'#87614d',x+i,y+4,2,2);
        }
        if(h!==32)return;
        box(c,'#1d233f',x+2,y+15,w-4,14);
        for(let i=0;i<w;i+=16){
            const u=x+i+8;
            for(let k=-6;k<=6;k++){
                box(c,'#4e4962',u+k,y+18+round(abs(k)*.7),1,3);
                box(c,'#302c44',u+k,y+22+round(abs(k)*.7),1,2);
            }
            box(c,'#be8764',u-1,y+21,3,3);
        }
    }
    function drum(c,x,y,w,t,age) {
        const hit=age<.24;
        box(c,ink,x,y,w,32);
        box(c,'#812744',x+3,y+3,w-6,25);
        box(c,'#ba3547',x+7,y+5,w-14,19);
        box(c,'#ee5549',x+9,y+5,w-18,7);
        for(let i=4;i<w-4;i+=8){
            const u=x+i;
            const v=(i-4)%16?24:6;
            line(c,'#6d293f',u,y+v,u+8,y+31-v);
            line(c,'#ffd08d',u,y+v-1,u+8,y+30-v);
            box(c,ink,u-1,y+v-2,3,4);
            box(c,cream,u,y+v-1,1,1);
        }
        for(const v of [y,y+26]){
            box(c,'#ac6b41',x,v,w,4);
            box(c,hit?cream:gold,x,v,w,2);
            for(let i=3;i<w;i+=8)box(c,ink,x+i,v+2,2,2);
        }
        box(c,cream,x,y,w,1);
        oval(c,ink,x+w/2,y+15,14,13);
        oval(c,'#b55341',x+w/2,y+15,12,11,1);
        arrow(c,x+w/2,y+15,0,-1,t,gold);
        if(hit){
            glow(c,x+w/2,y,44,gold);
            for(let i=-6;i<=6;i++){
                const f=age/.24;
                const h=(1-f*f)*(1-abs(i)/9);
                box(c,i%2?cream:gold,x+w/2+i*6,y-h*18*f,2,round(h*7)+1);
            }
        }
    }
    function grove(c,def,s,seen,t,now,archive){
        if(!archive){
            for(const [x,y,w,h,title] of [[218,480,220,112,'LANTERN FALL'],[824,752,190,110],
                [195,1024,156,106],[652,1264,128,115]]){
                if(seen(x-w/2,y-h,w,h))arch(c,x,y,w,h,t,title);
            }
            if(seen(232,218,100,90)){
                lantern(c,175,184,22,t);
                lantern(c,282,168,37,t);
            }
            for(const [x,top,drop] of [[382,335,32],[576,335,29],[706,335,30],[912,335,57],
                [278,575,26],[453,575,33],[512,575,27],[686,575,32],[938,783,25],
                [295,847,29],[385,847,34],[450,847,53],[647,847,35],[814,847,50],
                [122,1119,24],[422,1119,22],[917,1119,27]]){
                if(seen(x,top,0,drop+20))lantern(c,x,top,drop,t);
            }
            for(const [x,y,w,n=1] of def.shelves){
                if(seen(x,y,w,32))wood(c,x,y,w,n*16);
            }
        }
        for(const [i,[u,v,w]] of def.drums.entries()){
            if(seen(u,v,w,32))drum(c,u,v,w,t,now-s.flashes[i]);
        }
    }
    function flight(c,launch,now,color){
        if(!launch||EncoreFeel.reduced())return;
        const age=now-launch.at;
        if(age<.35){
            c.save();
            c.globalAlpha=1-age/.35;
            oval(c,color,launch.x,launch.y-4,round(14+95*age),round(4+16*age),1);
            c.restore();
        }
        for(const [x,y,at] of launch.trail){
            const lag=now-at;
            if(lag>.27)continue;
            const dx=sin(31*(at-launch.at))*(5+18*lag);
            box(c,lag<.11?cream:color,x+dx,y,2,max(1,round(4-13*lag)));
            box(c,color,x-dx,y+3,2,1);
        }
    }
    function scenery(g,s) {
        const key=g.encoreZone,def=tracks[key], laser=key==='LaserMan',p=g.player;
        if(!def||g.boss||!p)return;
        const c=ig.system.context,x=round(g.screen.x),y=round(g.screen.y);
        if(laser?(x<2048||x>4400||y>1184):(x>=1008||y>1280))return;
        const visible=(u,v,w=0,h=0)=>u+w>=x-36&&u<x+356&&v+h>=y-36&&v<y+276;
        const now=ig.Timer.time, t=EncoreFeel.reduced()?0:now;
        c.save();
        c.scale(ig.system.scale,ig.system.scale);
        c.translate(-x,-y);
        c.imageSmoothingEnabled=false;
        if(laser){
            const beat=EncoreFeel.reduced()?0:1-Encore.pulse(g).phase;
            skyline(c,def,s,visible,t,beat,now,g.originalArt);
        } else grove(c,def,s,visible,t,now,g.originalArt);
        for(const [u,v,dx,dy] of def.arrows){
            if(visible(u,v))arrow(c,u,v,dx,dy,t,laser?cyan:gold);
        }
        for(const [u,v,text] of def.cues){
            if(!visible(u,v)||!laser&&v>300&&s.flashes.length)continue;
            if(abs(p.pos.x+11-u)<44&&abs(p.pos.y+15-v)<24)continue;
            caption(c,u,v,text,laser?cyan:gold);
        }
        for(const [i,[u,v]] of def.notes.entries())
            if(!s.notes.has(i)&&visible(u,v))note(c,u,v,t);
        if(visible(...def.gold))record(c,...def.gold,t,Campaign.hasGold(g));
        if(s.goldAt!=null)burst(c,...def.gold,now-s.goldAt,p);
        flight(c,s.launch,now,laser?cyan:gold);
        c.restore();
    }
    // Keep every spark behind the sprite and leave room around its outline,
    // including the first frame when the disc touches an outstretched hand.
    function burst(c,x,y,age,p){
        if(age>=.58||EncoreFeel.reduced())return;
        const f=age/.58,r=16+47*f;
        for(let i=0;i<18;i++){
            const a=i*2*PI/18,d=r*(i%2?1:.78),l=round((i%2?2:1)*(1-f));
            const u=x+cos(a)*d,v=y+sin(a)*d+16*f*f;
            if(abs(u-p.pos.x-11)<21&&abs(v-p.pos.y-15)<21)continue;
            box(c,i%2?cream:gold,u-l,v,2*l+1,1);
            box(c,gold,u,v-l,1,2*l+1);
        }
    }
    function draw(g){
        const s=g.namedEntities.southSet;
        if(!s||s.goldAt==null||g.boss)return;
        const age=ig.Timer.time-s.goldAt;
        if(age>1.3)return;
        const c=ig.system.context;
        c.save();
        c.scale(ig.system.scale,ig.system.scale);
        c.globalAlpha=clamp((1.3-age)*4,0,1);
        const low=g.player&&g.player.pos.y-g.screen.y>140;
        caption(c,160,low?58:183,'GOLD RECORD   +1 POINT',gold);
        c.restore();
    }
    root.CutsSouth={build,update,draw};
})(window);
