// Two optional Encore routes. The gate, run and return all live in the same
// Impact level, so a checkpoint, a race ghost and a death keep their meaning.
window.CutsNorth = (() => {
    'use strict';

    const {abs, floor, min, max, round, cos, sin, PI} = Math;
    const ink = '#0d0a22', gold = '#ffd447', mint = '#75ffdf', white = '#fff9cf';
    const width = 1840, height = 240;
    // Local coordinates. [left, right, floor, kind] in native game pixels.
    // Vents borrow a jump, prisms borrow a dash. Neither needs a book.
    const routes = {
        SmokeMan: {
            name: 'UPDRAFT', top: 1984, smoke: true, color: '#ff9652',
            gate: [322, 92], takeoff: [231, 160],
            back: [274, 176, 0], side: [92, 672, 480], exit: [37, 1072, 960],
            // Two turbines in the old gear room pull a catwalk out of the
            // wall only when hit by a dash. [switch X,Y, left,right,floor]
            bridges: [[141,1005,80,240,1040],[407,1008,496,784,1056]],
            decks: [
                [16,176,192,'vent'], [240,336,112], [496,592,128],
                [656,736,176,'vent'], [800,944,176,'dock'],
                [832,912,96,'thin'], [1072,1168,96,'thin'],
                [992,1104,192], [1184,1280,160,'vent'], [1360,1472,80],
                [1520,1584,128], [1648,1824,176]
            ],
            lp: [1120,70],
            cues: [[153,94,'HOLD JUMP'],[316,49,'DASH'],[895,47,'DASH'],[1256,65,'HOLD JUMP']],
            notes: [[204,114],[287,87],[419,59],[538,100],[615,126],
                    [780,85],[868,74],[996,46],[1044,168],[1324,82],[1560,103]],
            foes: [['EntityCastrocopter',532,91,49],['EntityCastrocopter',1540,95,55]]
        },
        MirrorMan: {
            name: 'REFRACTION', top: 1664, smoke: false, color: '#51efff',
            gate: [568, 666], takeoff: [481,736],
            back: [486,736,544], side: [895,256,64], exit: [1828,864,784],
            lastPrism: [1934,848,2188,887,mint],
            decks: [
                [16,240,192], [304,448,128], [528,592,160],
                [736,912,176,'dock'], [1072,1200,96,'thin'], [1040,1200,192],
                [1264,1328,144], [1472,1552,128], [1712,1824,160]
            ],
            // Gate centre, paired outlet, colour. The upper and lower faces
            // of the tall prism are two different paths through the glass.
            prisms: [
                [207,172,325,104,mint], [642,92,756,135,mint],
                [955,104,1090,74,gold], [955,164,1090,163,mint],
                [1380,78,1464,97,mint]
            ],
            lp: [1160,70],
            cues: [[190,114,'DASH THROUGH'],[555,76,'JUMP'],[1528,56,'DASH']],
            notes: [[160,171],[409,106],[494,86],[566,136],
                    [816,149],[882,106],[1132,168],[1295,119],[1625,75]],
            foes: [['EntityTinyturret',416,49],['EntityTinyturret',1174,181]]
        }
    };

    // A map-only actor gives the route its own backdrop pass before the hero,
    // enemies and particles. It also scopes transient pickups to one visit.
    let SetPiece;
    function build(key, level) {
        const r = routes[key];
        if (!r) return;
        SetPiece ||= ig.Entity.extend({
            name: 'northSet', zIndex: -200, gravityFactor: 0, reset: false,
            update() {},
            draw() { scenery(ig.game, this); }
        });
        const root = r.top / 16;
        const map = level.layer.find(l => l.name === 'collision');
        const backdrop = level.layer.find(l => l.name.toLowerCase()==='background');
        const faces = level.layer.find(l => /^(foreground|platforms)$/i.test(l.name));
        for (const layer of level.layer) {
            if (layer.tilesize !== 16 || layer.width !== map.width) continue;
            while (layer.data.length < root + 16) layer.data.push(Array(layer.width).fill(0));
            layer.height = layer.data.length;
        }
        // V swaps back to the original sheets. Continue the wall pattern
        // through the new area so both art modes use the same surfaces.
        for(let j=0;j<15;j++)for(let i=0;i<width/16;i++) {
            const tile=r.smoke?backdrop.data[60+j][i%56]:backdrop.data[4+j][55+i];
            backdrop.data[root+j][i]=tile || (r.smoke?101:28);
        }
        const solid = (x1,x2,y,tile=1) => {
            const row=root+y/16;
            map.data[row].fill(tile,x1/16,x2/16);
            for(let i=x1/16;i<x2/16;i++) {
                const id=(i*7+row*17)%13;
                faces.data[row][i]=r.smoke?[1,2,1,3,1,4,1,5,1,1,1,1,3][id]
                    :[1,1,1,2,1,5,1,1,4,1,5,1,1][id];
            }
        };
        for (const y of [-16,224,240]) solid(0,width,y);
        for (let y=0; y<224; y+=16) {
            solid(0,16,y);
            solid(width-16,width,y);
        }
        for (const [x,end,y,type] of r.decks) {
            solid(x,end,y,type==='thin'?12:1);
            if (x===16 || end===width-16 || type==='dock')
                for (let v=y+16; v<224; v+=16) solid(x,end,v);
        }
        const add = (type,x,y,settings={}) =>
            level.entities.push({type,x,y:r.top+y,settings:{reset:false,...settings}});
        add(SetPiece,0,0,{key});
        // This return landing is dormant on the regular path. Give it the
        // same native checkpoint and resume behaviour as a route entrance.
        add('EntityCheckpoint',r.back[0],r.back[1]-30-r.top,
            {name:'northBack',checkAgainst:0,size:{x:22,y:30}});
        for (const [x,end,y,type] of r.decks) {
            if (x===16 || type==='dock' || (type==='thin' && x<1000)) {
                const left=x===16?64:x+16;
                add('EntityCheckpoint',left,y-36,{size:{x:end-left-16,y:36}});
            }
        }
        for (const [type,x,y,range] of r.foes)
            add(type,x,y,{name:'northFoe'+x,range,verticalFlip:y<80});
    }

    function move(p,x,y) {
        p.pos={x,y};
        p.last={x,y};
        p.vel={x:0,y:0};
        p.accel.x=p.accel.y=0;
        p.standing=false;
        p.dashTime=p.dropTime=p.dashCooldown=p.jumpBuffer=p.grace=0;
        p.airDashUsed=p.canCutJump=false;
        p.wallGrace=p.wallDelay=0;
        p.dashTrail.length=0;
        p.gravityFactor=1.18;
    }
    function transfer(g,set,[x,floor,top]) {
        const p=g.player;
        move(p,x,floor-30);
        p.flip=false;
        g.screen.x=max(0,x-160);
        g.screen.y=top;
        set.shift=ig.Timer.time;
        g.respawnPosition={...p.pos};
        g.powerUp.play();
        EncoreFeel.pickup(p);
    }
    function near(x,y,point,w,h) {
        return abs(x-point[0])<=w && abs(y-point[1])<=h;
    }
    function follow(g,set) {
        const q=set.echo;
        if(!q || ig.Timer.time>=q.at+q.duration || EncoreFeel.reduced())return;
        // Ease only the viewport. Physics, inputs and the ghost all stay at
        // the real outlet. The last long warp needs a slightly longer pan.
        const u=(ig.Timer.time-q.at)/q.duration;
        g.screen.x+=(q.from-g.screen.x)*(1-u)**2*(1+.65*u);
    }
    function refract(g,set,pair,top) {
        const p=g.player, [x,y,ox,oy]=pair;
        const from=g.screen.x;
        const duration=top ? .172 : .226;
        set.echo={at:ig.Timer.time,pair,top,from,duration};
        // The echo preserves momentum and refunds one air dash. The last
        // outlet is in a low tunnel, so brake on its narrow landing.
        p.pos={x:ox-11,y:top+oy-15};
        p.last={...p.pos};
        p.dashTrail.length=0;
        if(!EncoreFeel.reduced())for(let i=1;i<=4;i++) {
            const u=.23*i;
            p.dashTrail.push({x:p.pos.x-p.offset.x-(ox-x)*u,
                              y:p.pos.y-p.offset.y-(oy-y)*u,flip:false});
        }
        p.airDashUsed=p.standing=false;
        p.dashCooldown=.13;
        if(!top)p.dashTime=min(p.dashTime,.033);
        g.screen.x=top?ox-139:p.pos.x-160;
        follow(g,set);
        g.powerUp.play();
        EncoreFeel.dash(p);
    }
    function mainPath(g,set,r,p,x,y) {
        const dashing=!p.warping && g.allowInput && p.dashTime>0 && !p.flip;
        // Catch the visible head and shoulders on an early dash. Running
        // or dashing across the roof still passes safely under the ring.
        if (dashing && near(x,y,r.gate,18,r.smoke?31:19)) {
            transfer(g,set,[79,r.top+192,r.top]);
            set.safe=[79,192];
            return;
        }
        if (r.lastPrism && dashing && near(x,y,r.lastPrism,19,20))
            return refract(g,set,r.lastPrism,0);
        if (!r.bridges || y<960 || y>1200 || (!dashing && !set.spans))return;
        set.spans ||= [];
        for (const [i,switchPoint] of r.bridges.entries()) {
            if(!set.spans[i] && dashing && near(x,y,switchPoint,17,24)) {
                set.spans[i]={at:ig.Timer.time,tiles:0};
                g.kick.play();
                EncoreFeel.pickup(p);
            }
            const span=set.spans[i];
            if(!span)continue;
            const [,,a,b,h]=switchPoint;
            const count=min((b-a)/16,3+floor((ig.Timer.time-span.at)*40));
            // 12 is Impact's pass-through floor. The hand-authored spans
            // cover empty cells only, leaving all stock jumps intact.
            while(span.tiles<count)
                g.collisionMap.data[h/16][a/16+span.tiles++]=12;
        }
    }
    function update(g) {
        const p=g.player, set=g.namedEntities.northSet, r=routes[g.encoreZone];
        if (!set || !p || p._killed || g.boss || !r) return;
        const x=p.pos.x+11, foot=p.pos.y+30, y=foot-15;
        if (p.pos.y < r.top-1) {
            if (r.lastPrism)follow(g,set);
            return mainPath(g,set,r,p,x,y);
        }
        g.screen.x=min(width-320,max(0,x-139));
        g.screen.y=r.top;
        follow(g,set);
        if (p.warping || !g.allowInput) return;
        const v=foot-r.top, cy=v-15;
        const now=ig.Timer.time;
        const deck=r.decks.find(([a,b,h]) => x>=a && x<=b && abs(h-v)<1);
        if (p.standing && deck) {
            // Retry a missed jump from the centre of the last safe platform.
            set.safe=[(deck[0]+deck[1])/2-11,deck[2]];
            if (deck[3]==='dock' && abs(x-855)<25 && ig.input.pressed('up'))
                return transfer(g,set,r.side);
            if (x<66 && ig.input.pressed('up')) {
                g.namedEntities.northBack.checkAgainst=ig.Entity.TYPE.A;
                return transfer(g,set,r.back);
            }
        }
        if (x>1764 && v>90) return transfer(g,set,r.exit);
        if (v>=219) {
            const [sx,sy]=set.safe||[79,192];
            move(p,sx,r.top+sy-30);
            g.screen.x=min(width-320,max(0,sx+11-139));
            set.miss=now;
            g.rim.play();
            EncoreFeel.land(p,true);
            return;
        }
        if (r.smoke) {
            // Test the actual takeoff, including buffered jumps, not just a
            // key edge. Releasing jump early still cuts the boosted arc.
            if (p.vel.y < -185 && p.vel.y > -232 && p.jumpCount===1) {
                for (const [,end,h,type] of r.decks) {
                    if (type!=='vent' || abs(p.last.y+30-r.top-h)>1 ||
                        x<end-54 || x>end+12) continue;
                    p.vel.y=-303;
                    p.airDashUsed=false;
                    set.jet={at:now,x:end-24,y:h};
                    g.kick.play();
                    EncoreFeel.jump(p,true);
                }
            }
        } else if (p.dashTime>0 && !p.flip) {
            const pair=r.prisms.find(q=>near(x,cy,q,19,26));
            if (pair) return refract(g,set,pair,r.top);
        }

        set.notes ||= new Set();
        r.notes.forEach((point,i) => {
            if (set.notes.has(i) || !near(x,cy,point,16,20)) return;
            set.notes.add(i);
            g.gameState.experience+=4;
            p.health=min(g.gameState.maxHealth,p.health+2);
            g.rim.play();
            EncoreFeel.pickup({pos:{x:point[0]-4,y:r.top+point[1]-4},size:{x:8,y:8}});
        });
        if (!Campaign.hasGold(g) && near(x,cy,r.lp,23,27) && Campaign.gold(g)) {
            set.record=now;
            set.recordX=x;
            g.gameItem.play();
            EncoreFeel.pickup(p);
        }
    }

    function rect(c,color,x,y,w,h) {
        c.fillStyle=color;
        c.fillRect(round(x),round(y),w,h);
    }
    function disk(c,color,x,y,r) {
        for(let dy=-r;dy<=r;dy++) {
            const w=round(Math.sqrt(r*r-dy*dy));
            rect(c,color,x-w,y+dy,2*w+1,1);
        }
    }
    function line(c,color,x,y,a,b) {
        const count=max(1,abs(a-x),abs(b-y));
        for(let i=0;i<=count;i++) rect(c,color,x+(a-x)*i/count,y+(b-y)*i/count,1,1);
    }
    function glow(c,color,x,y,r,alpha) {
        const light=c.createRadialGradient(x,y,0,x,y,r);
        light.addColorStop(0,color);
        light.addColorStop(1,color+'00');
        c.save(); c.globalAlpha*=alpha;
        rect(c,light,x-r,y-r,r*2,r*2); c.restore();
    }
    function label(c,text,x,y,color=white) {
        c.save();
        c.scale(.5,.5);
        c.font='14px Bits';
        c.textAlign='center';
        const w=round(c.measureText(text).width/2)+11;
        rect(c,ink,x*2-w,y*2-12,w*2,23);
        rect(c,color,x*2-w-2,y*2-12,3,23);
        c.fillStyle=color;
        c.fillText(text,x*2,y*2+5);
        c.restore();
    }
    function chevron(c,x,y,color) {
        for (let i=0;i<5;i++) {
            rect(c,color,x+i,y-4+i,3,1);
            rect(c,color,x+i,y+4-i,3,1);
        }
    }
    function ring(c,x,y,color,t) {
        glow(c,color,x,y,38,.56);
        for(const [radius,tint] of [[21,ink],[19,'#a24939'],[18,'#382439'],[16,color],[14,ink]])
            disk(c,tint,x,y,radius);
        for(let i=0;i<12;i++) {
            const a=i*PI/6+t*1.4;
            const dx=cos(a), dy=sin(a);
            rect(c,i%3?ink:'#fcdc77',x+18*dx-1,y+18*dy-1,3,3);
            line(c,'#9b4937',x+13*dx,y+13*dy,x+9*cos(a+.32),y+9*sin(a+.32));
        }
        chevron(c,x-7,y,white);
        chevron(c,x+1,y,color);
    }
    function prism(c,x,y,color,t) {
        glow(c,color,x,y,32,.42);
        const warm=color===gold;
        for(let j=-23;j<=23;j++) {
            const w=round((23-abs(j))*.61);
            rect(c,ink,x-w-2,y+j,2*w+5,1);
            rect(c,color,x-w,y+j,2*w+1,1);
            if(w>2)rect(c,warm?'#945020':j<0?'#24476e':'#19254c',x-w+2,y+j,2*w-3,1);
            if(w>3)rect(c,'#0c153a',x-w+3,y+j,2*w-6,1);
        }
        // Tall opposing facets and side brackets keep the gate legible
        // even when a pellet crosses the arrows through its centre.
        for(const s of [-1,1]) {
            for(let j=0;j<10;j++) {
                const w=min(4,j,9-j);
                rect(c,color,x-w,y+s*(10+j),2*w+1,1);
                rect(c,warm?'#ff872f':'#3297bd',x,y+s*(10+j),w+1,1);
                rect(c,white,x-w,y+s*(10+j),1,1);
            }
            const edge=x+s*17;
            rect(c,ink,edge-1,y-6,3,13);
            rect(c,color,edge,y-5,1,11);
            for(const v of [-1,1]) {
                line(c,ink,edge,y+v*7,edge-s*4,y+v*11);
                line(c,color,edge,y+v*6,edge-s*4,y+v*10);
                rect(c,white,x+s*10-1,y+v*7,3,1);
            }
        }
        chevron(c,x-6,y,white);
        chevron(c,x+1,y,color);
        for(let i=0;i<4;i++) {
            const h=(t*18+13*i)%40;
            rect(c,color,x+(i%2?1:-1)*16,y+19-h,1,3);
        }
        const v=round((t*19)%42)-21;
        rect(c,white,x+round((23-abs(v))*.61)-1,y+v,3,2);
    }
    function record(c,x,y,t,owned) {
        if(owned) {
            for(let i=0;i<24;i++)rect(c,'#ffe89780',x+cos(PI*i/12)*10,y+sin(PI*i/12)*10,1,1);
            disk(c,'#ffe89780',x,y,2);
            return;
        }
        y+=round(2*sin(4*t));
        glow(c,gold,x,y,30,.62);
        for(const [r,color] of [[13,ink],[11,'#f07b32'],[10,gold],[9,'#cd5b24'],[8,gold],
                                 [6,'#f59427'],[5,white],[4,'#882f46'],[2,ink],[1,white]])
            disk(c,color,x,y,r);
        for (let i=0;i<2;i++) {
            const a=t*1.4+PI*i;
            for(let r=5;r<=10;r++)rect(c,white,x-1+cos(a)*r,y-1+sin(a)*r,2,2);
        }
        for(let i=0;i<4;i++) {
            const a=t+i*PI/2;
            rect(c,white,x+cos(a)*16,y+sin(a)*16,1,2);
        }
    }
    function note(c,x,y,t) {
        y+=round(2*sin(t*3+x));
        glow(c,mint,x,y,12,.34);
        for(const [d,color] of [[1,ink],[0,mint]]) {
            disk(c,color,x-2,y+3,d+2);
            rect(c,color,x-d,y-5-d,2+2*d,9+2*d);
            rect(c,color,x+1-d,y-5-d,3+2*d,3+2*d);
            rect(c,color,x+3-d,y-4-d,2+2*d,3+2*d);
        }
        rect(c,white,x-3,y+2,2,1);
    }

    // The setpieces sit between the parallax layers and the actors. Keep the
    // bright rim tied to the collision surface even on half-pixel pans.
    function steel(c,x,end,y,type,t) {
        const w=end-x, thin=type==='thin';
        if(!thin && type!=='dock') {
            for(const u of [x+7,end-11]) {
                rect(c,'#130e25',u,y+8,5,219-y);
                rect(c,'#53303c',u+1,y+8,2,219-y);
                for(let j=y+18;j<214;j+=22) {
                    rect(c,ink,u-2,j,9,4);
                    rect(c,'#72403e',u-1,j+1,7,1);
                }
            }
        }
        rect(c,ink,x-1,y,w+2,thin?11:17);
        rect(c,'#953937',x+1,y+3,w-2,thin?5:12);
        for(let i=x;i<end;i+=16) {
            rect(c,thin?'#301c34':'#20182d',i+1,y+5,14,thin?4:9);
            if(thin) {
                for(let d=0;d<12;d+=4)rect(c,'#935036',i+d+2,y+5,2,3);
            } else {
                line(c,'#603043',i+1,y+5,i+14,y+13);
                line(c,'#8f4340',i+1,y+12,i+14,y+5);
                rect(c,'#d35b40',i,y+6,1,5);
            }
            rect(c,'#e88a49',i+2,y+3,11,1);
        }
        rect(c,white,x,y,w,1);
        rect(c,'#ffaa40',x,y+1,w,2);
        for(const i of [x,end-5]) {
            rect(c,'#351f34',i,y+2,5,thin?7:12);
            rect(c,'#99503a',i+1,y+3,3,4);
            rect(c,white,i+2,y+4,1,1);
        }
        if(!thin)rect(c,'#6f3644',x+5,y+14,w-10,1);
        if(w>=96 || thin) {
            const u=x+5+floor((w-15)*((t*.42+x*.1)%1));
            rect(c,'#ffffff',u,y,5,2);
        }
    }
    function turbine(c,x,y,t) {
        for(const [d,color] of [[13,ink],[12,'#743844'],[10,'#281a33'],[9,'#d34835']])
            disk(c,color,x,y,d);
        for(let i=0;i<6;i++) {
            const a=t*4+i*PI/3;
            for(let d=3;d<=9;d++) {
                const phase=a+d*.054;
                rect(c,ink,x+cos(phase)*d-1,y+sin(phase)*d-1,3,3);
            }
            rect(c,'#ffaf48',x+cos(a-.22)*11,y+sin(a-.22)*11,1,1);
        }
        disk(c,ink,x,y,4);disk(c,'#99604d',x,y,2);rect(c,white,x-1,y-1,1,1);
    }
    function vent(c,x,y,t,jet) {
        const age=jet?.x===x?ig.Timer.time-jet.at:9;
        const impulse=age<.46 && !EncoreFeel.reduced()?1-age/.46:0;
        const heat=32+round(impulse*54);
        const column=c.createLinearGradient(0,y-heat-17,0,y);
        column.addColorStop(0,'#ff9b4100');column.addColorStop(.72,'#ff813638');column.addColorStop(1,'#ffd6538c');
        rect(c,column,x-20,y-heat-17,40,heat+17);
        for(let k=0;k<14;k++) {
            const d=(t*62+17*k)%heat;
            rect(c,k%3?gold:'#ff6551',x-22+(k*13)%42,y-2-d,k%4?1:2,2+(k%4));
        }
        // The arrows travel in the actual launch direction.
        for(let i=0;i<3;i++) {
            const lift=(i*10+t*20)%30;
            const color=lift>21?'#ffad4a':white;
            for(let dx=-5;dx<=5;dx++) {
                rect(c,'#562234',x+dx,y-11-lift+abs(dx),1,4);
                rect(c,color,x+dx,y-10-lift+abs(dx),1,2);
            }
        }
        rect(c,ink,x-25,y,50,15);
        rect(c,gold,x-24,y,48,3);
        for(let i=-24;i<20;i+=8)
            for(let j=0;j<5;j++)rect(c,'#f29a2c',x+i+j,y+4+j,4,1);
        for(const u of [x-12,x+12])turbine(c,u,y+19,t);
        rect(c,white,x-24,y,48,1);
    }
    function glass(c,x,end,y,type,t) {
        const w=end-x, thin=type==='thin', rim=thin?'#ffd57a':'#66f5ed';
        rect(c,ink,x-1,y,w+2,16);
        rect(c,'#15264e',x,y+3,w,11);
        for(let i=x;i<end;i+=16) {
            const id=(i+y)/16%5;
            // Recessed prisms alternate with broad, bevelled panes.
            rect(c,'#236595',i+1,y+4,15,9);
            rect(c,'#3487b0',i+1,y+4,15,1);
            rect(c,'#162748',i+1,y+12,15,1);
            for(let d=0;d<7;d++) {
                rect(c,'#338bad',i+1,y+5+d,8-d,1);
                rect(c,'#224679',i+15-d,y+5+d,d+1,1);
            }
            if(id===0||id===2) {
                for(let d=-5;d<=5;d++) {
                    const k=5-abs(d);
                    rect(c,'#0d2048',i+7-k,y+8+d,3+k*2,1);
                    if(!k)continue;
                    rect(c,d<0?'#65c9d7':'#27809c',i+8-k,y+8+d,k+1,1);
                    rect(c,d<0?'#427daa':'#255285',i+9,y+8+d,k,1);
                }
                rect(c,thin?gold:'#aeffeb',i+7,y+7,3,2);
                rect(c,white,i+8,y+6,1,2);
            } else {
                line(c,'#14335d',i+3,y+11,i+10,y+4);
                line(c,'#559bc2',i+4,y+11,i+11,y+4);
                line(c,'#7bc6d4',i+9,y+6,i+11,y+4);
                if(id===1)line(c,'#4497ad',i+7,y+11,i+14,y+4);
                rect(c,'#4976aa',i+11,y+11,4,1);
            }
            rect(c,'#081e42',i,y+3,1,10);
            rect(c,'#77c9cc',i+1,y+5,1,3);
            rect(c,'#245c89',i+2,y+13,13,1);
            if(thin)rect(c,rim,i+3,y+14,11,1);
        }
        rect(c,'#d9fffa',x,y,w,1);rect(c,'#65f5ed',x,y+1,w,1);
        rect(c,'#248da7',x,y+2,w,1);
        const px=round((t*42+x)%(w+18))-9;
        for(let j=0;j<12;j++) {
            const a=px-round(j*.75);
            if(a>=0 && a<w-7)rect(c,j<2?'#ffffff':'#c1ffff52',x+a,y+j,7,1);
        }
        for(const i of [x,end-6]) {
            rect(c,'#081c46',i,y+2,6,13);
            rect(c,'#307297',i+1,y+3,4,10);
            rect(c,'#508fa6',i+1,y+3,1,7);
            rect(c,'#103460',i+2,y+4,2,8);
            rect(c,rim,i+2,y+4,2,3);
        }
        if(thin||x===16||type==='dock'||end===width-16)return;
        for(const i of [x+10,end-11]) {
            const length=8+i%7;
            for(let dy=0;dy<length;dy++){
                const d=round(5*(1-dy/length));
                rect(c,ink,i-d-1,y+15+dy,d*2+3,1);
                rect(c,dy<5?'#25669b':'#27989e',i-d,y+15+dy,d+1,1);
                rect(c,'#16395c',i+1,y+15+dy,d,1);
                if(dy>1)rect(c,'#4eacc6',i-d,y+15+dy,1,1);
            }
        }
    }
    function doorway(c,x,y,color,exit,t) {
        glow(c,color,x,y-19,31,.37);
        rect(c,ink,x-15,y-37,30,37);
        rect(c,'#26213b',x-12,y-36,24,36);
        for(let j=0;j<5;j++)rect(c,'#14112c',x-12,y-32+6*j,24,4);
        for(const dx of [-16,12]) {
            rect(c,ink,x+dx,y-34,5,34);
            rect(c,color,x+dx+1,y-33,2,28);
            for(let j=0;j<3;j++)rect(c,'#393147',x+dx,y-8-10*j,4,3);
        }
        rect(c,color,x-13,y-36,26,2);
        rect(c,color,x-11,y-2,22,2);
        const pulse=round(2*sin(5*t));
        if(exit) {
            chevron(c,x-8+pulse,y-18,color);
            chevron(c,x+pulse,y-18,white);
        } else {
            rect(c,color,x-1,y-20+pulse,3,9);
            for(let dx=-5;dx<=5;dx++)rect(c,white,x+dx,y-24+pulse+abs(dx),1,3);
        }
    }
    function fluid(c,r,scroll,t) {
        // Hide the safety row of collision tiles under the hazard surface.
        const molten=r.smoke;
        const grad=c.createLinearGradient(0,204,0,height);
        grad.addColorStop(0,molten?'#ff481300':'#4185ff00');
        grad.addColorStop(.45,molten?'#ff481372':'#287be480');
        grad.addColorStop(1,molten?'#fa4717':'#1c2554');
        rect(c,grad,0,204,320,36);
        for(let x=0;x<320;x+=2) {
            const u=x+scroll;
            const y=round(219+2*sin(t*3+u*.12)+sin(u*.041-t*2));
            rect(c,molten?'#c63036':'#18508b',x,y,2,240-y);
            rect(c,molten?'#f66029':'#2481ae',x,y,2,6+floor(2*cos(u*.06+t*4)));
            rect(c,molten?'#ffcc42':'#4bdacf',x,y,2,3);
            if(sin(u*.13+t*4)>.1)rect(c,molten?'#fff387':'#b7fff5',x,y,2,1);
        }
        for(let i=0;i<35;i++) {
            const u=(i*97+1920-floor(scroll))%320;
            const d=(t*(18+i%7)+i*29)%39;
            if(molten)rect(c,i%3?gold:'#fe7a3c',u,220-d,1+(i%2),1+(i%3));
            rect(c,molten?'#ff8b38':'#5acfe7',u,225+(i*37)%15,2+i%7,1);
        }
    }
    function panels(c,scroll,t) {
        // A grove of hanging mirrors at a slower depth than the bridge.
        for(let n=0;n<6;n++) {
            const x=70+n*233-round(scroll*.57);
            if(x< -60 || x>380)continue;
            const y=39+(n*11)%37;
            for(const dx of [-21,21]) {
                rect(c,'#0f1c3f',x+dx,0,2,y+12);
                rect(c,'#455d89',x+dx,0,1,y+12);
            }
            for(let dy=0;dy<108;dy++) {
                const w=min(29,round(min(dy,108-dy)*1.5));
                rect(c,'#0a153c',x-w-2,y+dy,w*2+4,1);
                rect(c,'#375a82',x-w,y+dy,w*2,1);
                if(w<4)continue;
                rect(c,'#112349',x-w+1,y+dy,w*2-2,1);
                const high=dy<54;
                rect(c,high?'#214977':'#18375d',x-w+3,y+dy,w*2-6,1);
                rect(c,high?'#1e385e':'#122951',x-w+3,y+dy,w-3,1);
                if(w>7)rect(c,'#38577c',x+(high?-w+2:w-3),y+dy,1,1);
            }
            // Each pane catches a different stretch of the spires and lake.
            disk(c,'#2a5480',x+7,y+37,11);
            disk(c,'#35648b',x+7,y+37,7);
            for(let j=0;j<8;j++) {
                const left=x-25+6*j, h=8+((j*13+n*11)%24);
                for(let b=0;b<6;b++) {
                    const z=h-abs(3-b)*3;
                    rect(c,b<3?'#102548':'#18305a',left+b,y+57-z,1,z);
                    rect(c,'#122950',left+b,y+59,1,floor(z*.7));
                }
                rect(c,'#2b507a',left+4,y+57-h+5,1,6);
                rect(c,'#315477',left+1,y+61+j%4*3,4,1);
            }
            for(let j=-24;j<=24;j++) {
                const v=floor((t*12-j*1.2+n*33)%120+120)%120-10;
                if(v>18&&v<77) {
                    rect(c,'#89d9ff1c',x+j,y+v,1,8);
                    rect(c,'#89d9ff33',x+j,y+v+10,1,2);
                }
            }
            for(const dy of [13,95]) {
                rect(c,'#122143',x-6,y+dy-1,13,3);
                rect(c,'#42779b',x-1,y+dy-2,3,5);
            }
        }
    }
    function double(c,p,tile,x,y,alpha) {
        const image=p.animSheet.image, s=ig.system.scale;
        c.save();
        c.globalAlpha=alpha;
        c.drawImage(image.data,(tile*32%image.width)*s,floor(tile*32/image.width)*40*s,
            32*s,40*s,round(x)-13,round(y)-25,32,40);
        c.restore();
    }
    function echo(c,g,q,scroll,t) {
        const [x,y,ox,oy,color]=q;
        if(x>scroll+355 || ox<scroll-45)return;
        for(let i=0;i<8;i++){
            const d=((t*.7+i/8)%1);
            rect(c,color+'8c',x+19+(ox-x-32)*d,y+(oy-y)*d,2,1);
        }
        // Preview the outlet with the player's own live animation.
        const p=g.player;
        if(p && p.pos.x+11<x && p.currentAnim) {
            double(c,p,p.currentAnim.tile,ox,oy,.32);
            rect(c,color,ox-8,oy+15,17,1);
            rect(c,color,ox-5,oy+17,11,1);
        }
        prism(c,x,y,color,t);
    }
    function title(c,r) {
        c.save();
        c.scale(.5,.5);
        rect(c,ink,43,86,166,39);
        rect(c,r.color,43,86,5,39);
        rect(c,r.color,51,86,2,39);
        c.font='27px Poster';c.textAlign='center';c.fillStyle=white;
        c.fillText(r.name,130,115,141);
        c.restore();
    }
    function gearSwitches(c,set,r,view,t) {
        if(view.y!==960)return;
        c.save();
        c.translate(-view.x,-view.y);
        for (const [i,[x,y,a,b,h]] of r.bridges.entries()) {
            const span=set.spans?.[i];
            if(span) {
                const right=a+16*span.tiles;
                if(right>view.x && a<view.x+320)steel(c,a,right,h,'thin',t);
                if(right<b)glow(c,gold,right,h,19,.85);
            } else {
                for(let u=a;u<b;u+=16) {
                    rect(c,'#ffd6827b',u,h,10,1);
                    rect(c,'#ffb04558',u+1,h+2,4,1);
                }
            }
            if(x<view.x-18||x>view.x+338)continue;
            const color=span?mint:gold;
            glow(c,color,x,y,22,.38);
            turbine(c,x,y,t);
            rect(c,ink,x-7,y-6,15,13);
            chevron(c,x-6,y,white);
            chevron(c,x,y,color);
            if(!span&&x-view.x>55&&x-view.x<265)label(c,'DASH FOR BRIDGE',x,1143,color);
        }
        c.restore();
    }
    function scenery(g,set) {
        const r=routes[set.key], c=ig.system.context, view=g._rscreen;
        const t=EncoreFeel.reduced()?0:ig.Timer.time;
        c.save(); c.scale(ig.system.scale,ig.system.scale);
        c.imageSmoothingEnabled=false;
        if (view.y!==r.top) {
            if(r.bridges)gearSwitches(c,set,r,view,t);
            if(r.lastPrism && view.y===784) {
                c.save();
                c.translate(-view.x,-view.y);
                echo(c,g,r.lastPrism,view.x,t);
                c.restore();
            }
            const [u,v]=r.gate, x=u-view.x, y=v-view.y;
            if (x>-50 && x<420 && y>20 && y<220) {
                const [sx,sy]=r.takeoff;
                for(let i=0;i<8;i++) {
                    const f=i/9;
                    rect(c,gold,sx-view.x+f*(u-sx),sy-view.y-9-(sy-9-v)*(1-(1-f)**2),2,2);
                }
                (r.smoke?ring:prism)(c,x,y,r.color,t);
                const pad=r.smoke?41:29;
                if(x>pad&&x<320-pad)label(c,r.smoke?'DASH AT PEAK':'DASH IN',x,y-34,gold);
            }
            c.restore();
            return;
        }
        const scroll=view.x;
        if(!r.smoke)panels(c,scroll,t);
        fluid(c,r,scroll,t);
        c.translate(-scroll,0);
        for(const [a,b,h,type] of r.decks) {
            if(b<scroll-10||a>scroll+330)continue;
            if(g.originalArt)rect(c,r.color,a,h,b-a,1);
            else (r.smoke?steel:glass)(c,a,b,h,type,t);
            if(type==='vent')vent(c,b-24,h,t,set.jet);
        }
        if(r.prisms)for(const q of r.prisms)echo(c,g,q,scroll,t);
        if(scroll<21) {
            c.save();c.globalAlpha=min(1,(21-scroll)/12);title(c,r);c.restore();
        }
        for(const [x,y,s] of r.cues) {
            const w=s.length*3+6;
            if(x>scroll+w&&x<scroll+320-w)label(c,s,x,y,r.color);
        }
        for(const [x,y,text] of [[43,192,'↑ BACK'],[855,176,r.smoke?'↑ STOCK':'↑ TOWER'],[1768,r.smoke?176:160,'EXIT →']]) {
            if(x<scroll-32||x>scroll+350)continue;
            doorway(c,x,y,r.color,x>1700,t);
            if(x>scroll+28&&x<scroll+292)label(c,text,x,y-47,white);
        }
        r.notes.forEach(([x,y],i)=>{
            if(!set.notes?.has(i)&&x>scroll-12&&x<scroll+332)note(c,x,y,t);
        });
        if(abs(r.lp[0]-scroll-160)<198)record(c,...r.lp,t,Campaign.hasGold(g));
        c.restore();
    }
    function draw(g) {
        const set=g.namedEntities.northSet;
        if(!set)return;
        const c=ig.system.context, now=ig.Timer.time, view=g._rscreen, r=routes[set.key];
        const quiet=EncoreFeel.reduced();
        c.save();
        c.scale(ig.system.scale,ig.system.scale);
        if(!quiet && now-set.shift<.22) {
            const k=1-(now-set.shift)/.22;
            for(let y=0;y<240;y+=8) {
                const w=round(k*(12+(y*73)%48));
                rect(c,r.color+'4c',0,y,w,3);rect(c,r.color+'4c',320-w,y,w,3);
            }
        }
        const ripple=set.echo;
        if(!quiet && ripple && now-ripple.at<.32) {
            const [x,y,ox,oy,color]=ripple.pair;
            const step=(now-ripple.at)/.32;
            c.save();c.translate(-view.x,ripple.top-view.y);
            c.globalAlpha=1-step;
            for(let i=0;i<15;i++) {
                const u=step+(1-step)*i/15;
                const v=6*sin(i*8+step*PI*2);
                rect(c,i%2?white:color,x+(ox-x)*u,y+(oy-y)*u+v,2+i%5,2);
            }
            // The final pair spans almost a screen. Lead the afterimages
            // until the live player reaches the frame again.
            const p=g.player;
            if(!ripple.top && p && p.pos.x-view.x>311) {
                const u=min(1,(now-ripple.at)*12);
                const dx=x+(p.pos.x+11-x)*u, dy=y+(p.pos.y+15-y)*u;
                c.globalAlpha=1;
                rect(c,color,dx-31,dy-8,28,1);
                rect(c,white,dx-37,dy+1,29,1);
                rect(c,color,dx-22,dy+9,18,2);
                double(c,p,28,dx,dy,1);
            }
            c.restore();
        }
        if(!quiet && now-set.record<.64) {
            const age=(now-set.record)/.64;
            c.save();c.translate(set.recordX-view.x,r.top+r.lp[1]-view.y);
            c.globalAlpha=1-age;
            for(let i=0;i<24;i++) {
                const a=i*PI/12, d=12+(36+i%3*13)*age;
                const x=cos(a)*d,y=sin(a)*d+20*age*age;
                rect(c,i%3?gold:white,x-2,y,5,1);
                rect(c,i%3?gold:white,x,y-2,1,5);
            }
            c.restore();
        }
        const split=g.splitCard;
        const slot=split && now-split.at<1.65 ? (split.left?211:109) : 160;
        if(now-set.record<1.7)label(c,'GOLD RECORD   +1 POINT',slot,214,gold);
        if(now-set.miss<.55)label(c,'RETRY',slot,214);
        c.restore();
    }
    return {build,update,draw};
})();
