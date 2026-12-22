/* Language Arts Encore • layered pixel scenery.
 * Positions are in native game pixels. Keep the original collision surfaces,
 * props and actors in their own draw passes. */
(function (root) {
    'use strict';

    const W = 320, H = 240;
    const reduce = root.Studio.motion;
    const time = () => reduce.matches ? 0 : ig.Timer.time;
    const { floor, round, sin, cos, max, min, abs, PI } = Math;
    const wrap = (x, span) => ((x % span) + span) % span;
    const random = seed => {
        let state = seed | 0;
        return n => {
            state = (Math.imul(1664525, state) + 1013904223) | 0;
            return floor((state >>> 0) * n / 4294967296);
        };
    };

    function rectangle(c, color, x, y, w, h) {
        c.fillStyle = color;
        c.fillRect(round(x), round(y), w, h);
    }

    function disk(c, color, x, y, r) {
        c.fillStyle = color;
        for (let dy = -r; dy <= r; dy++) {
            const dx = round(Math.sqrt(r*r - dy*dy));
            c.fillRect(round(x) - dx, round(y) + dy, 2*dx + 1, 1);
        }
    }

    function glow(c, x, y, r, color, alpha) {
        const gradient = c.createRadialGradient(x,y,0, x,y,r);
        gradient.addColorStop(0, color);
        gradient.addColorStop(1, color + '00');
        c.save();
        c.globalAlpha *= alpha;
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = gradient;
        c.fillRect(x-r, y-r, r*2, r*2);
        c.restore();
    }

    function begin(c) {
        c.save();
        c.imageSmoothingEnabled = false;
        c.scale(ig.system.scale,ig.system.scale);
    }

    // Impact rounds a map tile's screen-space position, but rounds the
    // camera first for actors. The difference is visible on half-pixel pans.
    const mapScroll = n => -ig.system.getDrawPos(-n)/ig.system.scale;
    function alignActors(c,game,x,y) {
        if(game._rscreen) c.translate(x-game._rscreen.x,y-game._rscreen.y);
    }

    // Paint the distant scenery once per stage. All layers tile on X.
    const palettes = {
        'media/newtiles.png': {
            id:'base', sky:['#090e28','#122354','#384180','#c87596','#f6ab91'],
            far:'#533e72', mid:'#292853', near:'#131631', lamp:'#ffc98b', edge:'#62dcf2'
        },
        'media/laserman.png': {
            id:'laser', sky:['#0b0727','#2c0d54','#731475','#ec397b','#ff9390'],
            far:'#901c75', mid:'#48125d', near:'#170e38', lamp:'#ff8698', edge:'#ff8acb'
        },
        'media/mirrorman.png': {
            id:'mirror', sky:['#161740','#343c83','#347dab','#3abba8','#7deccb'],
            far:'#2e81a2', mid:'#194d86', near:'#122852', lamp:'#82fff2', edge:'#a7fbff'
        },
        'media/smokeman_level.png': {
            id:'smoke', sky:['#210f2b','#5c2142','#b43547','#fc7941','#ffd17c'],
            far:'#ac4242', mid:'#6c273a', near:'#321631', lamp:'#ffaa49', edge:'#ffbd71'
        },
        'media/shadowarena_test.png': {
            id:'shadow', sky:['#100f2d','#282054','#574176','#966391','#ef97a2'],
            far:'#5f457a', mid:'#342553', near:'#1e173b', lamp:'#fbbbc2', edge:'#a7f6c7'
        }
    };
    const mapOf = game => game.backgroundMaps.find(m => /^(foreground|platforms)$/i.test(m.name));
    const cache = new Map();
    function layer(w,h,render) {
        const surface = document.createElement('canvas');
        surface.width = w;
        surface.height = h;
        const c = surface.getContext('2d');
        c.imageSmoothingEnabled = false;
        render(c);
        return surface;
    }

    function shift(c, tile, x, y) {
        const start = -wrap(round(x),tile.width);
        c.drawImage(tile,start,y);
        if (start+tile.width < W) c.drawImage(tile,start+tile.width,y);
    }

    function stroke(c, color, x0,y0,x1,y1) {
        const d = max(abs(x1-x0),abs(y1-y0),1);
        c.fillStyle = color;
        for(let i=0;i<=d;i++)
            c.fillRect(round(x0+i*(x1-x0)/d),round(y0+i*(y1-y0)/d),1,1);
    }

    // Mirror Zone. The face of every tower is split into shaded and silvered
    // facets, then reflected into the water from the current parallax frame.
    function ring(c,x,y,r,color,thickness=1) {
        c.fillStyle=color;
        for(let j=0;j<=r;j++) {
            const d=round(Math.sqrt(r*r-j*j));
            if(d<j) break;
            for(const a of [-1,1]) for(const b of [-1,1]) {
                c.fillRect(x+a*j,y+b*d-(b>0?thickness-1:0),1,thickness);
                c.fillRect(x+b*d-(b>0?thickness-1:0),y+a*j,thickness,1);
            }
        }
    }
    function glassMoon(c,x,y) {
        glow(c,x,y,66,'#63d7ee',.34);
        ring(c,x,y,34,'#91fffca1');
        ring(c,x,y,38,'#91fffca0');
        for(let i=0;i<16;i++) {
            const a=i*PI/8;
            const u=x+round(cos(a)*36),v=y+round(sin(a)*36);
            rectangle(c,'#e0fff8c9',u-1,v-1,2,2);
        }
        for(let dy=-27;dy<=27;dy++) {
            const width=round(Math.sqrt(27*27-dy*dy));
            const tip=round((27-abs(dy))*.68);
            rectangle(c,dy<0?'#5adad2':'#408dcb',x-width,y+dy,width*2+1,1);
            rectangle(c,dy<0?'#d3fff2':'#85ece6',x-tip,y+dy,tip,1);
            rectangle(c,dy<0?'#98f7ed':'#6bc8d7',x,y+dy,tip,1);
            if(dy<0) rectangle(c,'#82b6ee',x+tip,y+dy,width-tip,1);
        }
        ring(c,x,y,27,'#b2fff8');
        stroke(c,'#e8fff3',x,y-25,x,y+26);
        stroke(c,'#ffffff8a',x-25,y,x+25,y);
        glow(c,x-16,y-12,21,'#bafffc',.42);
    }
    function towers(c,p,depth,rng) {
        const wall=[p.far,p.mid,p.near][depth];
        const near=depth===2;
        for(let x=0;x<640;) {
            const w=10+rng(12)+depth*6;
            const height=rng(26)+(rng(4)===0?rng(44):0);
            const top=110+21*depth-height;
            const ridge=x+round(w*(rng(2)?.65:.4));
            const tip=10+depth*7+rng(20);
            rectangle(c,wall,x,top,w,H-top);
            for(let i=x;i<x+w;i++) {
                const d=i<ridge?(i-x)/(ridge-x):(x+w-1-i)/(x+w-ridge);
                const dy=round(d*tip);
                rectangle(c,wall,i,top-dy,1,dy);
                rectangle(c,i<=ridge?'#6bf0df2b':'#130c5b40',i,top-dy,1,H);
                const shadow=round((1-d)*tip*.54);
                rectangle(c,'#0c124138',i,top-dy,1,shadow);
            }
            stroke(c,'#a2fff86b',x,top,ridge,top-tip);
            rectangle(c,'#b2ffff75',ridge,top-tip,1,min(50,tip+13));
            if(rng(3)===0) {
                const length=5+rng(12);
                rectangle(c,wall,ridge,top-tip-length,1,length);
                rectangle(c,'#96e9fbc1',ridge,top-tip-length,1,2);
            }
            if(near) {
                for(let k=0;k<12;k++) {
                    const n=top+6+k*4;
                    rectangle(c,'#0a1e4a55',x,n,w,1);
                    if(rng(3)===1)rectangle(c,'#71f3ec45',ridge+2,n-2,3,1);
                }
                for(let k=0;k<5;k++) {
                    stroke(c,'#9bffef18',x,top+29+k,ridge,top+29+k-(ridge-x));
                }
            } else {
                for(let i=x+2;i<x+w-2;i+=4) {
                    if(rng(4))rectangle(c,'#65f1ea4b',i,top+3,1,3+rng(21));
                }
            }
            x+=w+3+rng(7+depth*10);
        }
    }

    function aurora(c) {
        for(let x=0;x<640;x++) {
            const y=round(45+14*sin(x*PI/160)+6*cos(x*PI/40));
            const strength=.08+.07*sin(x*PI/80);
            for(let k=0;k<13;k++) {
                c.globalAlpha=strength*(1-k/13);
                rectangle(c,'#78fad4',x,y-3*k,1,3);
            }
            c.globalAlpha=strength*1.5;
            rectangle(c,'#caffeb',x,y,1,2);
        }
        c.globalAlpha=1;
    }

    function prism(c,x,y,w,h,light,mid,dark) {
        for(let i=-h;i<=h;i++) {
            const r=round((h-abs(i))*w/h);
            rectangle(c,i<0?light:mid,x-r,y+i,r,1);
            rectangle(c,i<0?mid:dark,x,y+i,r+1,1);
        }
        rectangle(c,light,x,y-h,1,2*h);
    }

    function gallery(c) {
        for(const x of [0,245,442]) {
            const w=x===245?22:14;
            rectangle(c,'#080f30',x,0,w,H);
            rectangle(c,'#152752',x+1,0,w-2,H);
            rectangle(c,'#315078',x+2,0,2,H);
            rectangle(c,'#223f63',x+w-4,0,2,H);
            rectangle(c,'#102142',x+5,0,w-10,H);
            for(let n=0;n<5;n++) {
                const y=n*58-3;
                rectangle(c,'#0a173b',x-2,y,w+4,8);
                rectangle(c,'#244572',x-2,y+1,w+4,5);
                rectangle(c,'#4488a7',x-2,y+1,w+4,1);
                rectangle(c,'#2b718f',x+w/2-1,y+12,2,41);
                prism(c,x+w/2,y+28,5,9,'#4198ad','#285884','#1a3764');
            }
            for(let i=0;i<54;i++) {
                const d=round((53-i)*(53-i)/70);
                rectangle(c,'#172a56',x+w+i,0,1,d+17);
                rectangle(c,'#1e4d78',x+w+i,d+15,1,3);
                rectangle(c,'#52869f',x+w+i,d+18,1,1);
            }
        }
        rectangle(c,'#0b1738',0,0,640,16);
        rectangle(c,'#315175',0,15,640,2);
        for(let i=0;i<16;i++) {
            const x=76+(i%5)*107, y=21+floor(i/5)*47;
            const width=i%3===0?11:5;
            for(let j=0;j<51;j++) {
                rectangle(c,'#baffef0c',x-j,y+j,width,1);
                rectangle(c,'#baffef13',x-j+width+3,y+j,2,1);
            }
        }
    }
    function sea(c,scene,water,t) {
        const h=H-water;
        for(let y=0;y<h;y+=2) {
            const ripple=round((1+y*.033)*(sin(y*.8+t*1.5)+cos(y*.48+t*2.3)));
            const sourceY=water-1-round(y*.71);
            c.drawImage(scene,0,sourceY,W,2,ripple-4,water+y,W+8,2);
        }
        const g=c.createLinearGradient(0,water,0,H);
        g.addColorStop(0,'#17326277');
        g.addColorStop(.35,'#172957bf');
        g.addColorStop(1,'#0d1739ef');
        rectangle(c,g,0,water,W,h);
        for(let i=0;i<75;i++) {
            const u=wrap(i*97+sin(t+i)*2,325)-3;
            const v=water+wrap(i*31,h);
            rectangle(c,i%6===1?'#8bf3ef47':'#357bb854',u,v,3+i%11,1);
        }
    }
    // A muted, mirrored wall for the duel. The center of the room is lower
    // contrast than the side frames so the boss and its decoys remain clear.
    function mirrorHall(c) {
        rectangle(c,'#0b1535',0,0,640,H);
        for(let i=0;i<9;i++) {
            const x=20+72*i;
            rectangle(c,'#213458',x,28,68,161);
            rectangle(c,'#0c1837',x+2,30,64,157);
            rectangle(c,'#33677c',x+3,31,62,155);
            rectangle(c,'#102646',x+4,32,60,153);
            for(let j=0;j<58;j++) {
                const dy=i%2?57-j:j;
                rectangle(c,'#4fa7ab16',x+5+j,51+dy,1,22);
                rectangle(c,'#72e3dc20',x+5+j,75+dy,1,3);
                rectangle(c,'#376b8e3d',x+5+j,81+dy,1,11);
            }
            prism(c,x+34,110,26,55,'#31577a','#22426e','#102348');
            prism(c,x+34,110,18,42,'#204363','#1a3459','#102042');
            prism(c,x+34,110,6,20,'#4790a3','#275780','#16325e');
        }
        disk(c,'#0b122d',224,108,77);
        for(const r of [56,62,67,74])ring(c,224,108,r,'#295779',r%2?1:2);
        for(let i=0;i<20;i++) {
            const a=i*PI/10;
            stroke(c,'#298494',round(224+63*cos(a)),round(108+63*sin(a)),
                round(224+73*cos(a)),round(108+73*sin(a)));
        }
        prism(c,224,108,43,51,'#31557a','#254572','#193561');
        prism(c,224,108,21,40,'#569daf','#286589','#1d3c64');
        glow(c,218,96,65,'#3e98b8',.19);
        rectangle(c,'#100f33af',0,0,640,H);
    }
    const glassPattern=layer(128,64,c=>{
        const rng=random(525);
        for(let i=0;i<8;i++) for(let j=0;j<4;j++) {
            const x=16*i,y=16*j;
            rectangle(c,'#0d1e44',x,y,16,16);
            rectangle(c,'#2966a8',x,y,15,15);
            rectangle(c,'#17325f',x+1,y+1,14,14);
            rectangle(c,'#235490',x+2,y+2,12,12);
            rectangle(c,'#4cb3c5',x+1,y+1,5,1);
            rectangle(c,'#296dac',x+1,y+2,1,10);
            rectangle(c,'#0e1735',x+2,y+14,12,1);
            rectangle(c,'#117794',x+14,y+10,1,4);
            for(let k=0;k<12;k++) {
                rectangle(c,'#0d214643',x+2+k,y+13-k,1,k+1);
            }
            if(rng(4)===0) {
                for(let k=0;k<11;k++) {
                    rectangle(c,'#78e5ef54',x+2+k,y+12-k,1,2);
                    if(k<7) rectangle(c,'#73e5eb33',x+2+k,y+8-k,1,1);
                }
            }
            if(!rng(5)) {
                prism(c,x+8,y+8,5,6,'#2c77a7','#285882','#102c58');
                prism(c,x+8,y+8,2,3,'#2280a3','#0f244d','#102d4d');
            }
        }
    });

    function silver(c,u,v,i,j,id,top,left,right,shine) {
        if(id===1||id===5||id===4||id===6||id===8||id===9||id===17||id===23||id===35||id===36) {
            c.drawImage(glassPattern,u%128,v%64,16,16,u,v,16,16);
            const sheen=wrap(u+v-shine,256);
            if(sheen>227) {
                const depth=sheen-227;
                const from=max(0,depth-13),to=min(13,depth);
                for(let n=from;n<=to;n++) rectangle(c,'#b2ffef35',u+1+n,v+14-depth+n,1,2);
            }
        }
        if(id===40||id===41||id===42||id===47||id===48) {
            rectangle(c,'#102349',u,v,16,16);
            rectangle(c,'#155479',u,v+2,16,1);
            rectangle(c,'#2e6fa0',u,v+13,16,1);
            if(id===40||id===41||id===42) {
                prism(c,u+8,v+8,7,7,'#33779e','#23618d','#1b4075');
                prism(c,u+8,v+8,3,4,'#50a3ba','#327daa','#254f78');
            } else {
                rectangle(c,'#245078',u,v+4,16,8);
                rectangle(c,'#122745',u,v+5,16,6);
                rectangle(c,'#1e6388',u,v+7,16,2);
                for(let k=0;k<4;k++) {
                    const z=id===47?u+2+k:u+13-k;
                    rectangle(c,'#19416c',z,v+4,1,8);
                    rectangle(c,'#357ca7',z,v+4+k,1,8-2*k);
                }
            }
        }
        if(left||right) {
            const dx=left?u+2:u+12;
            rectangle(c,'#257dac',dx,v,2,16);
            rectangle(c,'#488cb5',dx,v+2,1,11);
        }
        if(top) {
            rectangle(c,'#4baebd',u,v+3,16,2);
            rectangle(c,'#19416c',u,v+5,16,1);
            rectangle(c,'#78cfd4',u+2,v+3,3,2);
            rectangle(c,'#327aab',u+7,v+3,6,2);
        }
    }

    // The original strip only draws the lower half of a 16-pixel hazard.
    // Bring the points up to the true hit boundary without changing the trap.
    const spikeTips=layer(16,16,c=>{
        for(const [x,y] of [[5,2],[13,0]]) {
            for(let j=0;j<9;j++) {
                const r=floor(j/2);
                rectangle(c,'#310f31',x-r,y+j,1+2*r,1);
                if(j>1) rectangle(c,'#c42750',x-r+1,y+j,r*2-1,1);
                if(j>2) rectangle(c,'#ff7657',x-r+1,y+j,r,1);
                if(j<5) rectangle(c,'#ffe6ac',x-floor(j/3),y+j,1,1);
            }
        }
    });

    function bridgeLight(c,game,x,y,t) {
        for(const e of game.entities) {
            const u=round(e.pos.x)-x,v=round(e.pos.y)-y;
            if(u+e.size.x<-18||u>W+18||v<-18||v>H+16) continue;
            if(root.EntityGlassBridge&&e instanceof EntityGlassBridge) {
                for(let i=0;i<e.numBlocks;i++) {
                    const health=e.health[i], left=u+16+i*16;
                    if(health<1||left<-16||left>W)continue;
                    const color=health>2?'#59dce7':health===2?'#ffc359':'#ff715c';
                    rectangle(c,'#0a173b',left,v,16,4);
                    rectangle(c,color,left+1,v+1,14,2);
                    rectangle(c,color+'4f',left+1,v+4,14,3);
                    if(health<3) {
                        rectangle(c,color,left+2,v+5,12,1);
                        glow(c,left+8,v+3,11,color,.34+.1*cos(t*9));
                    }
                }
            } else if(root.EntityMirrorSpikes&&e instanceof EntityMirrorSpikes) {
                const w=e.size.x;
                // This legacy entity uses map rounding for the spike strip.
                c.save();
                c.translate(game._rscreen.x-mapScroll(game.screen.x),game._rscreen.y-mapScroll(game.screen.y));
                rectangle(c,'#2e0a31',u,v+12,w,4);
                rectangle(c,'#f028424d',u,v+7,w,7);
                rectangle(c,'#f028421c',u,v+4,w,3);
                for(let dx=0;dx<w;dx+=16)c.drawImage(spikeTips,u+dx,v);
                c.restore();
            } else if(root.EntityLightBridgeTrigger&&e instanceof EntityLightBridgeTrigger) {
                glow(c,u+8,v+6,19,e.active?'#3cfff1':'#ffbb37',.24);
            }
        }
    }

    function drawMirror(c,x,y,t,art) {
        if(y>=760&&x>=2688) {
            if(!art.hall)art.hall=layer(640,H,mirrorHall);
            shift(c,art.hall,x-3008,0);
            glow(c,3232-x,108,97,'#438099',.13+.04*cos(t*2));
            footlights(c,art,'#518baf','#2f8092');
            return;
        }
        const terrace=floor((y-52)/H);
        const water=151+round(13*cos(terrace*1.7));
        if(!art.sea) {
            art.sea=layer(W,H,()=>{});
            art.aurora=layer(640,H,aurora);
            art.gallery=layer(640,H,gallery);
        }
        const view=art.sea.getContext('2d');
        view.drawImage(art.sky,0,0);
        shift(view,art.aurora,x*.14+t*3,0);
        shift(view,art.clouds,.05*x-t*2,4);
        for(let i=0;i<3;i++)
            shift(view,art.planes[i],x*[.13,.25,.48][i]+terrace*89,water-151);
        c.drawImage(art.sea,0,0);
        sea(c,art.sea,water,t);
        if(y>100) shift(c,art.gallery,x*.72+terrace*111,0);
        if(y>=760) rectangle(c,'#18103c54',0,0,W,H);
        else rectangle(c,'#15123930',0,0,W,H);
        c.drawImage(falloff,0,0);
    }

    function horizon(c,p) {
        const g = c.createLinearGradient(0,0,0,155);
        p.sky.forEach((color,i) => g.addColorStop(i/4,color));
        rectangle(c,g,0,0,W,H);
        const rng = random(991);
        for(let i=0;i<100;i++) {
            rectangle(c,'#fff3cd16',rng(320),73+rng(80),5+rng(48),1+rng(2));
        }
        for(let i=0;i<155;i++) {
            const x=rng(W), y=rng(107);
            rectangle(c,i%3?'#ffffff7c':'#ffdcbdd9',x,y,1,1);
            if(i%19===0) {
                rectangle(c,'#ffffff4a',x-1,y,3,1);
                rectangle(c,'#ffffff4a',x,y-2,1,5);
            }
        }

        const x=p.id==='laser'?203:p.id==='shadow'?161:215;
        const y=p.id==='shadow'?83:p.id==='smoke'?76:89;
        if(p.id==='mirror') {
            glassMoon(c,189,61);
        } else if(p.id==='laser') {
            glow(c,x,y,92,'#fe434e',0.56);
            const sun = c.createLinearGradient(0,y-41,0,y+41);
            sun.addColorStop(0,'#ffeb91');
            sun.addColorStop(.46,'#ff8260');
            sun.addColorStop(1,'#ec3783');
            for(let dy=-42;dy<=42;dy++) {
                if(dy>-6 && (dy+6)%7<1+floor((dy+6)/14)) continue;
                const dx = round(Math.sqrt(42*42-dy*dy));
                rectangle(c,sun,x-dx,y+dy,2*dx+1,1);
            }
        } else if(p.id==='smoke') {
            glow(c,x,y,75,'#fe9249',.42);
            disk(c,'#ffce83',x,y,25);
            for(let i=0;i<5;i++) rectangle(c,'#ef6b4877',x-52+rng(35),y-10+rng(32),39+rng(48),1+rng(2));
        } else {
            const radius = p.id==='shadow'?39:34;
            glow(c,x,y,85,p.lamp,.29);
            disk(c,p.id==='shadow'?'#ffd6c6':'#afe6ff',x,y,radius);
            for(let i=0;i<44;i++) {
                const dx = rng(radius*2)-radius, dy=rng(radius*2)-radius, r = 1+rng(6);
                if(dx*dx+dy*dy<(radius-r)*(radius-r)) disk(c,'#64478223',x+dx,y+dy,r);
            }
            if (p.id==='shadow') {
                disk(c,'#231940',x-5,y-3,36);
                glow(c,x+32,y+12,24,'#ff9f95',.5);
            }
        }
    }

    const templeInk=[
        ['#66427b','#835789','#996798','#fcad9c','#52356b'],
        ['#402d61','#553868','#895575','#fc9e91','#2d234f'],
        ['#231b43','#382447','#664066','#d88081','#181534'],
        ['#858fb7','#919dc6','#b2c2d3','#c1c8d9','#7e88ae']
    ];
    function pagoda(c,x,y,depth,w,levels) {
        const [shade,wall,trim,light,dark]=templeInk[depth];
        const h=round(w*.93), r=round(w*.52);
        rectangle(c,wall,x-r,y+4,2*r+1,h*(levels+3));
        rectangle(c,shade,x-r,y+4,r-2,h*(levels+3));
        rectangle(c,dark,x,y-12,1,16);
        for(let i=0;i<3;i++)rectangle(c,shade,x-1,y-9+i*3,3,1);
        rectangle(c,trim,x,y-12,1,2);
        for(let a=levels-1;a>=0;a--) {
            const top=y+a*h,span=w+a*2;
            rectangle(c,dark,x-r-2,top+h-3,r*2+5,2);
            for(let i=-r+2;i<=r-2;i+=4){
                rectangle(c,dark,x+i-1,top+h-9,3,7);
                if((i+a)%5) rectangle(c,light,x+i,top+h-8,1,4);
                rectangle(c,trim,x+i+1,top+h-7,1,3);
            }
            for(const side of [-1,1])for(let i=0;i<span;i++) {
                const d=i/span;
                const curve=round(h*(.44*(1-(1-d)**3)-.15*d**8));
                const thick=round(h*(.62-.10*d));
                rectangle(c,shade,x+side*i,top+curve,1,thick-curve+1);
                rectangle(c,trim,x+side*i,top+curve,1,1);
                rectangle(c,dark,x+side*i,top+thick,1,1);
                if(i%5===0)rectangle(c,wall,x+side*i,top+thick+1,1,1);
            }
            for(const side of [-1,1]){
                const tip=x+side*span;
                rectangle(c,shade,tip,top+round(h*.23),1,round(h*.25));
                rectangle(c,trim,tip,top+round(h*.23),1,1);
            }
        }
    }
    function pine(c,x,y,h,color,rng) {
        rectangle(c,color,x,y-h,1,h+1);
        for(let dy=1;dy<h-2;dy+=2) {
            const w=round(dy*.19)+rng(3);
            rectangle(c,color,x-w,y-h+dy,1+2*w,2);
            rectangle(c,color,x-w-1,y-h+dy+1,w,1+rng(3));
            rectangle(c,color,x+w-2,y-h+dy+1,4,1+rng(2));
        }
    }
    function mountains(c,p,depth,rng) {
        const [color,wall,trim,,shade]=templeInk[depth];
        const contour=[];
        for(let i=0;i<640;i++) {
            const a=2*PI*i/640;
            const b=depth*.95;
            let valley=20*sin(a*3+b-1.6)+9*sin(6*a-b)+4*cos(17*a-b)+2*cos(31*a+b);
            valley+=cos(68*a+.5)*1.4+sin(85*a+b);
            contour.push(round(122+depth*31+valley));
        }
        if(depth>0) {
            for(const x of depth===1?[52,239,426,541]:[163,349,598]) {
                const levels=depth===1?3:2;
                pagoda(c,x,contour[x]-(depth===1?46:50),depth,depth===1?17:24,levels);
            }
            for(let i=7;i<633;i+=4+rng(6))
                if(rng(6))pine(c,i,contour[i]+5,8+rng(7+6*depth),color,rng);
        }
        for(let i=0;i<640;i++) {
            const y=contour[i],d=contour[wrap(i-5,640)]-y;
            rectangle(c,color,i,y,1,H-y);
            if(d>0) {
                rectangle(c,wall,i,y,1,4+rng(8)+d*2);
                rectangle(c,trim,i,y,1,1+rng(2));
            } else if(d<-1) rectangle(c,shade,i,y,1,4+rng(5)-d*2);
        }
        const haze=c.createLinearGradient(0,96+depth*34,0,181+depth*21);
        haze.addColorStop(0,'#d998ae00');
        haze.addColorStop(1,depth===2?'#251934c4':'#f8939a91');
        c.globalCompositeOperation='source-atop';
        rectangle(c,haze,0,0,640,H);
        c.globalCompositeOperation='source-over';
    }

    function skyline(c,p,depth,stacks) {
        const rng = random(404+depth);
        const color = [p.far,p.mid,p.near][depth];
        if(p.id==='mirror') return towers(c,p,depth,rng);
        if(p.id==='shadow') return mountains(c,p,depth,rng);
        for(let x=0;x<640;) {
            const w = (depth+1)*6+6+rng(11+depth*3);
            let y = 141+depth*29-rng(38+depth*12);
            if (rng(6)===0) y-=rng(48);
            rectangle(c,color,x,y,w,H-y);
            rectangle(c,'#13073036',x,y,round(w*.3),H-y);
            rectangle(c,color,x+2,y-4,round(w*.52),4);
            if(rng(3)===1) {
                const h=6+rng(24);
                rectangle(c,color,x+4,y-h,1,h);
                rectangle(c,p.lamp,x+4,y-h,1,1);
            }
            if(p.id==='smoke'&&rng(3)===0) {
                const h=24+rng(37);
                stacks.push([x+7,y-h,color]);
                rectangle(c,color,x+4,y-h,6,h);
                rectangle(c,color,x+3,y-h,8,3);
                for(let i=0;i<3;i++) rectangle(c,'#fac06761',x+4,y-h+6+i*6,6,2);
            }
            for(let j=y+4;j<220;j+=5) for(let k=x+3;k<x+w-2;k+=4)
                if(!rng(4)) rectangle(c,rng(2)?p.lamp+'6e':p.edge+'4d',k,j,2,1+rng(2));
            if (depth && rng(2)) rectangle(c,p.edge+'70',x+w-2,y+4,1,8+rng(24));
            x+=w+rng(4);
        }
    }

    function clouds(c,p) {
        const rng=random(22);
        for(let i=0;i<15;i++) {
            const x=rng(640), y=49+rng(86);
            for(let k=0;k<9;k++) {
                const j=rng(11);
                rectangle(c,p.sky[4]+'32',x+j*2+rng(54),y+j,10+rng(38),1+rng(3));
            }
        }
    }
    function create(p) {
        const stacks=[[],[],[]];
        return {
            stacks,
            sky:layer(W,H,c=>horizon(c,p)),
            clouds:layer(640,H,c=>clouds(c,p)),
            planes:[0,1,2].map(i=>layer(640,H,c=>skyline(c,p,i,stacks[i])))
        };
    }

    // Re-palette a local copy of the original terrain. Entity sheets, shared
    // Impact image cache and collision geometry are deliberately untouched.
    const inks = {
        base: {
            0x00001f:0x090c21, 0x333333:0x11152b, 0x666666:0x2e3958,
            0x7f7f7f:0x435575, 0x999999:0x657fa1, 0xb2b2b2:0x84a9be,
            0xcccccc:0xbcdee0, 0xe5e5e5:0xeff3de, 0x007fff:0x254576,
            0x003366:0x0f182e, 0x0056ae:0x1c2d52, 0x808080:0x526479,
            0x000000:0x09091e, 0x4c4c4c:0x25304a, 0xffff00:0xffbe5c
        },
        smoke: {
            0x990000:0x8e3140, 0x660000:0x4c1d33, 0x330000:0x2b1428,
            0xcc0000:0xe05e49, 0x887000:0xbe5a3e, 0xa3a324:0xed8840,
            0xe0fca0:0xffdb7f, 0x3c3514:0x442236, 0x262006:0x241930,
            0x000000:0x180e21, 0x000001:0x180e21, 0x4d3f00:0x7b3733
        },
        mirror: {
            0x0000ff:0x2353a2, 0x000099:0x10214f, 0x000066:0x081831,
            0x0000cc:0x163977, 0x0066ff:0x2b8fc2, 0x0099ff:0x44b9db,
            0x33ccff:0x80f4ee, 0xffffff:0xc4fff4
        },
        laser: {
            0x4b004b:0x120d2e, 0x660066:0x211443, 0x990099:0x45215f,
            0xcc00cc:0x753a96, 0xff66ff:0xdf58b8, 0xffccff:0xffa7cd,
            0xffff66:0x9dfff8, 0xcccc33:0x39b6dc, 0x999900:0x23639a
        },
        spikes: {
            0x000099:0x420e38, 0x0000cc:0x8e1242, 0x0000ff:0xe02e59,
            0x0066ff:0xff475a, 0x33ccff:0xff9867, 0xffffff:0xffffce
        },
        shadow: {
            0x547954:0x2c555d, 0x2a402a:0x1a2c42, 0x3f5e3f:0x286263,
            0xa5c6a5:0x6aab98, 0x1c1c1c:0x251736, 0x090909:0x0b0a22,
            0x262626:0x39254d, 0x131313:0x18132d, 0xc930c9:0xdb6387,
            0x610061:0x762f55, 0x810081:0xa54370, 0x3f003f:0x341d48
        }
    };
    const prepared = new WeakSet();
    const toned = new WeakMap();
    function recolor(sheet,palette) {
        if(!sheet?.loaded) return sheet;
        if(toned.has(sheet)) return toned.get(sheet);
        const source=sheet.data, ink=inks[palette];
        const tile=Object.create(sheet);
        tile.data=layer(source.width,source.height,c=>{
            c.drawImage(source,0,0);
            const img=c.getImageData(0,0,source.width,source.height);
            const pixels=img.data;
            for(let i=0;i<pixels.length;i+=4) {
                const k=ink[(pixels[i]<<16)|(pixels[i+1]<<8)|pixels[i+2]];
                if(k===undefined) continue;
                pixels[i]=k>>16;
                pixels[i+1]=(k>>8)&255;
                pixels[i+2]=k&255;
            }
            c.putImageData(img,0,0);
        });
        toned.set(sheet,tile);
        return tile;
    }
    function prepare(map,p,game) {
        if(prepared.has(map) || !map.tiles.loaded) return;
        map.tiles=recolor(map.tiles,p.id);
        if(p.id==='laser') {
            // Only the rendering copy changes. Several non-solid chunks in
            // the final room used the same graphics as platforms.
            map.data=map.data.map((row,j)=>row.map((tile,i)=>
                game.collisionMap.data[j]?.[i]?tile:0));
        }
        for(const e of game.entities) {
            if(root.EntityMirrorSpikes&&e instanceof EntityMirrorSpikes)
                e.displaySheet=recolor(e.displaySheet,'spikes');
            else if(root.EntityGlassBridge&&e instanceof EntityGlassBridge)
                e.displaySheet=recolor(e.displaySheet,'mirror');
        }
        // The original Laser Zone map converts 154 chunks to asynchronous PNGs
        // on entry. Drawing the visible tiles directly avoids a blank first frame.
        map.preRender=false;
        // Avoid redrawing the discarded sky pixels behind the opaque plate.
        for(const backdrop of game.backgroundMaps) {
            if(backdrop===map||backdrop.foreground) break;
            backdrop.enabled=false;
        }
        prepared.add(map);
    }

    // The refinery is built from welded decks. X/Y select the same details
    // every time the camera revisits a section, including the lift shafts.
    function refinery(c) {
        const black='#130f24', iron='#3f283d', edge='#955044';
        // The first two slots form the cross-braced spans.
        for(let k=0;k<2;k++) {
            const x=k*16;
            rectangle(c,black,x,0,16,16);
            for(let y=0;y<16;y+=4) {
                rectangle(c,'#472436',x,y,16,1);
                rectangle(c,'#281629',x,y+1,16,2);
            }
            for(let j=0;j<16;j++) {
                const y=k?13-round(j*.7):2+round(j*.7);
                rectangle(c,black,x+j,y-2,1,5);
                rectangle(c,'#633845',x+j,y-1,1,3);
                rectangle(c,edge,x+j,y-1,1,1);
            }
            rectangle(c,'#312035',x,0,16,2);
            rectangle(c,'#68374a',x,14,16,1);
            rectangle(c,'#28172a',x,15,16,1);
        }
        // Independent, thick vertical I-beams with closely set bolts.
        rectangle(c,'#201124',32,0,16,16);
        for(const u of [32,43]) {
            rectangle(c,'#45233b',u,0,5,16);
            rectangle(c,'#a14d45',u+1,0,1,16);
            rectangle(c,'#713448',u+2,0,2,16);
        }
        rectangle(c,'#23182b',32,1,16,7);
        rectangle(c,'#954248',32,1,16,5);
        rectangle(c,'#dd7051',32,1,16,1);
        for(const u of [34,44]) {
            rectangle(c,'#351830',u,3,2,2);
            rectangle(c,'#e79362',u,3,1,1);
        }
        // Copper supply lines in a recessed service channel.
        rectangle(c,black,48,0,16,16);
        for(const y of [1,8]) {
            rectangle(c,'#572539',48,y,16,6);
            rectangle(c,'#aa4640',48,y,16,3);
            rectangle(c,'#ec8a57',48,y+1,16,1);
            rectangle(c,iron,53,y-1,5,8);
            rectangle(c,'#cf7053',54,y-1,3,6);
            rectangle(c,'#ffe391',54,y+1,3,1);
            rectangle(c,iron,54,y+4,3,2);
        }
        // Radiator grille.
        rectangle(c,iron,64,0,16,16);
        rectangle(c,black,64,2,16,12);
        for(let u=65;u<80;u+=3) {
            rectangle(c,'#64243a',u,4,2,8);
            rectangle(c,'#e44f36',u,5,1,6);
            rectangle(c,'#ffaa4b',u,6,1,3);
        }
        rectangle(c,'#8f4145',64,14,16,1);
        // Deck lip, safety paint and backlit diffusers.
        for(let k=0;k<3;k++) {
            const x=80+k*16;
            rectangle(c,'#201226',x,0,16,9);
            rectangle(c,'#a34340',x,2,16,5);
            rectangle(c,'#e27d51',x,2,16,1);
            rectangle(c,'#69273a',x,6,16,1);
            rectangle(c,'#170f23',x,7,16,2);
            rectangle(c,'#4d273f',x,9,16,1);
            if(k===0) {
                for(let b=1;b<16;b+=8) for(let i=0;i<3;i++)
                    rectangle(c,'#34182c',x+b+2-i,3+i,4,1);
            } else if(k===1) {
                rectangle(c,'#271930',x+2,2,12,5);
                rectangle(c,'#df553a',x+3,3,10,3);
                rectangle(c,'#ffad64',x+4,4,8,1);
            } else {
                rectangle(c,'#6d3043',x+2,4,12,1);
                for(const b of [1,14]) rectangle(c,'#f19867',x+b,4,1,1);
            }
        }
    }

    const foundry = layer(128,16,refinery);
    function steel(c,u,v,i,j,top,left,right,id) {
        const slot=((i+3)*5+j*7)%13;
        if(id<=19 || id===37 || id===38 || id===62 || id===97) {
            if(!top && !left && !right) {
                const frame=i%7===1 ? 2 : j%4===1 ? 3 : i%7===5 ? 4 :
                    j%4===2 || (i>2&&i%7<5&&slot>2) ? i%2 : -1;
                if(frame>=0) c.drawImage(foundry,frame*16,0,16,16,u,v,16,16);
            } else if(!top) {
                c.drawImage(foundry,32,0,16,16,u,v,16,16);
            }
        }
        if(top) {
            const frame=left||right||i%11===4?5:i%4===1?6:7;
            c.drawImage(foundry,frame*16,0,16,10,u,v,16,10);
            if(frame===6) glow(c,u+8,v+4,8,'#fa5734',.12);
        }
    }

    // Reuse small, irregular silhouettes so the exhaust follows the wind
    // without tracing a chain of circles or generating a new texture per frame.
    const puffs=new Map();
    function vapor(color) {
        if(!puffs.has(color)) puffs.set(color,layer(128,32,c=>{
            const rng=random(1945);
            for(let i=0;i<4;i++) {
                const x=i*32+16;
                disk(c,color,x,16,10);
                for(let j=0;j<9;j++) {
                    const dx=round(cos(j*.72)*8);
                    const dy=round(sin(j*.72)*8);
                    disk(c,color,x+dx,16+dy,3+rng(5));
                }
                disk(c,'#ffba8910',x+3,10,6);
            }
        }));
        return puffs.get(color);
    }
    function exhaust(c,stacks,offset,t) {
        for(const [a,b,color] of stacks) {
            const x=wrap(a-offset+90,640)-90;
            if(x < -75 || x > W+12 || a%5===0) continue;
            const duration=37+a%24, speed=4+a%6;
            const sheet=vapor(color);
            for(let j=0;j<8;j++) {
                const phase=wrap(j*.125+(t*speed+a)/duration,1);
                const rise=phase*duration;
                const px=x+rise*rise*(.008+a%7*.0016)+sin(phase*7+a+t*1.3)*phase*5;
                const r=round(2+phase*(7+a%6));
                c.globalAlpha=(.28+.15*sin(a))*(1-phase);
                c.drawImage(sheet,j%4*32,0,32,32,round(px)-r,b-round(rise)-r,2*r,2*r);
            }
        }
        c.globalAlpha=1;
    }
    function accessDoor(c,x,y,exit) {
        if(x<-43 || x>W+8 || y<-50 || y>H+19) return;
        rectangle(c,'#110d22',x-5,y-12,42,44);
        rectangle(c,'#583145',x-4,y-11,40,43);
        rectangle(c,'#291127',x-2,y-9,36,41);
        rectangle(c,'#101022',x,y,32,32);
        for (let i=0;i<4;i++) {
            rectangle(c,'#6a3a43',x-4,y+6+i*7,4,2);
            rectangle(c,'#6a3a43',x+32,y+6+i*7,4,2);
            rectangle(c,'#302036',x+2,y+2+i*5,28,1);
        }
        rectangle(c,'#f49050',x-2,y-1,1,32);
        rectangle(c,'#f49050',x+33,y-1,1,32);
        type(c,exit?'EXIT':'STOCK',exit?x+5:x+1,y-9,'#ffcb67');
        glow(c,x+16,y-5,23,'#ff7b42',.26);
    }

    // Descent from the rooftop into the furnace, cooling galleries and kiln.
    // Each entrance is a fixed-height screen in the original level.
    const iron = {
        dark:'#100e22', base:'#27172f', rim:'#6b3543', light:'#a35c50',
        heat:'#ed733d', flare:'#ffab57', haze:'#742f42'
    };
    const coolant = {
        dark:'#0c1022', base:'#152039', rim:'#24405e', light:'#3c6980',
        heat:'#268b9b', flare:'#63dccc', haze:'#224863'
    };

    function pipe(c,x,y,w,h,style) {
        const vertical=h>w;
        const length=max(w,h), width=min(w,h);
        const line=(color,a,b,u,v)=>vertical ?
            rectangle(c,color,x+a,y+b,u,v):rectangle(c,color,x+b,y+a,v,u);
        line(style.dark,0,0,width,length);
        line(style.base,1,0,width-2,length);
        line(style.rim,2,0,round(width*.45),length);
        line(style.light,3,0,1,length);
        for(let n=12;n<length-7;n+=48) {
            line(style.dark,-1,n,width+2,7);
            line(style.rim,-1,n+1,width+2,4);
            line(style.base,width-3,n+1,4,4);
            line(style.light,1,n+1,3,4);
            line(style.light,0,n,width-1,1);
        }
    }

    function wheelWell(c,x,y,r,style) {
        const lamp=style.heat;
        disk(c,style.dark,x,y,r+9);
        disk(c,style.light,x,y-1,r+7);
        disk(c,style.base,x,y,r+7);
        disk(c,style.rim,x,y,r+4);
        disk(c,style.dark,x,y,r+2);
        disk(c,style.haze,x,y,r);
        for(let i=0;i<16;i++) {
            const a=PI*i/8;
            const u=x+round((r+5)*cos(a)),v=y+round((r+5)*sin(a));
            rectangle(c,style.dark,u-1,v-1,3,3);
            rectangle(c,style.light,u-1,v-1,2,1);
        }
        for(let j=-r+3;j<r;j+=4) {
            const width=round(Math.sqrt(r*r-j*j))-1;
            rectangle(c,lamp+'88',x-width,y+j,width*2,2);
        }
        glow(c,x,y,r,lamp,.32);
    }

    // The short rotor loop is precomputed at game resolution, including its
    // curved blades. A six-bladed fan repeats after one sixth of a rotation.
    function fanLoop(style) {
        return Array.from({length:16},(_,frame)=>layer(72,72,c=>{
            const theta=frame*PI/48;
            for(let y=-35;y<36;y++) for(let x=-35;x<36;x++) {
                const r=Math.sqrt(x*x+y*y);
                if(r>35||r<5) continue;
                const a=wrap(Math.atan2(y,x)+theta-r*.013,PI/3);
                if(a<.50) rectangle(c,a<.07?style.rim:style.base,x+36,y+36,1,1);
            }
            disk(c,style.dark,36,36,9);
            disk(c,style.rim,36,35,7);
            disk(c,style.base,36,36,7);
            disk(c,style.dark,36,36,4);
            disk(c,style.heat,36,36,2);
        }));
    }
    function conduit(c,x,y,span,sag,style) {
        for(let i=0;i<span;i++) {
            const q=i/span;
            const dy=round(4*q*(1-q)*sag);
            rectangle(c,style.dark,x+i,y+dy,1,3);
            if(i%42<4) rectangle(c,style.rim,x+i,y+dy-1,1,4);
        }
    }
    function columns(c,s) {
        // A service shaft in front of the boiler windows.
        for(const x of [0,307,534]) {
            const w=x===307?29:17;
            rectangle(c,s.dark,x,0,w,H);
            for(let y=6;y<H;y+=8) rectangle(c,s.base,x+1,y,w-2,2);
            for(let i=0;i<H;i+=24) {
                const left=i%48?x+3:x+w-4;
                const right=i%48?x+w-4:x+3;
                for(let j=0;j<3;j++) stroke(c,j===0?s.rim:s.base,left+j-1,i,right+j-1,i+24);
            }
            for(const dx of [x,x+w-3]) {
                rectangle(c,s.dark,dx,0,4,H);
                rectangle(c,s.rim,dx+1,0,1,H);
            }
            for(let y=3;y<H;y+=74) {
                rectangle(c,s.dark,x-2,y,w+4,10);
                rectangle(c,s.base,x-2,y+1,w+4,7);
                rectangle(c,s.rim,x-1,y+2,w+2,1);
                rectangle(c,s.light,x+1,y+4,2,2);
                rectangle(c,s.light,x+w-3,y+4,2,2);
            }
        }
        for(const [x,w,h] of [[0,319,56],[0,319,67],[320,222,41],[320,222,46],[540,100,23]])
            conduit(c,x,5,w,h,s);
        for(const x of [87,412]) {
            rectangle(c,s.dark,x,0,2,42);
            rectangle(c,s.dark,x-4,40,10,6);
            rectangle(c,s.dark,x-9,44,20,5);
            rectangle(c,s.heat,x-8,49,18,1);
            rectangle(c,s.flare,x-4,49,10,2);
            glow(c,x+1,51,48,s.heat,.33);
            for(let i=0;i<70;i++) {
                c.globalAlpha=.11*(1-i/70);
                const d=7+round(i*.48);
                rectangle(c,s.flare,x+1-d,51+i,2*d,1);
            }
            c.globalAlpha=1;
        }
    }
    function workshop(style) {
        const wheels=[[128,101,35],[387,90,25],[505,128,35]];
        const wall=layer(640,H,c=>{
            const rng=random(755);
            rectangle(c,style.dark,0,0,640,H);
            for(let x=0;x<640;x+=32) {
                for(let y=0;y<240;y+=32) {
                    rectangle(c,style.base,x,y,31,31);
                    rectangle(c,'#07091e39',x+1,y+1,29,28);
                    rectangle(c,style.rim+'65',x+1,y+1,29,1);
                    for(const dx of [2,27]) for(const dy of [2,27])
                        rectangle(c,style.dark,x+dx,y+dy,2,2);
                    if(!rng(3)) for(let i=0;i<5;i++)
                        rectangle(c,style.dark,x+8,y+9+i*3,15,2);
                    const r=rng(25);
                    for(let j=0;j<r;j++) rectangle(c,'#b9a5aa14',x+rng(30),y+rng(30),1,1);
                }
            }
            for(const [x,w] of [[18,15],[35,8],[68,13],[206,16],[239,10],[254,20],[335,17],[559,18],[583,12],[605,17]])
                pipe(c,x,0,w,H,style);
            for(const [y,h] of [[28,12],[43,9],[170,19],[201,11]])
                pipe(c,0,y,640,h,style);
            for(const x of [77,332,455]) {
                rectangle(c,style.dark,x,50,101,107);
                rectangle(c,style.rim,x,50,101,1);
                rectangle(c,style.base,x+3,53,95,101);
                for(const sign of [-1,1]) {
                    const d=sign<0?x+3:x+92;
                    for(let y=56;y<150;y+=8) rectangle(c,style.rim,d,y,5,2);
                }
            }
            for(const x of [52,181,282,432,546]) {
                rectangle(c,style.dark,x,66,17,90);
                rectangle(c,style.rim,x+1,67,15,88);
                rectangle(c,style.dark,x+2,68,13,86);
                for(let j=0;j<8;j++) {
                    rectangle(c,style.heat+'bd',x+4,71+j*10,9,7);
                    rectangle(c,style.flare+'d0',x+7,72+j*10,3,6);
                }
                glow(c,x+8,107,46,style.heat,.29);
            }
            for(const [x,y,r] of wheels) wheelWell(c,x,y,r,style);
        });
        return {wall,wheels,rotor:fanLoop(style),columns:layer(640,H,c=>columns(c,style))};
    }
    function drawWorkshop(c,x,y,t,art) {
        const upper=y<420;
        const cold=(y>=720&&y<980)||(y>=1200&&y<1440);
        const style=cold?coolant:iron;
        const room=cold?'cooler':'kiln';
        if(!art[room]) art[room]=workshop(style);
        const {wall,wheels,rotor,columns}=art[room];
        const row=floor(y/H);
        const boss=y>=1680&&x===640;
        const scroll=boss?608:round(x*.41+row*101);
        const shiftY=round(14*sin(row*2.5));
        if(!upper) {
            rectangle(c,style.dark,0,0,W,H);
            shift(c,wall,scroll,shiftY);
            for(const [u,v,r] of wheels) {
                const px=wrap(u-scroll+50,640)-50, py=v+shiftY;
                if(px<-r||px>W+r) continue;
                const frame=wrap(floor(t*(boss?15:9)+u),16);
                c.drawImage(rotor[frame],px-r,py-r,r*2,r*2);
                glow(c,px,py,r+20,style.heat,.1+.06*sin(t*1.7+u));
            }
            rectangle(c,'#100f26a0',0,0,W,H);
        } else {
            rectangle(c,'#180e267c',0,0,W,H);
            for(const py of [0,194]) {
                rectangle(c,style.dark,0,py,W,43);
                for(let i=0;i<2;i++) pipe(c,0,py+5+13*i,W,12,style);
            }
        }
        shift(c,columns,boss?0:x*.71+row*37,0);
        const glowY=188+round(sin(t*1.8)*5);
        glow(c,138,glowY,157,style.heat,.23+.05*sin(t*3));
        if(boss) footlights(c,art,'#ac847f','#d48d59');
    }

    // Sunset rooftops open onto a vertical speaker stack. The lower route
    // crosses the same city at night before entering the turntable arena.
    function gridFrames() {
        return Array.from({length:17},(_,n)=>layer(W,66,c=>{
            rectangle(c,'#180d34',0,0,W,66);
            for(let i=0;i<10;i++)
                rectangle(c,i>5?'#562051':'#70285c',0,1+floor(.82*i*i),W,1);
            for(let i=-10;i<11;i++) {
                const dx=17*i-n;
                stroke(c,'#482054',160+dx,0,160+3*dx,65);
            }
        }));
    }
    function neon(c) {
        const rng=random(996);
        for(let x=23;x<635;x+=90+rng(75)) {
            const y=94+rng(30), w=24+rng(11);
            rectangle(c,'#37194d',x,y,w,146);
            rectangle(c,'#37194d',x+4,y-6,w-8,6);
            rectangle(c,'#37194d',x+9,y-12,w-18,6);
            rectangle(c,'#37194d',x+12,y-28,1,20);
            rectangle(c,'#ef99ad',x+12,y-29,1,2);
            rectangle(c,'#692369',x+1,y,5,130);
            rectangle(c,'#ad397d',x+1,y,1,100);
            rectangle(c,'#692969',x+w-4,y,3,130);
            for(let n=0;n<8;n++) {
                const py=y+3+n*6;
                rectangle(c,'#261641',x+8,py,w-14,4);
                if(!rng(3))rectangle(c,'#ae4787',x+9,py+1,5+rng(5),1);
            }
            if(x%2) {
                for(let i=0;i<5;i++) {
                    const h=4+rng(10);
                    rectangle(c,'#b4569b',x+6+i*3,y+21-h,2,h);
                }
            }
        }
    }

    function subWoofer(c,x,y,r) {
        disk(c,'#100d25',x,y,r+2);
        disk(c,'#422550',x,y,r);
        disk(c,'#171336',x,y,r-1);
        disk(c,'#292041',x,y,r-3);
        disk(c,'#131028',x,y,r-5);
        disk(c,'#47234e',x,y,r-7);
        disk(c,'#20173b',x,y,r-8);
        disk(c,'#100e27',x,y,round(r*.36));
        disk(c,'#502357',x,y-2,round(r*.29));
        disk(c,'#251a40',x,y,round(r*.29));
        rectangle(c,'#684076',x-4,y-round(r*.24),6,1);
    }
    function soundWall(c) {
        rectangle(c,'#0e0b25',0,0,640,H);
        for(let i=0;i<10;i++) {
            const x=i*64;
            for(let j=0;j<3;j++) {
                const y=j*80;
                rectangle(c,'#311c43',x,y,63,79);
                rectangle(c,'#1d1533',x+2,y+2,59,75);
                for(const u of [x+2,x+56]) for(const v of [y+3,y+72])
                    rectangle(c,'#472c5c',u,v,4,3);
                subWoofer(c,x+31,y+34,26);
                for(let n=0;n<11;n++)
                    rectangle(c,'#0e102b',x+10+n*4,y+65,3,8);
            }
        }
        rectangle(c,'#0d102856',0,0,640,H);
        for(let x=2;x<640;x+=128) {
            rectangle(c,'#100a23',x,0,6,H);
            rectangle(c,'#5b2a61',x+1,0,3,H);
            for(let y=2;y<H;y+=11) {
                rectangle(c,'#af4781',x+1,y,3,5);
            }
        }
    }
    function platter(c) {
        rectangle(c,'#110e29',0,0,W,H);
        for(const x of [12,250]) {
            rectangle(c,'#261637',x,26,58,165);
            rectangle(c,'#140e2b',x+2,28,54,160);
            for(const y of [56,110,164]) subWoofer(c,x+29,y,23);
        }
        const x=160,y=98;
        disk(c,'#090b22',x,y,74);
        ring(c,x,y,72,'#4e2556',2);
        ring(c,x,y,67,'#ae4682');
        for(let i=0;i<38;i++) {
            const a=i*2*PI/38;
            rectangle(c,i%2?'#533163':'#633975',x+70*cos(a),y+70*sin(a),2,2);
        }
        for(let r=64;r>=20;r-=4) {
            ring(c,x,y,r,'#282245');
            ring(c,x,y,r-1,'#19132d');
        }
        for(let k=-9;k<=9;k++) {
            stroke(c,'#624a782e',x-17,y-17,x-44+k,y-44-k);
            stroke(c,'#60347629',x+17,y+17,x+44+k,y+44-k);
        }
        disk(c,'#562457',x,y,21);
        disk(c,'#34173d',x,y,18);
        ring(c,x,y,11,'#935387');
        disk(c,'#1b122d',x,y,6);
        rectangle(c,'#94508e',x-1,y-1,3,3);
        for(let k=0;k<16;k++) {
            stroke(c,'#4a244f',242-k,43,230-k,92);
            stroke(c,'#4a244f',230-k,92,207-k,123);
        }
        stroke(c,'#934678',242,43,230,92);
        stroke(c,'#934678',230,92,207,123);
        disk(c,'#1b122d',235,45,13);
        disk(c,'#643567',235,45,10);
        disk(c,'#2d1840',235,45,6);
        rectangle(c,'#1a1027',193,119,17,10);
        rectangle(c,'#a9407b',194,120,14,3);
    }
    function laserScene(c,game,x,y,t,art) {
        const hit=beat(game);
        if(y>210&&y<1160) {
            if(!art.wall) art.wall=layer(640,H,soundWall);
            shift(c,art.wall,x*.55+y*.25,0);
            glow(c,172,88,137,y>700?'#3c4485':'#923276',.18+hit*.08);
            c.drawImage(falloff,0,0);
            return;
        }
        if(y>1160&&x>=4768) {
            if(!art.deck) art.deck=layer(W,H,platter);
            c.drawImage(art.deck,0,0);
            const bpm=root.Encore?.pulse?.(game);
            const angle=reduce.matches?0:(bpm?.time??t)*PI*.64;
            for(let i=0;i<3;i++) {
                const a=angle+2*PI*i/3;
                rectangle(c,'#ba658b',159+15*cos(a),97+15*sin(a),3,2);
            }
            for(let i=0;i<33;i++) {
                const h=3+round((3+hit*6)*abs(sin(i*.2+t*2)));
                for(let k=0;k<h;k++)
                    rectangle(c,k<5?'#31345e':'#632b60',28+i*8,187-k*3,6,2);
            }
            glow(c,160,98,93,'#7d297c',.05+hit*.11);
            c.drawImage(falloff,0,0);
            footlights(c,art,'#674d9e','#983676');
            return;
        }
        if(!art.grid) {
            art.grid=gridFrames();
            art.signs=layer(640,H,neon);
            art.midnight=layer(W,H,c=>{
                const g=c.createLinearGradient(0,0,0,160);
                g.addColorStop(0,'#070c26'); g.addColorStop(.5,'#1c235c');
                g.addColorStop(.87,'#7e3f89'); g.addColorStop(1,'#e26591');
                rectangle(c,g,0,0,W,H);
                const rng=random(927);
                for(let i=0;i<127;i++)
                    rectangle(c,i%2?'#a0bed2b7':'#a285bdc9',rng(W),rng(124),1,1);
                glow(c,110,71,75,'#4651fd',.26);
                for(let r=19;r<=54;r+=7)ring(c,110,71,r,'#516dc249');
                disk(c,'#6c77b3',110,71,24);
                disk(c,'#1c2455',117,66,23);
            });
        }
        const night=y>1160;
        c.drawImage(night?art.midnight:art.sky,0,0);
        shift(c,art.clouds,.08*x-t*3,0);
        shift(c,art.planes[0],x*.12,0);
        shift(c,art.signs,x*.23,0);
        shift(c,art.planes[1],x*.31,0);
        shift(c,art.planes[2],x*.54,0);
        if(night)rectangle(c,'#120d349e',0,0,W,H);
        c.drawImage(art.grid[wrap(round(x*.32),17)],0,174);
        c.drawImage(falloff,0,0);
    }

    // Read the real fade animation and collision state. An off pad gets only
    // registration marks, a solid one gets a countdown across its top lip.
    function pads(c,game,x,y,over) {
        for(const e of game.entities) {
            const u=round(e.pos.x)-x,v=round(e.pos.y)-y;
            if(u+e.size.x<-20||u>W+20||v<-16||v>H+18) continue;
            if(root.EntityBeamLaser&&e instanceof EntityBeamLaser&&!over) {
                if(!(e.laserState>0)) continue;
                const lethal=e.laserState>30;
                const w=e.size.x;
                if(lethal) {
                    rectangle(c,'#ff315f25',u,v-6,w,20);
                    rectangle(c,'#ff214f55',u,v-3,w,14);
                    rectangle(c,'#ff2748',u,v-1,w,10);
                } else {
                    for(let d=0;d<w;d+=8) {
                        rectangle(c,'#f3456188',u+d,v-1,4,1);
                        rectangle(c,'#f3456188',u+d,v+8,4,1);
                    }
                }
                continue;
            }
            if(!root.EntityLaserFadeBlock||!(e instanceof EntityLaserFadeBlock)) continue;
            const solid=e.collides===ig.Entity.COLLIDES.FIXED;
            const seconds=solid?e.onTime:e.offTime;
            const left=e.state===2?0:max(0,seconds-e.timer.delta());
            const color=left>.44?'#89ffea':'#ffc059';
            if(over) {
                if(!solid) continue;
                rectangle(c,'#07112d',u,v,16,4);
                rectangle(c,color,u,v,16,1);
                const filled=round(14*left/seconds);
                rectangle(c,color,u+1,v+2,filled,1);
                if(e.state===2) {
                    for(let k=1;k<15;k+=4) rectangle(c,'#ff784c',u+k,v+2,2,1);
                }
            } else if(solid) {
                rectangle(c,'#1c0e35',u-1,v-1,18,18);
                glow(c,u+8,v+8,18,color,.18);
            } else {
                const hint=left>.5?'#d9abdf73':'#affff2c0';
                for(const dx of [0,15]) for(const dy of [0,15]) {
                    rectangle(c,hint,u+dx-(dx?2:0),v+dy,3,1);
                    rectangle(c,hint,u+dx,v+dy-(dy?2:0),1,3);
                }
            }
        }
    }

    function descent(c,x,y,t) {
        if(x<2048||x>2420||y>289) return;
        const u=2368-x,v=112-y;
        rectangle(c,'#130b2e',u,v,48,176);
        for(let j=0;j<9;j++) {
            const py=wrap(j*18+round(t*27),162);
            const l=min(1,py/27,(162-py)/44);
            c.globalAlpha=l;
            rectangle(c,'#523275',u+4,v+py,1,10);
            rectangle(c,'#523275',u+43,v+py,1,10);
            for(let i=-8;i<=8;i++) {
                const color=j%3===1?'#fcd76d':'#a967ad';
                rectangle(c,color,u+24+i,v+py+8-abs(i),1,2);
            }
        }
        c.globalAlpha=1;
    }
    function laserTrim(c,u,v,i,j,id,top,left,right,hit) {
        if(top) {
            rectangle(c,'#351151',u,v+2,16,4);
            rectangle(c,'#cc529a',u,v+3,16,1);
            rectangle(c,'#783074',u+1,v+4,14,1);
            if(i%4===2||left||right) {
                rectangle(c,'#181432',u+2,v+2,12,4);
                rectangle(c,'#d85da9',u+3,v+3,10,2);
                rectangle(c,hit>.33?'#fdf5d5':'#ffbedb',u+5,v+3,6,1);
            }
            if(left) rectangle(c,'#f799bf',u+2,v,1,4);
            if(right) rectangle(c,'#f799bf',u+13,v,1,4);
        } else if(id===41||id===42) {
            glow(c,u+8,v+8,15,'#48e4f1',.08+hit*.15);
        } else if(!left&&!right&&(id===6||id===7||id===8||id===9)) {
            if(i%5===2) {
                rectangle(c,'#17122f',u+3,v,10,16);
                for(let k=0;k<4;k++) {
                    rectangle(c,'#4d326d',u+4,v+4*k,8,3);
                    rectangle(c,'#995194',u+4,v+4*k,8,1);
                }
                rectangle(c,'#261649',u+6,v,4,16);
                rectangle(c,'#3380a5',u+7,v,2,16);
                rectangle(c,'#75eced',u+7,v+3,2,8);
            } else if((i*17+j*19)%11===3) {
                disk(c,'#120d2e',u+8,v+8,7);
                ring(c,u+8,v+8,6,'#743d90');
                disk(c,'#3a225c',u+8,v+8,4);
                disk(c,'#201738',u+8,v+8,3);
                rectangle(c,'#cf6dc5',u+5,v+4,3,1);
            }
        }
    }

    // Bamboo shifts vertically with the camera on the long descent.
    function bamboo(c,depth) {
        const rng=random(470+depth);
        const [ink,side,light]=[
            ['#487587','#558690','#769b97'],
            ['#2a496a','#354e70','#547086'],
            ['#181f43','#262a4a','#443758']
        ][depth];
        for(let x=24;x<620;x+=26+depth*28+rng(27)) {
            const slope=(rng(25)-12)/90;
            const w=2+depth*2+rng(2), span=24+depth*18+rng(14);
            for(let y=0;y<480;y++) {
                const u=x+(y-240)*slope, notch=(x+y)%span;
                rectangle(c,ink,u,y,w,1);
                rectangle(c,side,u+1,y,round(w*.46),1);
                if(!notch) {
                    rectangle(c,ink,u-1,y-2,w+2,2);
                    rectangle(c,light,u-1,y-2,w+2,1);
                    if(!rng(3))continue;
                    const dir=rng(2)?1:-1;
                    const length=9+depth*3+rng(14);
                    const top=y-rng(12)-10;
                    stroke(c,ink,u,y-2,u+dir*length,top);
                    for(let k=0;k<11;k++){
                        const bx=u+dir*(length-k), by=top+k*.7;
                        const dx=(4+rng(17))*(k%3?dir:-dir);
                        const dy=rng(22)-8;
                        stroke(c,ink,bx,by,bx+dx,by+dy);
                        stroke(c,ink,bx+dx*.3,by+dy*.3+1,bx+dx*.7,by+dy*.7+1);
                    }
                }
            }
        }
    }
    function bambooGrove(c) {
        const sky=c.createLinearGradient(0,10,0,375);
        sky.addColorStop(0,'#272349');
        sky.addColorStop(.33,'#51718d');
        sky.addColorStop(.51,'#659a9e');
        sky.addColorStop(.73,'#477085');
        sky.addColorStop(1,'#473357');
        rectangle(c,sky,0,0,640,385);
        glow(c,353,157,115,'#a3d7bb',.37);
        disk(c,'#92bcbd',353,157,42);
        disk(c,'#a1cbbe',353,157,39);
        bamboo(c,0);
        const rng=random(621);
        for(let i=0;i<155;i++) {
            const x=rng(640),y=rng(380);
            rectangle(c,'#94c5b72c',x,y,33+rng(73),rng(3)+1);
        }
        c.globalAlpha=.45;
        bamboo(c,1);
        c.globalAlpha=1;
        const g=c.createLinearGradient(0,130,0,370);
        g.addColorStop(0,'#78bfc200');
        g.addColorStop(.36,'#8cb9b66d');
        g.addColorStop(1,'#1e1b4a96');
        rectangle(c,g,0,0,640,385);
    }
    function lantern(c,x,y) {
        const dark='#1c1438';
        rectangle(c,dark,x,0,1,y-10);
        rectangle(c,dark,x-3,y-10,7,3);
        rectangle(c,dark,x-3,y+7,7,3);
        rectangle(c,'#713550',x-5,y-6,11,13);
        rectangle(c,'#ac5656',x-4,y-7,9,15);
        rectangle(c,'#e78660',x-2,y-7,5,15);
        for(let j=-4;j<=4;j+=2) rectangle(c,'#7d355856',x-5,y+j,11,1);
        rectangle(c,'#a54a59',x-1,y+10,3,6);
        rectangle(c,'#eba05c',x-1,y+11,3,1);
        glow(c,x,y,32,'#fa7748',.38);
    }
    function shrine(c) {
        const sky=c.createLinearGradient(0,0,0,H);
        sky.addColorStop(0,'#170d36');
        sky.addColorStop(.23,'#46224d');
        sky.addColorStop(.49,'#ba5263');
        sky.addColorStop(.68,'#d4776b');
        sky.addColorStop(1,'#552048');
        rectangle(c,sky,0,0,640,H);
        for(let x=0;x<640;x+=8) {
            rectangle(c,'#31143434',x,0,1,H);
            if(x%64===0) rectangle(c,'#26133886',x-2,0,5,H);
        }
        for(let y=0;y<H;y+=32) rectangle(c,'#31143440',0,y,640,1);
        c.globalAlpha=.29;
        bamboo(c,1);
        c.globalAlpha=1;
        for(let x=45;x<640;x+=160){
            for(const [r,col] of [[54,'#291435'],[49,'#843f51'],[47,'#271437'],[43,'#a34255']]) disk(c,col,x,109,r);
            for(const r of [42,36,33,19,15]) ring(c,x,109,r,'#d67663');
            for(let j=0;j<8;j++) {
                const a=j*PI/4;
                stroke(c,'#692744',x+round(cos(a)*17),109+round(sin(a)*17),x+round(cos(a)*45),109+round(sin(a)*45));
            }
            disk(c,'#5a2448',x,109,12);
            disk(c,'#d27562',x,109,3);
            const k=x+71;
            rectangle(c,'#230f30',k,0,18,H);
            rectangle(c,'#592145',k+3,0,11,H);
            rectangle(c,'#713052',k+3,0,3,H);
            for(const y of [42,173]){
                rectangle(c,'#271132',k-3,y,24,16);
                rectangle(c,'#7b3a4b',k-3,y+2,24,11);
                rectangle(c,'#bb6956',k-3,y+2,24,1);
                rectangle(c,'#361537',k-3,y+4,24,7);
                rectangle(c,'#ac684e',k+8,y+6,3,3);
            }
            lantern(c,k-9,65+(x%7)*6);
            lantern(c,k+27,87+(x%3)*8);
        }
        rectangle(c,'#20113352',0,0,640,H);
    }
    function shadowScene(c,x,y,t,art) {
        if(y>=1550) {
            courtyard(c,x,t,art);
            return;
        }
        if(y>=1080) {
            if(!art.shrine)art.shrine=layer(640,H,shrine);
            shift(c,art.shrine,x*.51+floor(y/240)*50,0);
        } else if(y>=180) {
            if(!art.grove) {
                art.grove=layer(640,385,bambooGrove);
                art.leaves=layer(640,480,c=>bamboo(c,2));
            }
            const rise=y-180;
            shift(c,art.grove,x*.17,-round(rise*.155));
            c.globalAlpha=.71;
            shift(c,art.leaves,x*.41,-round(rise*.26));
            c.globalAlpha=1;
            rectangle(c,'#1c15402b',0,0,W,H);
        } else {
            c.drawImage(art.sky,0,0);
            shift(c,art.clouds,x*.09-t*4,0);
            for(let i=0;i<3;i++) shift(c,art.planes[i],x*[.13,.26,.53][i],0);
        }
        if(y<1080) {
            for(let i=0;i<10;i++) {
                const px=wrap(i*151-x*.3+sin(t+i)*8+t*10,327)-4;
                const py=wrap(i*83-y*.12+t*(10+i%4),244)-2;
                rectangle(c,'#edb09f80',px,py,2,1);
                rectangle(c,'#ec919980',px+2,py+round(cos(t*3+i)),1,1);
            }
        }
        c.drawImage(falloff,0,0);
    }

    // In the last courtyard the mist lifts the whole action lane. All
    // silhouettes in this layer stay faint below the hanging platforms.
    function court(c) {
        const sky=c.createLinearGradient(0,0,0,209);
        for(const [at,col] of [
            [0,'#0b1136'],[.26,'#343b73'],[.46,'#747eb0'],[.65,'#98bcd1'],
            [.85,'#87bbca'],[.905,'#7b91b3'],[1,'#110f2a']
        ]) sky.addColorStop(at,col);
        rectangle(c,sky,0,0,640,H);
        const rng=random(852);
        for(let i=0;i<240;i++) rectangle(c,i%7?'#dabdee70':'#fee4bead',rng(640),rng(89),1,1);
        glow(c,320,47,118,'#ffbfc8',.17);
        glow(c,320,47,68,'#ffecca',.29);
        disk(c,'#d49eb0',320,43,56);
        disk(c,'#e9c4c0',319,42,54);
        const d=c.createLinearGradient(0,8,0,99);
        d.addColorStop(0,'#27204f');
        d.addColorStop(.6,'#594074');
        d.addColorStop(1,'#b27899');
        disk(c,d,316,37,53);
        for(const r of [15,18,36,42,48,51]) ring(c,316,37,r,'#ecc5dc1a');
        ring(c,316,37,12,'#eaa6bb34',2);
        for(let i=0;i<54;i++) {
            const y=59+rng(51),x=rng(660)-49;
            rectangle(c,'#efb5bd40',x,y,19+rng(65),1+rng(2));
        }
        c.globalAlpha=.42;
        for(const x of [47,147,472,546]) pagoda(c,x,x===147||x===472?89:103,3,18,4);
        c.globalAlpha=1;
        for(let i=0;i<640;i++) {
            const d=i*PI/320;
            const y=round(159+13*cos(4*d)+7*sin(7*d)+3*sin(14*d)+cos(43*d));
            rectangle(c,'#89a8c1',i,y,1,190-y);
        }
        const fog=c.createLinearGradient(0,60,0,188);
        fog.addColorStop(0,'#918cc500');
        fog.addColorStop(.56,'#a0bed055');
        fog.addColorStop(1,'#b5dedacc');
        rectangle(c,fog,0,60,640,129);
        for(let i=0;i<70;i++) {
            const x=rng(640)-70, y=123+rng(60);
            rectangle(c,i%2?'#dcffe11f':'#56469514',x,y,15+rng(88),1+rng(2));
        }
    }
    function mist(c) {
        const rng=random(202);
        for(let i=0;i<34;i++) {
            const x=rng(564),y=63+rng(119),w=17+rng(50);
            for(let k=0;k<5;k++)
                rectangle(c,'#ffe5e718',x+rng(20),y+rng(6),w-rng(11),1+rng(2));
        }
    }
    function courtyard(c,x,t,art) {
        if(!art.court) {
            art.court=layer(640,H,court);
            art.mist=layer(640,H,mist);
        }
        shift(c,art.court,160+(x-800)*.105,0);
        shift(c,art.mist,x*.25+t*8,0);
        rectangle(c,'#0a0920',0,220,W,20);
    }

    // Carved ashlar for the outer walls. The joints alternate in half-blocks
    // so vertical cuts do not repeat the underlying 16x16 tile grid.
    const stonework=layer(144,64,c=>{
        const rng=random(133);
        rectangle(c,'#11152e',0,0,144,64);
        for(let j=0;j<4;j++) {
            const y=j*16;
            for(let x=j%2?0:-16;x<144;x+=32) {
                const face=['#214253','#263957','#264f59','#21344c'][rng(4)];
                rectangle(c,'#12253b',x,y,31,15);
                rectangle(c,'#335768',x+2,y,28,14);
                rectangle(c,face,x+3,y+1,27,12);
                rectangle(c,'#15273e',x+2,y+13,28,1);
                rectangle(c,'#486e73',x+3,y+1,rng(20)+4,1);
                for(let k=0;k<6;k++)
                    rectangle(c,'#0d14362d',x+3+rng(19),y+3+rng(8),rng(6)+2,1);
                if(rng(2)) {
                    const z=x+8+rng(11);
                    for(let k=0;k<5;k++)
                        rectangle(c,'#122539',z+round(k*.45),y+10+k,1,1);
                }
                if(!rng(3)) {
                    const z=x+8+rng(15);
                    rectangle(c,'#386666',z,y,4,5);
                    rectangle(c,'#497e74',z-3,y,10,2);
                    rectangle(c,'#4c8b77',z+1,y+1,1,6);
                }
            }
        }
    });
    function rampart(c,u,v,i,j,id,top,left,right) {
        if(id>=49) {
            if(!top&&!left&&!right&&((i+2)%7<5||j%3===1))
                c.drawImage(stonework,u%128,v%64,16,16,u,v,16,16);
            else {
                rectangle(c,top?'#0e1d3938':'#10143555',u,v,16,16);
                if(!top&&(i+3*j)%5===1)rectangle(c,'#17102a38',u,v,16,16);
            }
        } else if(id<=28||id>=41) {
            rectangle(c,'#663e58',u+2,v+1,12,1);
            rectangle(c,'#491f44',u+1,v+2,1,11);
            if((i+2*j)%4===0) {
                for(let k=0;k<3;k++) {
                    rectangle(c,'#452444',u+4+3*k,v+3,2,9);
                    rectangle(c,'#10112b',u+4+3*k,v+4,1,8);
                }
            }
        }
        if(top) {
            rectangle(c,'#2d3853',u,v+4,16,2);
            rectangle(c,'#151531',u,v+6,16,1);
            if(left||right) {
                const x=left?u+1:u+9;
                rectangle(c,'#55465c',x,v+3,6,4);
                rectangle(c,'#c38868',x,v+4,6,1);
                rectangle(c,'#8a5f63',x+1,v+5,4,1);
            }
        }
    }
    const carving=layer(64,16,c=>{
        rectangle(c,'#15122e',0,0,64,16);
        rectangle(c,'#222244',0,1,64,11);
        for(let j=0;j<2;j++)for(let k=-1;k<6;k++){
            const y=9+5*j,x=6+12*k+6*j;
            for(let i=-6;i<=6;i++){
                const h=round(Math.sqrt(36-i*i));
                rectangle(c,'#151632',x+i,y-h,1,h+2);
                rectangle(c,'#4d4361',x+i,y-h,1,1);
                rectangle(c,'#322d50',x+i,y-h+1,1,1);
                if(abs(i)<4)rectangle(c,'#453758',x+i,y-round(Math.sqrt(9-i*i)),1,1);
            }
        }
        rectangle(c,'#16132a',49,0,14,16);
        rectangle(c,'#5c4960',50,0,12,13);
        rectangle(c,'#352d4d',51,0,10,13);
        rectangle(c,'#201c3b',52,1,8,11);
        for(let k=0;k<7;k++) {
            const d=abs(k-3);
            rectangle(c,'#a77669',53+k,2+d,1,9-d*2);
            rectangle(c,'#53415d',53+k,3+d,1,7-d*2);
        }
        rectangle(c,'#ac856f',56,6,1,1);
    });
    function jade(c,u,v,i,j,top,left,right,bottom) {
        const deck=v>=1840;
        const edge=deck?'#95f1dc':'#b3c4d6';
        rectangle(c,deck?'#14122f':'#281f44',u,v,16,16);
        rectangle(c,deck?'#1f2342':'#393152',u+1,v+1,15,14);
        if(top) {
            rectangle(c,edge,u,v,16,1);
            rectangle(c,deck?'#519f9d':'#717296',u+1,v+1,15,1);
            rectangle(c,deck?'#223e53':'#464064',u,v+2,16,2);
            rectangle(c,'#161432',u,v+4,16,2);
            rectangle(c,deck?'#807460':'#7d6476',u,v+6,16,1);
            rectangle(c,'#161432',u,v+7,16,1);
            if(deck) {
                rectangle(c,'#171631',u,v+8,16,7);
                rectangle(c,'#302f51',u,v+9,16,3);
                rectangle(c,'#4c4360',u,v+9,16,1);
                if(i%4===3) {
                    rectangle(c,'#201b39',u+3,v+8,10,8);
                    rectangle(c,'#614457',u+4,v+8,8,7);
                    rectangle(c,'#a06d57',u+5,v+8,6,1);
                    rectangle(c,'#30233e',u+5,v+10,6,4);
                }
            } else for(let k=0;k<2;k++) {
                const x=u+8*k;
                rectangle(c,'#282745',x+1,v+9,7,5);
                rectangle(c,'#5d5172',x+2,v+9,5,1);
                rectangle(c,'#171735',x+2,v+12,5,1);
            }
        } else if(deck) {
            c.drawImage(carving,u%64,0,16,16,u,v,16,16);
        } else if(v>=1696&&(left||right||i%3!==1)) {
            c.drawImage(stonework,u%128,v%64,16,16,u,v,16,16);
            rectangle(c,'#190c39a3',u,v,16,16);
        } else {
            rectangle(c,'#100e2a',u+1,v,14,15);
            rectangle(c,'#2c264a',u+2,v+1,12,12);
            for(let k=0;k<5;k++){
                const dx=abs(k-2);
                rectangle(c,'#544561',u+6+k,v+4+dx,1,7-2*dx);
                rectangle(c,'#161335',u+6+k,v+5+dx,1,5-2*dx);
            }
            if(i%4===1) rectangle(c,'#ac8678',u+8,v+7,1,1);
        }
        if(left||right) {
            const x=left?u:u+13,y=v+Number(top);
            rectangle(c,'#151431',x,y,3,16-Number(top));
            rectangle(c,'#6d5979',x+1,y+1,1,11);
            rectangle(c,'#927689',x,y+(top?5:1),3,1);
        }
        if(bottom) {
            rectangle(c,'#16132d',u,v+12,16,4);
            rectangle(c,'#433252',u+1,v+13,14,1);
            rectangle(c,'#0b0d28',u,v+15,16,1);
        }
    }

    // A continuous two-pixel band marks the actual top of a solid run.
    // The metal and stone below it stay in shadow, especially where
    // exposed pipework runs parallel to the path on the Smoke roofs.
    const ledges={
        smoke: ['#fff8c9','#ffd073','#11092068'],
        mirror:['#e2fff7','#7de5fa','#07113244'],
        laser: ['#ffe7f2','#ff86c7','#130b324d'],
        base:  ['#ccfff9','#68d6ed','#070d2340'],
        shadow:['#e1ffe4','#92eaca','#090a213b']
    };
    function ledge(c,u,v,light,edge,left,right) {
        rectangle(c,'#0b0a20',u,v+2,16,1);
        rectangle(c,light,u,v,16,1);
        rectangle(c,edge,u,v+1,16,1);
        if(left) {
            rectangle(c,light,u,v+1,3,1);
            rectangle(c,edge,u,v+2,1,3);
        }
        if(right) {
            rectangle(c,light,u+13,v+1,3,1);
            rectangle(c,edge,u+15,v+2,1,3);
        }
    }
    function terrain(game,c) {
        const map=mapOf(game), p=map&&palettes[map.tilesetName];
        if(!p) return;
        const x=mapScroll(game.screen.x), y=mapScroll(game.screen.y);
        const dx=floor(x/16), dy=floor(y/16);
        const data=game.collisionMap.data, hit=beat(game);
        const [light,edge,shade]=ledges[p.id];
        const shine=round(time()*29);
        begin(c);
        c.translate(-x,-y);
        for(let j=max(0,dy);j<min(dy+16,data.length);j++) {
            const row=data[j];
            for(let i=max(0,dx);i<min(dx+21,row.length);i++) {
                if(row[i]!==1) continue;
                const u=i*16, v=j*16;
                const top=j===0||!data[j-1][i], bottom=!data[j+1]?.[i];
                const left=!row[i-1],right=!row[i+1];
                if(p.id==='shadow'&&v>=1648) {
                    jade(c,u,v,i,j,top,left,right,bottom);
                    continue;
                }
                if (p.id==='shadow') rampart(c,u,v,i,j,map.data[j][i],top,left,right);
                if (p.id==='laser') laserTrim(c,u,v,i,j,map.data[j][i],top,left,right,hit);
                if (p.id==='mirror') silver(c,u,v,i,j,map.data[j][i],top,left,right,shine);
                if (p.id==='base') studioTrim(c,u,v,i,j,map.data[j][i],hit);
                if (p.id==='smoke') steel(c,u,v,i,j,top,left,right,map.data[j][i]);
                if(left) {
                    rectangle(c,'#0d0b22',u,v,1,16);
                    rectangle(c,p.edge+'4d',u+1,v,1,16);
                }
                if(right) {
                    rectangle(c,'#0d0b22',u+15,v,1,16);
                    rectangle(c,'#120d2873',u+13,v,2,16);
                }
                if(bottom) {
                    rectangle(c,'#080820',u,v+15,16,1);
                    rectangle(c,'#090a2266',u,v+12,16,3);
                }
                if(!top) rectangle(c,shade,u,v,16,16);
                else {
                    rectangle(c,shade,u,v+6,16,10);
                    if(p.id==='smoke') rectangle(c,'#100c2336',u,v+3,16,3);
                    ledge(c,u,v,light,edge,left,right);
                }
            }
        }
        // Spike beds sit directly on solid tiles. Keep the safe landing
        // strip away from the dangerous span, including partial-width beds.
        if((p.id==='mirror'||p.id==='shadow')&&root.EntityMirrorSpikes) {
            for(const e of game.entities) {
                if(!(e instanceof EntityMirrorSpikes)||e._killed) continue;
                const u=e.pos.x, w=e.size.x, end=e.pos.y+e.size.y;
                const v=floor(end/16)*16;
                if(u+w<x||u>x+W||v<y-8||v>y+H) continue;
                rectangle(c,'#280e2c',u,v,w,end-v+4);
                rectangle(c,'#97283e',u,end,w,1);
            }
        }
        footShadow(c,game);
        c.restore();
    }

    const letters={
        A:[14,17,17,31,17,17,17], B:[30,17,17,30,17,17,30],
        C:[15,16,16,16,16,16,15], D:[30,17,17,17,17,17,30],
        E:[31,16,16,30,16,16,31], F:[31,16,16,30,16,16,16],
        G:[15,16,16,23,17,17,15], H:[17,17,17,31,17,17,17],
        I:[31,4,4,4,4,4,31], J:[7,2,2,2,2,18,12],
        K:[17,18,20,24,20,18,17], L:[16,16,16,16,16,16,31],
        M:[17,27,21,21,17,17,17], N:[17,25,25,21,19,19,17],
        O:[14,17,17,17,17,17,14], P:[30,17,17,30,16,16,16],
        Q:[14,17,17,17,21,18,13], R:[30,17,17,30,20,18,17],
        S:[15,16,16,14,1,1,30], T:[31,4,4,4,4,4,4],
        U:[17,17,17,17,17,17,14], V:[17,17,17,17,17,10,4],
        W:[17,17,17,21,21,27,17], X:[17,17,10,4,10,17,17],
        Y:[17,17,10,4,4,4,4], Z:[31,1,2,4,8,16,31],
        0:[14,17,19,21,25,17,14], 1:[4,12,4,4,4,4,14],
        2:[14,17,1,2,4,8,31], 3:[30,1,1,14,1,1,30],
        4:[2,6,10,18,31,2,2], 5:[31,16,16,30,1,1,30],
        6:[14,16,16,30,17,17,14], 7:[31,1,2,4,8,8,8],
        8:[14,17,17,14,17,17,14], 9:[14,17,17,15,1,1,14],
        '.':[0,0,0,0,0,6,6]
    };
    function type(c,word,x,y,color,s=1,lean=0) {
        c.fillStyle=color;
        for(let i=0;i<word.length;i++) {
            const glyph=letters[word[i]];
            if(!glyph) continue;
            for(let r=0;r<7;r++) for(let b=0;b<5;b++)
                if(glyph[r]&(16>>b))
                    c.fillRect(x+(6*i+b)*s+floor((6-r)*lean),y+r*s,s+(s>1?1:0),s);
        }
    }

    function disc(c,x,y,r) {
        disk(c,'#070b1f',x,y,r);
        for(let i=r-2;i>=6;i-=2) {
            disk(c,'#324163',x,y,i);
            disk(c,'#11152e',x,y,i-1);
        }
        for(let i=6;i<r-1;i++) {
            const j=round(i*.72);
            rectangle(c,'#7795b1',x-j,y-j,2,1);
            rectangle(c,'#607ba0',x+j-1,y+j,2,1);
        }
        disk(c,'#ffb64f',x,y,5);
        disk(c,'#e6603e',x,y,3);
        disk(c,'#fff3b7',x,y,1);
    }
    const sign=layer(158,58,c=>{
        for(const dx of [17,135]) {
            rectangle(c,'#091027',dx,0,4,30);
            rectangle(c,'#4c637f',dx+1,0,1,30);
        }
        rectangle(c,'#070b20',8,13,142,41);
        rectangle(c,'#070b20',4,17,150,33);
        rectangle(c,'#3c4a68',8,15,142,1);
        rectangle(c,'#1a2642',8,17,142,32);
        rectangle(c,'#101731',8,18,142,29);
        rectangle(c,'#4ec8cc',33,20,102,1);
        rectangle(c,'#4ec8cc',33,43,102,1);
        disc(c,24,33,20);
        type(c,'MEGA',47,27,'#ad4339',2,.5);
        type(c,'MEGA',47,25,'#ffca65',2,.5);
        type(c,'BASE',97,27,'#275878',2,.5);
        type(c,'BASE',97,25,'#98ead6',2,.5);
        for(const x of [9,147]) {
            rectangle(c,'#c0e4ec',x,18,2,2);
            rectangle(c,'#5d798d',x,45,2,2);
        }
    });
    function library(c,x,y) {
        const u=992-x,v=2000-y;
        if(u<-62||u>W+30||v<-50||v>H+20) return;
        rectangle(c,'#050a21',u-10,v-16,52,64);
        rectangle(c,'#2b4067',u-8,v-14,48,62);
        rectangle(c,'#141633',u-7,v-13,46,12);
        type(c,'LIBRARY',u-4,v-11,'#ffce69');
        rectangle(c,'#62e2e2',u-2,v,36,48);
        rectangle(c,'#09152e',u,v+1,32,47);
        rectangle(c,'#334569',u+2,v+3,28,45);
        rectangle(c,'#20314d',u+4,v+4,24,44);
        rectangle(c,'#15213e',u+15,v+4,2,44);
        disk(c,'#101832',u+16,v+19,9);
        rectangle(c,'#ffe699',u+10,v+16,5,6);
        rectangle(c,'#ffe699',u+17,v+16,5,6);
        rectangle(c,'#f79548',u+11,v+22,10,1);
        glow(c,u+16,v+19,23,'#fa9048',.28);
    }

    // The record-shop floor, listening rooms and equipment lift use the same
    // downbeat as the shot meter, including after a pause or music loop.
    function beat(game) {
        if(reduce.matches) return 0;
        const tempo=root.Encore?.pulse?.(game);
        return tempo ? (1-tempo.phase)**3 : 0;
    }

    function arrow(c,x,y,direction,color) {
        for(let i=-3;i<=3;i++) {
            const d=3-abs(i);
            if(direction==='up'||direction==='down')
                rectangle(c,color,x+i,y+(direction==='up'?-d:d),1,2);
            else rectangle(c,color,x+(direction==='left'?-d:d),y+i,2,1);
        }
    }
    function plate(c,x,y,label,color,direction) {
        const width=6*label.length+(direction?19:8);
        const u=round(x-width/2);
        if(u>W||u+width<0||y>H||y<-16) return;
        rectangle(c,'#070d20',u,y,width,15);
        rectangle(c,'#2c4466',u+1,y+1,width-2,13);
        rectangle(c,'#11152a',u+2,y+2,width-4,11);
        type(c,label,u+4+(direction==='left'?11:0),y+4,color);
        if(direction) arrow(c,direction==='left'?u+8:u+width-9,y+7,direction,color);
    }

    function cabinet(pressed) {
        return layer(32,32,c=>{
            rectangle(c,'#090b1e',0,0,32,32);
            rectangle(c,'#577390',1,1,30,30);
            rectangle(c,'#243450',1,2,29,29);
            rectangle(c,'#131a33',2,3,27,26);
            for(const u of [2,26]) for(const y of [2,26]) {
                rectangle(c,'#36506a',u,y,4,4);
                rectangle(c,'#93c1c8',u+1,y+1,2,2);
                rectangle(c,'#537f9a',u+1,y+2,2,1);
            }
            disk(c,'#0a0e23',15,16,13);
            disk(c,'#596e8a',15,16,12);
            disk(c,'#192137',15,16,11);
            disk(c,pressed?'#ffb155':'#c47749',15,16,10);
            disk(c,'#0a0b20',15,16,9);
            disk(c,'#3c526d',15,16,7);
            disk(c,'#1c2a47',15,17,7);
            disk(c,'#344464',15,17,5);
            disk(c,'#080c20',15,16,pressed?5:4);
            rectangle(c,pressed?'#faca77':'#798c9d',13,13,4,1);
            if(pressed)glow(c,15,16,15,'#fe9142',.22);
        });
    }
    const monitors=[cabinet(false),cabinet(true)];
    function studioTrim(c,u,v,i,j,id,hit) {
        if(id===8||id===9||id===19||id===20) {
            const sx=id===8||id===19?0:16;
            const sy=id<19?0:16;
            c.drawImage(monitors[hit>.56?1:0],sx,sy,16,16,u,v,16,16);
        }
        if(id===21||id===22) {
            const x=id===21 ? u+2 : u+6;
            rectangle(c,'#112039',x,v,8,16);
            rectangle(c,'#3a5176',x+1,v,6,16);
            rectangle(c,'#121e35',x+2,v,4,16);
            rectangle(c,j%4===1?'#55c4db':'#26688a',x+3,v+1,2,14);
            rectangle(c,'#7894a8',x+8,v,1,16);
            if(j%3===1) {
                const dx=id===21?u+12:u+1;
                for(let k=0;k<4;k++) rectangle(c,'#34476c',dx,v+2+k*3,3,1);
            }
        }
        if(id===13||id===2) {
            rectangle(c,'#152039',u,v+13,16,2);
            rectangle(c,'#3d6084',u,v+12,16,1);
            if(i%3===1) {
                rectangle(c,'#09162b',u+1,v+12,14,3);
                rectangle(c,hit>.55?'#b6f6ed':'#32879e',u+3,v+13,10,1);
            }
        }
    }

    const transit=layer(244,16,c=>{
        for(let i=0;i<4;i++) {
            const x=1+i*61;
            rectangle(c,'#141738',x,3,59,11);
            rectangle(c,'#414271',x+2,3,55,8);
            rectangle(c,'#7a6286',x+3,2,52,2);
            rectangle(c,'#242549',x+10,0,26,2);
            rectangle(c,'#f99e865f',x,11,59,1);
            for(let j=0;j<6;j++) {
                rectangle(c,'#111a35',x+5+j*8,5,7,4);
                rectangle(c,j%3?'#efa785':'#8faabc',x+6+j*8,6,5,2);
            }
            rectangle(c,'#151630',x+8,14,44,2);
        }
        rectangle(c,'#ffe898',242,8,2,3);
        rectangle(c,'#ff604e',0,8,2,2);
    });
    function rail(c,x,t) {
        const train=round(wrap(t*63-x*.43+440,1097))-295;
        rectangle(c,'#1b1d40',0,146,W,3);
        for(let i=-1;i<8;i++) {
            const u=i*49-wrap(round(x*.43),49);
            rectangle(c,'#171a39',u,149,4,H);
            rectangle(c,'#28254c',u-5,149,14,3);
        }
        if(train<W&&train>-244) {
            c.drawImage(transit,train,130);
            glow(c,train+244,139,14,'#ffd776',.33);
        }
    }

    function equalizer(c,x,y,t,hit) {
        rectangle(c,'#0e1934',0,y-32,W,34);
        rectangle(c,'#37507a',0,y-32,W,2);
        rectangle(c,'#142346',0,y-28,W,20);
        rectangle(c,'#37507a',0,y-5,W,1);
        for(let i=0;i<43;i++) {
            const idx=i+floor(x/8), u=i*8-wrap(x,8);
            const h=1+round((4+hit*3)*(.68+.32*sin(t*3+idx*.4))*abs(cos(t*2.4+idx*2.8)));
            rectangle(c,'#235377',u,y-10-h*2,6,h*2);
            rectangle(c,h>4?'#48becc':'#2e8da6',u,y-10-h*2,6,1);
        }
        for(let j=0;j<7;j++)rectangle(c,'#101731',0,y-11-j*2,W,1);
    }
    function liftShaft(c,x,y,t,hit) {
        const u=1632-x;
        if(u<-66||u>W) return;
        rectangle(c,'#071028',u,1152-y,64,1136);
        rectangle(c,'#192747',u+6,1152-y,52,1136);
        for(let j=0;j<8;j++) {
            const py=j*32-wrap(y,32);
            rectangle(c,'#0e172d',u,py,64,3);
            rectangle(c,'#263a5b',u,py+3,64,1);
            rectangle(c,'#283e5e',u+12,py+6,40,21);
            rectangle(c,'#101835',u+13,py+7,38,20);
            rectangle(c,'#1e2c4c',u+14,py+9,36,17);
        }
        for(const dx of [3,53]) {
            rectangle(c,'#090d22',u+dx,0,8,H);
            rectangle(c,'#354f75',u+dx+1,0,5,H);
            rectangle(c,'#829fba',u+dx+1,0,1,H);
            rectangle(c,'#101933',u+dx+5,0,1,H);
            for(let j=0;j<9;j++) {
                const py=j*30-wrap(y+round(t*20),30);
                rectangle(c,'#2b7a99',u+dx+2,py,3,9);
                rectangle(c,'#53d4d6',u+dx+2,py,3,3);
            }
        }
        const stops=[[1136,'RECORDS'],[1376,'WARP','left'],[1616,'BUILD','right'],[1856,'BOOKS','left'],[2096,'LIFT','up']];
        for(const [py,label,direction] of stops) {
            const v=py+68-y;
            if(v<-45||v>H+42) continue;
            plate(c,u+32,v,label,'#ffd275',direction);
            for(const dy of [-22,-14,29,37]) {
                if(py===2096&&dy>0||py===1136&&dy<0) continue;
                const phase=wrap(t*2+dy*.05,1);
                arrow(c,u+31,v+dy,dy<0?'up':'down',phase>.48?'#55bccb':'#377495');
            }
            glow(c,u+32,v,36,'#54bcdf',.08+hit*.08);
        }
    }

    const zoneInfo={
        SmokeMan:['SMOKE','#ff9558'], MirrorMan:['MIRROR','#63edf1'],
        LaserMan:['LASER','#ff85cb'], ShadowArena:['SHADOW','#d7a6ff']
    };
    function booth(c,u,v,zone,active,t) {
        if(u<-61||u>W+15||v<-26||v>H+90) return;
        const [label,light]=zoneInfo[zone];
        const glowColor=active?light:'#5c637a';
        rectangle(c,'#090c23',u-9,v-76,62,94);
        rectangle(c,'#233053',u-7,v-74,58,92);
        rectangle(c,'#11152e',u-5,v-72,54,90);
        rectangle(c,'#080d21',u+3,v-51,38,51);
        for(const dx of [-5,42]) {
            rectangle(c,'#354b6f',u+dx,v-53,7,71);
            rectangle(c,'#101b37',u+dx+1,v-52,5,68);
            for(let i=0;i<6;i++) {
                const y=v-49+i*11;
                const hot=active && wrap(floor(t*5)+i,6)<2;
                rectangle(c,hot?'#ecfffb':glowColor,u+dx+2,y,3,8);
            }
        }
        if(active) {
            for(let i=0;i<6;i++) {
                const py=v-round(wrap(t*29+13*i,48));
                rectangle(c,light+'88',u+8+i*5,py,1,4);
            }
            glow(c,u+22,v-23,40,light,.35);
        }
        plate(c,u+22,v-71,label,active?light:'#98a3b2');
        rectangle(c,'#ffc690',u+6,v-54,32,1);
        rectangle(c,active?light:'#f3615d',u+18,v-55,8,3);
    }
    // A record is both a trophy and the best run saved for this stage.
    const plaques=new Map();
    function recordPlaque(title,color,won,best) {
        const stamp=Number.isFinite(best)&&best>0 ? best.toFixed(2) : '';
        const caption=stamp?stamp+(stamp.length<=7?' SEC':'S'):won?'CLEARED':'';
        const old=plaques.get(title);
        if(old&&old.caption===caption) return old.image;
        const image=layer(84,118,c=>{
            rectangle(c,'#090c23',0,0,84,118);
            rectangle(c,won?'#a36853':'#476088',2,2,80,114);
            rectangle(c,'#192545',3,3,78,112);
            rectangle(c,'#10162f',6,6,72,106);
            if(won) {
                disk(c,'#ce6f3b',42,43,32);
                disk(c,'#ffce65',42,42,30);
                for(let r=28;r>8;r-=3) {
                    disk(c,'#d98a46',42,42,r);
                    disk(c,'#ffca6a',42,42,r-1);
                }
                for(let i=8;i<29;i++) {
                    const j=round(i*.72);
                    rectangle(c,'#fff4ae',42-j,42-j,2,1);
                    rectangle(c,'#ffd47d',42+j,42+j,2,1);
                }
                disk(c,'#0c172b',42,42,9);
                disk(c,color,42,42,7);
                disk(c,'#192545',42,42,2);
                glow(c,42,42,56,'#ffac3e',.22);
            } else {
                disc(c,42,42,31);
                disk(c,'#3b516d',42,42,6);
                disk(c,'#192545',42,42,2);
            }
            plate(c,42,78,title,won?'#ffd270':color);
            if(caption) type(c,caption,42-3*caption.length,98,'#ffe0a1');
            else for(let i=0;i<5;i++) rectangle(c,'#374465',28+6*i,101,4,1);
        });
        plaques.set(title,{caption,image});
        return image;
    }
    function recordWall(c,game,x,y) {
        if(y>1328) return;
        const py=1181-y;
        const prizes=game.gameState?.clears||{};
        let i=0;
        for(const [zone,[title,color]] of Object.entries(zoneInfo)) {
            const u=[1364,1498,1800,1934][i++]-x;
            if(u<-105||u>W+20) continue;
            const won=prizes[zone]||game.gameState[zone.toLowerCase()+'_defeated'];
            c.drawImage(recordPlaque(title,color,won,prizes[zone]?.best),u,py);
        }
    }
    function studio(c,game,x,y,t) {
        const hit=beat(game), base=2288-y;
        for(let i=-1;i<3;i++) {
            const px = floor(x/190)*190+i*190-x+42;
            rectangle(c,'#14203b',px,0,12,H);
            rectangle(c,'#060d23',px,0,3,H);
            rectangle(c,'#3b5074',px+9,0,2,H);
            for(let n=0;n<4;n++) {
                const v=n*68-wrap(y,68);
                rectangle(c,'#132241',px-1,v,14,6);
                rectangle(c,'#243c62',px+4,v+6,2,62);
                rectangle(c,'#317997',px+4,v+13,2,18);
            }
            if(px>0&&px<W) {
                rectangle(c,'#32bbcc',px+4,base-101,2,50);
                glow(c,px+5,base-75,15,'#249cf0',.35);
            }
        }
        if(base>0 && base<H+60) equalizer(c,x,base,t,hit);
        liftShaft(c,x,y,t,hit);
        recordWall(c,game,x,y);
        library(c,x,y);
        rectangle(c,'#0c142f',867-x,2110-y,4,5);
        rectangle(c,'#0c142f',985-x,2110-y,4,5);
        c.drawImage(sign,850-x,2115-y);
        plate(c,1114-x,2230-y,'LIFT','#ffda79','right');
        plate(c,1462-x,2230-y,'LIFT','#ffda79','right');
        plate(c,1912-x,2230-y,'ARENA','#d9a3ff','right');
        plate(c,2170-x,2230-y,'ARENA','#d9a3ff','right');
        plate(c,1338-x,2004-y,'LIBRARY','#ffda79','left');
        for(const e of game.entities) if(zoneInfo[e.destination]&&root.EntityTeleporter&&e instanceof EntityTeleporter)
            booth(c,round(e.pos.x)-x,round(e.pos.y)-y,e.destination,e.active,t);
    }

    // Lighting stays behind actors and over the scenic layers only. The
    // one-pixel shadow below the player's shoes is clipped at ledges.
    const falloff=layer(W,H,c=>{
        const g=c.createLinearGradient(0,54,0,234);
        g.addColorStop(0,'#0d0a2000');
        g.addColorStop(.27,'#110a241a');
        g.addColorStop(.63,'#0d092439');
        g.addColorStop(1,'#08091c58');
        rectangle(c,g,0,0,W,H);
        const v=c.createRadialGradient(160,110,104,160,110,205);
        v.addColorStop(0,'#0c0a2000');
        v.addColorStop(1,'#0a082344');
        rectangle(c,v,0,0,W,H);
    });
    const occlusion=layer(64,64,c=>{
        const g=c.createRadialGradient(32,32,2,32,32,32);
        g.addColorStop(0,'#160d35ac');
        g.addColorStop(.42,'#100d2f58');
        g.addColorStop(1,'#090d2a00');
        rectangle(c,g,0,0,64,64);
    });
    const spotlight=layer(76,49,c=>{
        for(let y=0;y<46;y++) {
            const width=4+round(y*.64);
            c.globalAlpha=(46-y)/210;
            rectangle(c,'#fff5be',38-width,y,2*width,1);
        }
        c.globalAlpha=1;
        glow(c,38,2,35,'#f9be73',.42);
        rectangle(c,'#ffdc8640',22,44,32,2);
    });

    // Low, stationary light across the three indoor fight floors keeps
    // moving silhouettes clear of the darker machinery.
    function footlights(c,art,tint,source) {
        if(!art.lights) art.lights=layer(W,91,ctx=>{
            const g=ctx.createLinearGradient(0,0,0,91);
            g.addColorStop(0,tint+'00');
            g.addColorStop(.45,tint+'11');
            g.addColorStop(.82,tint+'51');
            g.addColorStop(1,tint+'6c');
            rectangle(ctx,g,0,0,W,91);
            for(const x of [43,118,202,277]) glow(ctx,x,89,43,source,.29);
        });
        c.drawImage(art.lights,0,101);
    }

    function stageLight(c,game,x,y,p) {
        const outside=p.id!=='smoke'||y<220;
        for(const e of game.entities) {
            const u=round(e.pos.x)-x, v=round(e.pos.y)-y;
            if(u<-66||u>W+42||v<-64||v>H+54) continue;
            if(root.EntityPendantLamp&&e instanceof EntityPendantLamp) {
                c.drawImage(spotlight,u-30,v+19);
            } else if(root.EntityTeleporter&&e instanceof EntityTeleporter&&e.active) {
                glow(c,u+22,v-12,36,'#58c2de',.28);
            } else if(root.EntityComputer&&e instanceof EntityComputer) {
                glow(c,u+24,v+17,37,'#5cdd9d',.15);
            } else if(e.name==='bustershot' && outside && v<139) {
                const dx=e.flip?12:-12;
                c.drawImage(occlusion,u+dx-24,v-8,54,24);
            } else if(e===game.player||root.EntityEnemy&&e instanceof EntityEnemy) {
                const cx=u+round(e.size.x/2), cy=v+round(e.size.y/2);
                if(outside&&v<129&&!(p.id==='shadow'&&y>=1550)) c.drawImage(occlusion,cx-32,cy-32);
                if(e===game.player) glow(c,cx,cy,35,p.edge,.10);
            }
        }
    }
    function footShadow(c,game) {
        const player=game.player;
        if(!player||!player.standing||player._killed) return;
        const u=round(player.pos.x), v=round(player.pos.y+player.size.y);
        for(let dx=-2;dx<player.size.x+2;dx++) {
            if(!game.collisionMap.getTile(u+dx,v+1))continue;
            const h=dx>=1&&dx<player.size.x-1?2:1;
            rectangle(c,'#05082085',u+dx,v,1,h);
        }
    }

    // AFTER HOURS
    // Cars and fixtures use course coordinates. The Loop, river and lake
    // travel at different rates and slip by even while Ran stands still.
    const railInk=[
        null,
        {sky:['#090e34','#282769','#713578','#de5d77','#ffab76'],far:'#743f78',near:'#2b2251',shade:'#170f32',lamp:'#ffc172',body:'#707795',belt:'#bd3646',stripe:'#ff7953',edge:'#ffcf70'},
        {sky:['#030c25','#0e2356','#154976','#188497','#64d7bd'],far:'#22577a',near:'#122d56',shade:'#08172d',lamp:'#6bf0eb',body:'#537a9c',belt:'#12638a',stripe:'#46ccd1',edge:'#79fbe2'},
        {sky:['#24235c','#694887','#df6377','#ff9f67','#ffdb88'],far:'#b05876',near:'#602d5c',shade:'#291937',lamp:'#ffb779',body:'#83627e',belt:'#71264c',stripe:'#fa5e74',edge:'#ffd786'}
    ];
    function trainDusk(c,s,blank=false) {
        const ink=railInk[s], rng=random(810+s);
        const g=c.createLinearGradient(0,0,0,143);
        ink.sky.forEach((color,i)=>g.addColorStop(i/4,color));
        rectangle(c,g,0,0,W,H);
        for(let i=0;i<148;i++) {
            const x=rng(W),y=rng(107);
            rectangle(c,i%5?'#ffd3a875':'#fff3cc',x,y,1,1);
            if(i%23===0) {
                rectangle(c,'#fff5e16e',x-1,y,3,1);
                rectangle(c,'#fff5e16e',x,y-2,1,5);
            }
        }
        if(blank)return;
        const x=s===1?225:s===2?98:205,y=s===1?70:s===2?66:100,r=s===1?29:s===2?21:36;
        glow(c,x,y,89,s===2?'#58e5ed':'#fb947c',.42);
        glow(c,x,y,54,s===2?'#7dd2ef':'#ffba78',.45);
        const moon=c.createLinearGradient(0,y-r,0,y+r);
        moon.addColorStop(0,s===2?'#d0fdf9':'#ffefbb');
        moon.addColorStop(1,s===1?'#ffa487':s===2?'#83d7da':'#ffb95e');
        disk(c,moon,x,y,r);
        if(s<3) {
            for(let i=0;i<31;i++) {
                const u=rng(r*2)-r,v=rng(r*2)-r,q=rng(5)+1;
                if(u*u+v*v<(r-q)**2)disk(c,'#51437826',x+u,y+v,q);
            }
            for(let i=1;i<=3;i++)ring(c,x,y,r+i*4,'#fff7cc26');
        }
        for(let i=0;i<80;i++){
            const u=rng(360)-32,v=52+rng(82);
            rectangle(c,i%4?'#ffd6b21a':ink.near+'35',u,v,14+rng(68),rng(3)+1);
        }
    }
    // Give each landmark its own silhouette. The stepped tower and TV
    // masts, ribbed apartments and braced observation deck read in motion.
    function cityBlock(c,x,y,w,h,ink,rng) {
        rectangle(c,ink.near,x,y,w,h);
        rectangle(c,ink.shade,x,y,round(w*.27),h);
        rectangle(c,ink.far,x+w-2,y,2,h);
        rectangle(c,ink.lamp+'8c',x+1,y,w-2,1);
        for(let i=x+2;i<x+w-2;i+=4)for(let j=y+4;j<y+h-1;j+=5) {
            if(rng(5)<2) rectangle(c,rng(5)?ink.lamp+'78':'#c3fdf7ae',i,j,2,1+rng(2));
        }
    }
    function tower(c,x,y,ink,rng) {
        cityBlock(c,x-15,y+53,37,76,ink,rng);
        cityBlock(c,x-8,y+28,23,94,ink,rng);
        cityBlock(c,x-4,y,14,116,ink,rng);
        for(const u of [x-3,x+8]) {
            rectangle(c,ink.shade,u,y-18,1,19);
            rectangle(c,'#eac4cf',u,y-13,1,4);
            rectangle(c,'#ffa494',u-1,y-18,3,2);
            glow(c,u,y-18,7,'#ff466c',.6);
        }
        for(const v of [5,27,50]) rectangle(c,ink.lamp,x-4,y+v,14,1);
        for(let i=0;i<3;i++)rectangle(c,'#0d133871',x+i*4,y+8,1,93);
    }
    function lakeTower(c,x,y,ink,rng) {
        for(const k of [-1,1]){
            rectangle(c,ink.shade,x+6*k,y-22,1,23);
            rectangle(c,'#ffa290',x+6*k,y-22,1,2);
        }
        for(let j=0;j<94;j++){
            const d=8+floor(j/17);
            rectangle(c,ink.near,x-d,y+j,2*d+1,1);
            rectangle(c,ink.shade,x-d,y+j,4,1);
            if(j%4===0)for(let u=-d+4;u<d-2;u+=3)
                if(rng(2)) rectangle(c,ink.lamp+'76',x+u,y+j,2,1);
        }
        rectangle(c,ink.lamp,x-8,y+3,17,2);
        for(let j=0;j<5;j++) {
            const v=y+9+16*j;
            stroke(c,ink.shade,x-8-j,v,x+8+j,v+16);
            stroke(c,ink.shade,x+8+j,v,x-8-j,v+16);
        }
    }
    function twinBalconies(c,x,y,ink,rng) {
        for(const u of [x,x+24]) {
            rectangle(c,ink.near,u+3,y,14,78);
            for(let j=0;j<16;j++) {
                const v=y+3+j*5;
                rectangle(c,ink.shade,u,v,20,3);
                rectangle(c,ink.far,u+1,v+3,18,1);
                for(let k=0;k<4;k++)if(rng(3))rectangle(c,ink.lamp+'87',u+k*5+1,v,2,1);
            }
        }
    }
    function trainCity(c,s,far) {
        const ink=railInk[s],rng=random(3300+s*16+Number(far));
        const horizon=s===1?182:145;
        for(let i=0;i<640;){
            const w=8+rng(far?15:24),h=(far?20:14)+rng(s===3?20:far?54:37);
            const y=horizon-h;
            if(far) {
                rectangle(c,ink.far,i,y,w,h);
                if(rng(2))rectangle(c,ink.far,i+2,y-rng(9),w-5,9);
                for(let j=0;j<9;j++) rectangle(c,ink.lamp+'66',i+rng(w),y+rng(h),1,1);
            } else cityBlock(c,i,y,w,h,ink,rng);
            i+=w+rng(4);
        }
        if(far)return;
        if(s!==3) {
            const rise=horizon-130;
            tower(c,136,rise+4,ink,rng);
            lakeTower(c,353,rise+22,ink,rng);
            twinBalconies(c,262,rise+55,ink,rng);
            cityBlock(c,179,rise+51,18,94,ink,rng);
            cityBlock(c,417,rise+34,19,116,ink,rng);
            cityBlock(c,506,rise+46,28,104,ink,rng);
            for(const u of [145,190,301,478,602]) {
                cityBlock(c,u,rise+76,12+rng(20),60,ink,rng);
            }
        }
        for(let i=0;i<640;i+=3)rectangle(c,ink.lamp+'75',i,horizon-1,rng(3)+1,1);
        rectangle(c,ink.shade,0,horizon,640,H-horizon);
        if(s===1) {
            for(let i=0;i<640;i+=18) {
                const y=156-rng(21);
                rectangle(c,ink.shade,i,y,21,H-y);
                rectangle(c,ink.shade,i+4,y-4,9,6);
                for(let k=0;k<5;k++)rectangle(c,'#b4597454',i+3+rng(14),y+4+rng(21),2,1);
            }
        } else {
            const g=c.createLinearGradient(0,horizon,0,H);
            g.addColorStop(0,s===2?'#164866':'#824069');
            g.addColorStop(1,ink.shade);
            rectangle(c,g,0,horizon,640,H-horizon);
            for(let i=0;i<1830;i++) {
                const u=rng(640),v=horizon+rng(90);
                rectangle(c,i%4?ink.near:ink.lamp+'46',u,v,rng(10)+1,1);
            }
        }
    }
    function trainBackdrop(c,s) {
        const ink=railInk[s],rng=random(7300+s);
        if(s===2) {
            for(let i=0;i<640;i+=160) {
                const frame='#101b37';
                for(let y=0;y<38;y+=6) rectangle(c,'#243359',i,y,160,3);
                for(let j=0;j<8;j++) {
                    const x=i+20*j;
                    for(let d=0;d<4;d++) {
                        stroke(c,frame,x+d,11,x+20+d,39);
                        stroke(c,frame,x+20+d,11,x+d,39);
                    }
                }
                rectangle(c,frame,i,0,160,13);
                rectangle(c,frame,i,38,160,6);
                rectangle(c,'#36466a',i,42,160,1);
                rectangle(c,'#7ae2df',i+64,43,32,2);
                glow(c,i+80,45,28,'#47e4de',.34);
                rectangle(c,frame,i+5,12,14,210);
                rectangle(c,'#273954',i+7,11,3,210);
                for(let k=0;k<5;k++){
                    stroke(c,frame,i+8,98+k,i+48,43+k);
                    stroke(c,frame,i+13,99+k,i-32,43+k);
                }
                rectangle(c,'#0a122f',i+2,102,20,8);
            }
        } else {
            for(let i=0;i<640;i+=128) {
                const y=121+rng(29);
                rectangle(c,ink.shade,i+2,y,4,H-y);
                rectangle(c,ink.shade,i+2,y,20,2);
                stroke(c,ink.shade,i+4,y+13,i+16,y);
                rectangle(c,ink.lamp,i+13,y+2,9,2);
                glow(c,i+17,y+3,18,ink.lamp,.38);
            }
        }
    }
    function bridgePost(c,x) {
        const shade='#0e1330', steel='#344367',hi='#596685';
        rectangle(c,shade,x-11,0,23,H);
        rectangle(c,steel,x-9,0,18,H);
        rectangle(c,shade,x-6,0,11,H);
        for(let j=0;j<8;j++) {
            const y=j*31;
            for(let k=0;k<3;k++) {
                stroke(c,steel,x-6+k,y,x+4+k,y+28);
                stroke(c,steel,x+4+k,y,x-6+k,y+28);
            }
            rectangle(c,shade,x-11,y,22,6);
            rectangle(c,steel,x-10,y+1,20,4);
            rectangle(c,hi,x-8,y+2,2,2);
            rectangle(c,hi,x+6,y+2,2,2);
        }
        for(const d of [-1,1]) {
            for(let k=0;k<7;k++) stroke(c,shade,x+d*7,94+k,x+d*61,21+k);
            stroke(c,steel,x+d*8,94,x+d*61,21);
        }
        rectangle(c,shade,x-66,0,132,22);
        rectangle(c,steel,x-65,17,130,3);
        rectangle(c,hi,x-64,19,128,1);
        rectangle(c,shade,x-14,75,28,19);
        rectangle(c,steel,x-12,76,24,16);
        rectangle(c,shade,x-10,77,20,14);
        for(let j=0;j<3;j++)rectangle(c,'#da8048',x-8+j*6,79,3,10);
        glow(c,x,84,21,'#fe7546',.32);
    }
    function stopBoard(c,x,y,title,s) {
        const w=title.length*12+26;
        const ink=railInk[s];
        for(const dx of [13,w-16]) {
            rectangle(c,'#0b1026',x+dx,0,4,y+3);
            rectangle(c,'#506082',x+dx+1,0,1,y+1);
        }
        rectangle(c,'#0a0d22',x-2,y+1,w+4,37);
        rectangle(c,'#99b4c6',x,y,w,36);
        rectangle(c,'#233758',x+1,y+1,w-2,34);
        rectangle(c,'#10162d',x+3,y+3,w-6,22);
        rectangle(c,ink.edge,x+4,y+4,w-8,1);
        type(c,title,x+12,y+8,'#fff4cf',2);
        rectangle(c,'#e6e7d7',x+3,y+26,w-6,8);
        for(const v of [27,32])rectangle(c,'#56accc',x+4,y+v,w-8,1);
        for(let k=0;k<4;k++){
            const u=x+round(w/2)-17+11*k;
            rectangle(c,'#c93846',u-2,y+29,5,2);
            rectangle(c,'#c93846',u,y+28,1,4);
            rectangle(c,'#c93846',u-1,y+31,3,1);
        }
        glow(c,x+w*.5,y+21,w*.53,ink.lamp,.09);
    }
    function gantry(c,x,s) {
        const y=41;
        if(s===1) {
            bridgePost(c,8);
            stopBoard(c,36,y,'THE LOOP',1);
        } else {
            bridgePost(c,x);
            stopBoard(c,x+27,y,s===2?'RIVER RUN':'LAKE SHORE',s);
        }
    }
    function bogie(c,w,cy,ink) {
        const deep='#0c1024',steel='#34435e',light='#687395';
        if(cy>98) {
            const h=cy-90;
            rectangle(c,deep,4,79,w-8,h+6);
            rectangle(c,'#202640',7,83,w-14,h+1);
            for(let dx=10;dx<w-20;dx+=25) {
                rectangle(c,'#101830',dx,83,22,h);
                for(let k=0;k<3;k++) {
                    stroke(c,steel,dx+k,83,dx+18+k,83+h);
                    stroke(c,steel,dx+18+k,83,dx+k,83+h);
                }
            }
            for(const u of [9,w-21]){
                rectangle(c,deep,u,78,12,h+6);
                rectangle(c,ink.belt,u+2,79,8,h+4);
                rectangle(c,steel,u+3,79,6,h+4);
                rectangle(c,light,u+5,79,2,h+4);
                for(let k=0;k<h;k+=7)rectangle(c,deep,u+2,81+k,8,2);
            }
        }
        rectangle(c,deep,3,cy-9,w-6,10);
        rectangle(c,steel,4,cy-9,w-8,2);
        for(const x of [16,w-17]) {
            disk(c,deep,x,cy,12);
            ring(c,x,cy,10,steel);
            ring(c,x,cy,8,'#1d2944',2);
            disk(c,steel,x,cy,5);
            disk(c,deep,x,cy,3);
            rectangle(c,steel,x-10,cy-5,21,3);
            rectangle(c,light,x-8,cy-5,8,1);
        }
    }
    function nightRails(c,x,t) {
        const dark=c.createLinearGradient(0,199,0,H);
        dark.addColorStop(0,'#080b2000');
        dark.addColorStop(1,'#070a20ec');
        rectangle(c,dark,0,198,W,42);
        for(let i=-wrap(round(t*161+x),32);i<W;i+=32) {
            rectangle(c,'#171632',i,229,13,11);
            rectangle(c,'#46314c',i+2,231,9,3);
            rectangle(c,'#cb4853',i+4,232,5,1);
        }
        rectangle(c,'#17132d',0,234,W,6);
        rectangle(c,'#36233e',0,234,W,1);
        for(let j=0;j<12;j++) {
            const u=wrap(j*47-x*1.3-t*(218+j*6),358)-24;
            rectangle(c,'#ad51626b',u,222+j%8*2,4+j,1);
        }
    }

    function carriage(c,car,n) {
        const w=car.width,ink=railInk[car.section],rng=random(231+n*57);
        const black='#0b1025',light='#a3c8d2',metal='#3b4a66',dim='#1e2846';
        rectangle(c,black,0,0,w,85);
        rectangle(c,ink.body,2,6,w-4,76);
        rectangle(c,light,2,7,w-4,4);
        rectangle(c,metal,1,12,w-2,3);
        rectangle(c,dim,2,14,w-4,2);
        rectangle(c,metal,3,16,w-6,32);
        for(let k=0;k<4;k++){
            rectangle(c,light,2,51+4*k,w-4,1);
            rectangle(c,metal,2,53+4*k,w-4,2);
        }
        rectangle(c,ink.belt,2,39,w-4,10);
        rectangle(c,ink.stripe,2,39,w-4,2);
        rectangle(c,ink.stripe,3,47,w-6,1);
        rectangle(c,dim,2,66,w-4,13);
        rectangle(c,black,2,69,w-4,2);
        rectangle(c,'#10152b',2,76,w-4,12);
        for(let x=5;x<w-10;x+=8)rectangle(c,metal,x,79,6,2);
        bogie(c,w,max(84,H-car.y-10),ink);
        // Lit compartments, sliding doors and small passenger silhouettes.
        const slots=floor((w-12)/25);
        const ww=Math.floor((w-10)/slots);
        for(let i=0;i<slots;i++) {
            const x=5+i*ww;
            const door=i===0||i===slots-1&&slots>3||i%6===4;
            if(door) {
                rectangle(c,dim,x,13,ww-1,55);
                rectangle(c,black,x+2,14,ww-5,53);
                const pane=floor((ww-7)/2);
                for(let j=0;j<2;j++) {
                    const a=x+3+j*(pane+1);
                    rectangle(c,ink.body,a,16,pane,49);
                    rectangle(c,light,a,16,1,47);
                    rectangle(c,black,a+1,18,pane-2,16);
                    rectangle(c,ink.lamp,a+2,19,pane-4,12);
                    rectangle(c,'#54244985',a+2,26,pane-4,5);
                    rectangle(c,ink.belt,a,39,pane,9);
                    rectangle(c,ink.stripe,a,39,pane,2);
                    rectangle(c,black,a+(j?1:pane-3),43,2,6);
                    rectangle(c,dim,a+2,58,pane-4,4);
                }
            } else {
                rectangle(c,dim,x,16,ww-2,21);
                rectangle(c,black,x+1,17,ww-4,19);
                const lit=rng(6)>0;
                const pane=lit?ink.lamp:'#39436d';
                rectangle(c,pane,x+2,18,ww-6,16);
                rectangle(c,lit?'#fff1bd':'#7586ac',x+2,18,ww-6,2);
                rectangle(c,'#19123957',x+2,25,ww-6,9);
                rectangle(c,'#120f2c66',x+9,20,1,14);
                if(rng(4)) {
                    const dx=x+7+rng(ww-15);
                    disk(c,dim,dx,27,3);
                    rectangle(c,dim,dx-4,31,9,3);
                    rectangle(c,dim,dx-2,29,5,4);
                    if(rng(2))rectangle(c,dim,dx-4,26,9,1);
                }
                rectangle(c,'#ffffe863',x+3,21,2,10);
                for(let q=0;q<5;q++)rectangle(c,metal,x+11+q*2,55,1,6);
                if(i%3===1) {
                    const number=String(200+n);
                    type(c,number,x+3,41,'#180d29');
                    type(c,number,x+3,40,'#ffd7a6');
                }
            }
        }
        for(const x of [0,w-5]) {
            rectangle(c,black,x,6,5,62);
            rectangle(c,dim,x+1,7,3,58);
            rectangle(c,metal,x+1,9,1,53);
            for(let k=0;k<4;k++)rectangle(c,light,x+1,12+k*16,2,2);
        }
        // Continuous bright lip against the dark ribs along the roof.
        rectangle(c,black,0,0,w,7);
        rectangle(c,ink.edge,0,0,w,2);
        rectangle(c,'#fffbd4',0,0,w,1);
        rectangle(c,ink.belt,0,3,w,3);
        for(let x=10;x<w-8;x+=8)rectangle(c,ink.stripe,x,3,5,1);
        for(const x of [0,w-8]) {
            rectangle(c,ink.edge,x,3,8,3);
            for(let k=0;k<3;k++)rectangle(c,black,x+4-k,3+k,2,1);
        }
    }
    function goldRecord(c,x,y,n,t) {
        glow(c,x,y,17,'#ff9b39',.32);
        disk(c,'#180d2d',x,y,9);
        disk(c,'#ffb537',x,y,8);
        ring(c,x,y,7,'#fff4a1');
        ring(c,x,y,5,'#c56c36');
        disk(c,'#542454',x,y,3);
        disk(c,'#fff8c2',x,y,1);
        if(sin(4*t+n)>.5) {
            rectangle(c,'#ffffd2',x+3,y-6,7,1);
            rectangle(c,'#ffffd2',x+6,y-9,1,7);
        }
    }
    function stationSign(c,x,y,title,color,direction) {
        const w=title.length*6+(direction?20:11),u=x-round(w/2);
        rectangle(c,'#0c1026',u,y,w,17);
        rectangle(c,color,u+1,y+1,w-2,14);
        rectangle(c,'#141b35',u+2,y+2,w-4,12);
        type(c,title,u+6,y+5,color);
        if(direction) arrow(c,u+w-9,y+8,direction,color);
    }
    function signal(c,e,x,y,t) {
        const finish=e.kind==='finish',on=e.lit;
        const color=on?'#83ffdb':finish?'#ffe88e':'#82cced';
        const label=max(41,y-88),top=label+22;
        rectangle(c,'#10132e',x-2,top,7,y-top);
        rectangle(c,'#415782',x-1,top+2,4,y-top-4);
        rectangle(c,'#b9e7ef',x-1,top+1,1,y-top-3);
        rectangle(c,'#191733',x-5,y-7,13,7);
        rectangle(c,color,x-5,y-6,13,2);
        for(let j=0;j<4;j++)for(let k=0;k<6;k++)
            rectangle(c,(j+k)%2?'#121639':color,x+4+k*4,top+j*4+round(1.5*sin(t*5+k*.5)),4,5);
        stationSign(c,x,label,finish?'FINISH':on?'SAVED':'SAVE',color);
        rectangle(c,'#11162d',x-5,y-48,14,24);
        rectangle(c,'#516587',x-4,y-47,12,22);
        rectangle(c,'#0e1430',x-3,y-46,10,20);
        for(let i=0;i<2;i++) {
            const u=x+2,v=y-41+10*i;
            disk(c,i===Number(on)?color:'#203255',u,v,4);
            if(i===Number(on))glow(c,u,v,17,color,.36);
        }
        if(e.flash>0)glow(c,x,y-38,47,color,.45*e.flash);
    }
    function trainPiece(c,e,t,hit) {
        const x=e.pos.x,y=e.pos.y,w=e.size.x,h=e.size.y;
        if(e.kind==='station'||e.kind==='finish') {
            signal(c,e,x,y+h-1,t);
        } else if(e.kind==='record') {
            goldRecord(c,x+10,y+10,x*.04,t);
        } else if(e.kind==='woofer'){
            // Loose speaker cabinets on the rail burst on contact.
            rectangle(c,'#090d26',x-1,y-1,w+2,h+2);
            rectangle(c,'#539ece',x,y,w,h);
            rectangle(c,'#151935',x+1,y+1,w-2,h-2);
            disk(c,'#060b20',x+11,y+12,9);
            ring(c,x+11,y+12,8,'#5157a3');
            ring(c,x+11,y+12,6+round(hit),'#35dfdc');
            arrow(c,x+9,y+12,'right','#ffffc2');
            for(const u of [x+2,x+w-4]){
                rectangle(c,'#befff6',u,y+2,2,2);
                rectangle(c,'#befff6',u,y+h-4,2,2);
            }
            glow(c,x+11,y+12,15,'#3cf9eb',.14+.15*hit);
        } else if(e.kind==='speaker') {
            rectangle(c,'#060923',x,y,w,h);
            rectangle(c,'#f87a45',x+1,y+1,w-2,h-2);
            rectangle(c,'#4a2851',x+2,y+2,w-4,h-4);
            for(const d of [3,w-5]) {
                rectangle(c,'#ffcf6e',x+d,y+3,2,2);
                rectangle(c,'#ffcf6e',x+d,y+h-5,2,2);
            }
            for(let j=0;j<3;j++)rectangle(c,'#1d1135',x+7,y+4+j*2,12,1);
            disk(c,'#150e2d',x+13,y+21,10);
            ring(c,x+13,y+21,8,'#b04a44');
            ring(c,x+13,y+21,5+round(hit*2),'#ffb03b');
            disk(c,'#fff2a2',x+13,y+21,2);
            if(x===188)stationSign(c,x+13,y-25,'FIRE','#ffce58','down');
        } else if(e.kind==='spring') {
            const lift=round(e.flash*26);
            rectangle(c,'#0a112c',x-1,y-1,w+2,h+3);
            rectangle(c,'#167e99',x,y+2,w,h-3);
            for(let dx=2;dx<w;dx+=5) {
                rectangle(c,'#9ffff1',x+dx,y+3,3,2);
                if(lift){
                    rectangle(c,'#061e32',x+dx-1,y-lift+2,5,lift);
                    rectangle(c,'#42bdd0',x+dx,y-lift+2,2,lift);
                    for(let j=0;j<lift;j+=3)rectangle(c,'#acfff1',x+dx,y-j+1,3,1);
                }
            }
            rectangle(c,'#071633',x-1,y-lift-1,w+2,4);
            rectangle(c,'#83ffde',x,y-lift,w,2);
            for(let i=0;i<2;i++)for(let j=0;j<3;j++)
                arrow(c,x+6+j*9,y-6-i*6-lift-round(hit*3),'up',i?'#43dbcf':'#b5ffec');
            glow(c,x+15,y,25,'#69fddd',.24+.1*hit);
            if(!e.route.express)stationSign(c,x-8,y-(e.boost?104:92),'SPRING','#8affa9','up');
        } else if(e.kind==='pulse') {
            breaker(c,e,x,y+h,w,t);
        }
    }

    // A live power rail collapses into its housing over the final half
    // beat. Its two contacts and exposed wires follow the collision height.
    function breaker(c,e,x,base,w,t) {
        const hue=e.hot?'#ff4356':e.warning?'#ffbd38':'#63fdd9';
        const height=e.height||0,top=base-height;
        rectangle(c,'#080c22',x-3,base-3,w+6,9);
        rectangle(c,'#354469',x-2,base-2,w+4,7);
        rectangle(c,'#14152f',x,base-1,w,5);
        for(let i=0;i<6;i++){
            const on=e.hot||e.warning&&i<=(e.phase-2.95)*6||!e.warning&&i<(2.95-e.phase)*3.4;
            rectangle(c,on?hue:'#453e59',x+2+i*4,base+1,3,2);
        }
        for(const u of [x-2,x+w-2]){
            rectangle(c,'#080d27',u,base-5,4,5);
            rectangle(c,hue,u+1,base-4,2,3);
        }
        if(e.hot) {
            rectangle(c,'#ee2a4f70',x,top,w,height);
            for(const u of [x,x+w-3]){
                rectangle(c,'#8c1839',u,top,3,height);
                rectangle(c,hue,u+1,top,2,height);
            }
            for(let i=0;i<3;i++) {
                for(let j=2;j<height;j++) {
                    const u=x+6+i*7+round(1.6*sin(t*29+j*.62+i*2));
                    rectangle(c,hue,u-1,top+j,3,1);
                    rectangle(c,'#fff6bd',u,top+j,1,1);
                }
            }
            rectangle(c,'#4f102b',x-1,top-1,w+2,4);
            rectangle(c,hue,x-1,top,w+2,2);
            rectangle(c,'#fff7bc',x+2,top,w-4,1);
            glow(c,x+13,top+3,22,hue,.48);
        } else if(e.warning) {
            const count=1+floor((e.phase-2.95)*5);
            rectangle(c,'#ff9a3d35',x,base-21,w,20);
            for(let i=0;i<count;i++)for(const u of [x,x+w-2])
                rectangle(c,hue,u,base-5-i*3,2,2);
            rectangle(c,'#281531',x+10,base-21,7,15);
            rectangle(c,hue,x+12,base-19,3,7);
            rectangle(c,hue,x+12,base-10,3,2);
        } else {
            rectangle(c,hue,x,base-1,w,1);
            if(e.flash>0&&!reduce.matches) {
                const u=round((.24-e.flash)*48);
                for(const side of [-1,1])
                    stroke(c,hue,x+13+side*(11+u),base-3-u,x+13+side*(15+u),base-5-u);
                glow(c,x+13,base,21,hue,e.flash*2.2);
            }
        }
    }

    // The carrier accelerates the player across short floating rails.
    // Only the three launch pads are visible on the regular replay path.
    function expressTrack(c,route,scroll,hit,t) {
        if(!route.expressOpen)return;
        for(const line of route.expressLines){
            const x=line.start,y=line.y;
            if(x<scroll-64||x>scroll+W+32)continue;
            if(route.express!==line)stationSign(c,x+14,y-89,'EXPRESS','#75ffe2','up');
            rectangle(c,'#080e29',x-2,y-4,36,11);
            rectangle(c,'#43d4cd',x-1,y-2,34,6);
            rectangle(c,'#f6fff1',x,y-2,32,2);
            for(let i=0;i<4;i++)arrow(c,x+4+i*8,y-9-round(hit*4),'up',i%2?'#d5fff0':'#59f5d5');
            glow(c,x+16,y-3,23,'#5bfcda',.2+hit*.3);
        }
        if(!route.express)return;
        for(const d of route.express.pads) {
            const {x,y,width:w}=d;
            if(x+w<scroll-42||x>scroll+W+16)continue;
            rectangle(c,'#070c25',x-1,y-1,w+2,10);
            rectangle(c,'#4d4585',x,y+1,w,6);
            rectangle(c,'#162449',x+4,y+2,w-8,6);
            rectangle(c,'#47dfd6',x,y,w,3);
            rectangle(c,'#e1fff0',x,y,w,1);
            for(let i=6;i<w-6;i+=4){
                const on=wrap(i+t*74,22)<9;
                rectangle(c,on?'#8dfffa':'#396d97',x+i,y+4,2,2);
            }
            for(const u of [x+3,x+w-13]){
                rectangle(c,'#060c24',u,y+7,10,5);
                rectangle(c,'#9463cc',u+1,y+8,8,2);
                rectangle(c,'#8effef',u+2,y+10,6,1);
                if(!reduce.matches)glow(c,u+5,y+11,9,'#57ebfd',.25+.25*hit);
            }
            if(d.dash){
                stationSign(c,x+16,y-48,'DASH','#ffd774','right');
                for(let j=0;j<3;j++){
                    const u=x+w+12+j*10;
                    rectangle(c,'#0e142f',u-3,y-30,9,11);
                    arrow(c,u,y-25,'right',hit>.5?'#fffed4':'#ffca68');
                }
            }
        }
    }

    // A live cable dips between the upper and lower roofs. Draw the
    // same smooth profile that catches the player's feet on each step.
    function grindRails(c,r,scroll,hit,t) {
        for(const d of r.rails){
            if(d.end<scroll-58||d.start>scroll+W+32)continue;
            const rising=d.landing<d.y,live=r.grind===d;
            const rim=live?'#fff196':'#8dffeb',rail=live?'#ffa747':'#24c9c9';
            const a=max(d.start,floor(scroll)),b=min(d.end,scroll+W);
            // Rear brace and hanger bolts.
            for(let u=a;u<=b;u++){
                const y=round(r.railY(d,u)),v=(u-d.start)/(d.end-d.start);
                const slack=8+round(7*sin(v*PI));
                rectangle(c,'#0a0e29',u,y+slack,1,4);
                rectangle(c,'#7390a9',u,y+slack,1,1);
                if((u-d.start)%18===0){
                    rectangle(c,'#0a0e29',u-1,y+4,4,slack-3);
                    rectangle(c,'#35577a',u,y+5,1,slack-4);
                    rectangle(c,'#69baeb',u,y+slack,2,1);
                }
            }
            for(let u=a;u<=b;u++){
                const y=round(r.railY(d,u));
                rectangle(c,'#070a25',u,y-1,1,8);
                rectangle(c,rail,u,y,1,3);
                rectangle(c,rim,u,y,1,2);
                rectangle(c,'#45678e',u,y+4,1,1);
                if(wrap(u-d.start-floor(t*95),26)<8)rectangle(c,'#fffce0',u,y,1,2);
                if(!reduce.matches&&abs(wrap(u-d.start-r.beats*72,72)-36)<9)
                    rectangle(c,'#faffca',u,y,1,3);
            }
            for(const u of [d.start,d.end-8]){
                const y=round(r.railY(d,u));
                rectangle(c,'#080d28',u-1,y-2,10,11);
                rectangle(c,'#83629b',u,y,8,7);
                rectangle(c,rim,u,y,8,2);
                rectangle(c,'#0a1232',u+1,y+3,6,3);
                rectangle(c,rail,u+2,y+4,4,1);
            }
            if(!rising){
                stationSign(c,d.start+22,d.y-51,'GRIND','#8ffdec','right');
            } else {
                stationSign(c,d.start+33,d.y-68,'GRIND','#8ffdec','right');
                for(let j=0;j<2;j++)for(let k=0;k<3;k++)
                    arrow(c,d.end-17+8*k,d.landing-5-j*7,'up',j?rim:'#e8ffff');
            }
            for(let j=0;j<3;j++){
                const u=d.start+21+j*10,y=round(r.railY(d,u))-9;
                rectangle(c,'#0a1431',u-3,y-5,9,11);
                arrow(c,u,y,'right',hit>.45?'#fff1a2':rim);
            }
        }
    }

    function railEffects(c,game,r,t){
        if(reduce.matches)return;
        if(r.grind||r.thrust){
            const p=game.player,x=round(p.pos.x+11),y=round(p.pos.y+30);
            for(let i=0;i<12;i++){
                const a=wrap(t*(4+i%3)+i*.314,1);
                const v=y-9-i*2+round(sin(i*27)*6);
                const u=x-18-round(a*(36+i));
                rectangle(c,i%3?'#b7ffff88':'#fffadbaf',u,v,round((14+i)*(1-a))+1,1);
            }
            if(r.grind){
                const d=r.grind;
                const dy=(r.railY(d,x+5)-r.railY(d,x-5))*.1;
                for(let i=0;i<17;i++){
                    const a=wrap(t*(2.2+i%4)+.7*i,1);
                    const dx=round(a*(28+i*2));
                    const u=x-6-dx,v=round(y-dy*dx-(8+(i*23)%37)*a+26*a*a);
                    stroke(c,i%2?'#fdb955':'#fffbe3',u,v,u+round(5*(1-a)),v+round(4*(1-a)));
                }
                glow(c,x-4,y-1,21,'#ffae3c',.65);
                rectangle(c,'#fffac6',x-15,y-1,23,2);
                rectangle(c,'#ffb14a',x-11,y+1,18,1);
            }
        }
        if(r.express){
            const p=game.player;
            for(let i=0;i<5;i++){
                const a=wrap(t*3.2+i*.23,1);
                rectangle(c,i%2?'#87fff0aa':'#efffff88',p.pos.x-7-a*48,p.pos.y+9+i*5,round(5+18*(1-a)),1);
            }
        }
        for(const f of r.effects){
            const a=f.age/f.life,x=f.x,y=f.y,fade=1-a,out=1-fade*fade;
            c.save();
            c.globalAlpha=1-a*a;
            if(f.kind==='land'){
                const d=f.span;
                const left=max(d.x,round(x-50*out)),right=min(d.x+d.width,round(x+50*out));
                const color=f.beat?'#ffdf80':'#87ffeb';
                if(left<right){
                    rectangle(c,color,left,y+1,right-left,1);
                    for(const u of [left,right-3]){
                        rectangle(c,'#fffce5',u,y,3,3);
                        glow(c,u,y,10,color,.46);
                    }
                }
            } else if(f.kind==='grind'||f.kind==='crash'){
                const crash=f.kind==='crash';
                if(crash&&a<.52){
                    const radius=round(12+out*24);
                    if(a<.22){
                        disk(c,'#201235ce',x,y,radius+1);
                        disk(c,'#ff9366',x,y,radius-2);
                        disk(c,'#fff5b4',x,y,radius-6);
                        for(let j=0;j<10;j++){
                            const angle=.38+j*PI/5;
                            const len=radius+(j%2?13:8);
                            const u=x+round(cos(angle)*len),v=y+round(sin(angle)*len);
                            for(let i=-3;i<=3;i++)stroke(c,abs(i)>1?'#ffad48':'#fffde0',
                                x+round(cos(angle)*9-sin(angle)*i),y+round(sin(angle)*9+cos(angle)*i),u,v);
                        }
                    }
                    ring(c,x,y,radius,'#ffde67',2);
                    ring(c,x,y,radius+3,'#fff9c6');
                    glow(c,x,y,39,'#ffc977',fade*.61);
                }
                for(let i=0;i<(crash?17:9);i++){
                    const angle=i*2.4,reach=out*(crash?55:31)*(1-i%5*.1);
                    const u=x+cos(angle)*reach+24*out,v=y+sin(angle)*reach-30*a+53*a*a;
                    const ink=['#ffc052','#6affef','#fffdea'][i%3];
                    const len=(crash?9:5)*fade;
                    if(crash&&i%3===1){
                        rectangle(c,'#080b23',u-1,v-1,6,6);
                        rectangle(c,ink,u,v,4,3);
                    } else stroke(c,ink,u,v,u+round(cos(angle)*len),v+round(sin(angle)*len));
                }
            } else if(f.kind==='launch'){
                for(let j=0;j<7;j++){
                    const u=x+4*(j-3)+round(13*a*(j-3));
                    const v=y-10-(46+(j*31)%24)*out;
                    stroke(c,j%2?'#cafff4':'#54ffd8',u,v,u-round((j-3)*fade*3),v+round(16*fade));
                    if(j%2)arrow(c,u,v,'up','#cafff4');
                }
                glow(c,x,y-12,36,'#5bfce0',fade*.8);
            } else {
                const gold=f.kind==='record';
                const color=gold?'#ffd15f':'#ff8745';
                const radius=round(8+17*out);
                if(a<.52)ring(c,x,y,radius,color,1);
                glow(c,x,y,28,color,fade*.6);
                for(let i=0;i<8;i++){
                    const angle=i*PI/4+.22+(.6*a);
                    const reach=radius+(i%2?7:1);
                    const u=round(x+cos(angle)*reach),v=round(y+sin(angle)*reach-a*14);
                    const ink=i%2?'#fffac5':color;
                    if(gold&&i%3===0){
                        rectangle(c,ink,u,v,3,2);
                        rectangle(c,ink,u+2,v-5,1,6);
                        rectangle(c,ink,u+3,v-5,2,2);
                    } else {
                        const len=round(5*fade);
                        stroke(c,ink,u,v,u+round(len*cos(angle)),v+round(len*sin(angle)));
                    }
                }
            }
            c.restore();
        }
    }
    // The lake opens beyond the last station. The wheel runs behind
    // the playable cars, with upright gondolas on its turning rim.
    function wheel(c,x,t) {
        if(x<-65||x>W+65) return;
        const y=95,dark='#442656',back='#542d5f',rim='#78375b';
        const angle=t*.117;
        for(const side of [-1,1]) {
            for(let j=-2;j<=2;j++)stroke(c,back,x+j,y,x+side*23+j,145);
            stroke(c,'#a55766',x-2,y,x+side*23-2,145);
        }
        ring(c,x,y,38,back,2);
        ring(c,x,y,41,rim);
        for(let i=0;i<16;i++) {
            const a=angle+i*PI/8;
            const dx=round(cos(a)*40),dy=round(sin(a)*40);
            stroke(c,back,x,y,x+dx,y+dy);
            rectangle(c,dark,x+dx-3,y+dy,7,4);
            rectangle(c,rim,x+dx-3,y+dy+4,7,2);
            rectangle(c,i%2?'#f19679':'#ffcc93',x+dx-2,y+dy+1,4,2);
        }
        disk(c,dark,x,y,8);
        ring(c,x,y,6,'#b05867');
        disk(c,'#ffbd79',x,y,2);
        rectangle(c,dark,x-45,142,92,5);
        for(let i=-42;i<43;i+=5)rectangle(c,'#ff995e',x+i,143,2,1);
        for(let i=-39;i<40;i+=14)rectangle(c,back,x+i,146,3,4);
    }
    // The sun frames the first lake launch like a pressed gold record.
    // Drive the reveal by position, so braking or a missed jump never
    // leaves the rider behind a timed camera move.
    function lakeSolo(c,x,t,hit,power) {
        const u=round(205-82*power),v=round(100-26*power),r=36+round(14*power);
        glow(c,u,v,110,'#ff9857',.44+.22*power);
        glow(c,u,v,69,'#ffdf88',.46);
        const sun=c.createLinearGradient(0,v-r,0,v+r);
        sun.addColorStop(0,'#ffedb3');
        sun.addColorStop(.6,'#ffd075');
        sun.addColorStop(1,'#ff9864');
        disk(c,sun,u,v,r);
        c.save();
        c.globalAlpha=power;
        for(let i=0;i<4;i++)ring(c,u,v,r-4-i*3,'#da76534a');
        ring(c,u,v,r+3,'#fff5c3ae');
        ring(c,u,v,r+6+round(hit*3),'#fff5c35e');
        for(let i=0;i<54;i++){
            const angle=i*PI/27+t*.22;
            const a=r+10,b=a+round((4+hit*9)*(sin(i*16)*.5+.6));
            stroke(c,'#fff0bf88',round(u+a*cos(angle)),round(v+a*sin(angle)),
                   round(u+b*cos(angle)),round(v+b*sin(angle)));
        }
        c.restore();
    }
    function lakefront(c,x,t,power) {
        const shiftX=x*.15+t*7;
        wheel(c,round(wrap(590-shiftX,760))-84,t);
        const u=round(wrap(918-shiftX,760))-84;
        if(u>-44&&u<360) {
            rectangle(c,'#512952',u-28,142,68,6);
            rectangle(c,'#3b2351',u-6,107,12,36);
            rectangle(c,'#c2686b',u+1,107,4,34);
            for(let i=0;i<3;i++)rectangle(c,'#69335b',u-6,114+i*10,12,4);
            rectangle(c,'#432551',u-10,105,20,4);
            rectangle(c,'#432551',u-5,96,10,10);
            rectangle(c,'#ffd79c',u-4,98,8,5);
            for(let j=0;j<6;j++)rectangle(c,'#462551',u-j,91+j,1+2*j,1);
            glow(c,u,100,20,'#ffc476',.27+.16*cos(t*1.4));
        }
        for(let i=0;i<47;i++){
            const px=round(205-82*power+sin(i*97+t*2)*(.46*i+7));
            rectangle(c,i%2?'#ffd09356':'#ffa06d88',px-3,146+i,3+i%13,1);
        }
        for(let k=0;k<5;k++) {
            const px=round(wrap(78+k*38-x*.06+t*10,510))-85;
            const py=48+round(sin(t*.8+k)*4)+k%3*5;
            const flap=round(sin(t*4+k)*2);
            for(const d of [-1,1])stroke(c,'#6a365e',px,py,px+d*3,py+flap);
        }
    }
    function viaduct(c,x,t) {
        const offset=x*.39+t*44;
        const u=round(wrap(1020-offset-t*67,1136))-245;
        if(u>-244&&u<W) {
            c.save();
            c.globalAlpha=.73;
            c.drawImage(transit,u,153);
            glow(c,u+242,160,20,'#ffb47d',.47);
            c.restore();
        }
        rectangle(c,'#120e2a',0,168,W,4);
        rectangle(c,'#392140',0,168,W,1);
        for(let i=-wrap(round(offset),92);i<W+16;i+=92) {
            rectangle(c,'#100e24',i,170,6,65);
            rectangle(c,'#39213c',i+2,171,1,64);
            for(let k=0;k<4;k++) {
                stroke(c,'#100e24',i+2+k,187,i+17+k,171);
                stroke(c,'#100e24',i+2+k,187,i-15+k,171);
            }
        }
    }
    function trainLights(c,car,t,hit) {
        const x=car.x,y=car.y,w=car.width,ink=railInk[car.section];
        for(const u of [x+4,x+w-5]) {
            rectangle(c,ink.edge,u-2,y+5,5,1);
            glow(c,u,y+4,12,ink.edge,.12+.22*hit);
        }
        for(let i=0;i<5;i++) {
            const u=x+round(w*.5)-10+i*4;
            const h=1+round((.6+.4*cos(t*4+i))*(2+hit*2));
            rectangle(c,'#14203a',u,y+7,4,5);
            rectangle(c,ink.edge,u,y+12-h,3,h);
        }
        const dx=round(wrap(350-t*135-x*.19,560));
        if(dx+10<w) {
            for(let j=0;j<13;j++){
                rectangle(c,'#fff1d533',x+dx+6-floor(j/2),y+19+j,3,1);
                rectangle(c,'#fff1d553',x+dx+10-floor(j/2),y+19+j,1,1);
            }
        }
    }

    function trainArt(s) {
        const key='train'+s;
        if(!cache.has(key)) cache.set(key,{
            sky:layer(W,H,ctx=>trainDusk(ctx,s)),
            dawn:s===3?layer(W,H,ctx=>trainDusk(ctx,s,true)):null,
            far:layer(640,H,ctx=>trainCity(ctx,s,true)),
            city:layer(640,H,ctx=>trainCity(ctx,s,false)),
            near:layer(640,H,ctx=>trainBackdrop(ctx,s)),
            cars:new Map()
        });
        return cache.get(key);
    }
    function trainScene(c,s,x,t,hit) {
        const art=trainArt(s);
        const rise=s===3&&!reduce.matches?max(0,min(1,(x-5440)/340,(6230-x)/360)):0;
        const power=rise*rise*(3-2*rise);
        if(power<.1)c.drawImage(art.sky,0,0);
        if(power){
            c.save();
            c.globalAlpha=min(1,power*10);
            c.drawImage(art.dawn,0,0);
            lakeSolo(c,x,t,hit,power);
            c.restore();
        }
        shift(c,art.far,x*.09+t*3,0);
        shift(c,art.city,x*.18+t*9,0);
        if(s===1)viaduct(c,x,t);
        if(s===3)lakefront(c,x,t,power);
        shift(c,art.near,x*.56+t*35,0);
        c.drawImage(falloff,0,0);
    }
    function nightTrain(game,c,route) {
        const x=game._rscreen.x,hit=beat(game),t=time();
        const bounds=route.boundaries;
        const s=x<bounds[0]?1:x<bounds[1]?2:3;
        begin(c);
        trainScene(c,s,x,t,hit);
        if(s<3&&x+W>bounds[s-1]){
            // The bridge post masks a spatial cut between two moving skies.
            c.save();
            c.beginPath();c.rect(bounds[s-1]-x,0,W,H);c.clip();
            trainScene(c,s+1,x,t,hit);
            c.restore();
        }
        nightRails(c,x,t);
        c.translate(-x,0);
        if(x<190)gantry(c,0,1);
        for(let j=0;j<bounds.length;j++){
            if(bounds[j]>x-210&&bounds[j]<x+W+68)gantry(c,bounds[j],j+2);
        }
        for(let i=0;i<route.cars.length;i++) {
            const car=route.cars[i];
            if(car.x+car.width<x-1||car.x>x+W+1) continue;
            const art=trainArt(car.section);
            if(!art.cars.has(i))art.cars.set(i,layer(car.width,H-car.y,ctx=>carriage(ctx,car,i)));
            c.drawImage(art.cars.get(i),car.x,car.y);
            trainLights(c,car,t,hit);
            const end=car.x+car.width,gap=route.cars[i+1]?.x-end;
            if(gap>100&&!route.express&&!route.rails.some(d=>d.index===i)&&i!==28) {
                stationSign(c,end-60,Math.max(46,car.y-116),'AIR DASH','#6affed','right');
                for(let k=0;k<3;k++) {
                    const u=end+19+k*12,v=car.y-56;
                    rectangle(c,'#10162c',u-4,v-5,10,12);
                    arrow(c,u,v,'right',hit>.58?'#fff19e':'#64ffe1');
                }
            }
        }
        grindRails(c,route,x,hit,t);
        for(const e of route.parts) {
            if(e._killed||e.broken||e.pos.x<x-64||e.pos.x>x+W+54) continue;
            trainPiece(c,e,t,hit);
        }
        expressTrack(c,route,x,hit,t);
        footShadow(c,game);
        railEffects(c,game,route,t);
        c.restore();
    }

    function back(game, c) {
        const train=game.namedEntities?.afterHours;
        if(train) return nightTrain(game,c,train);
        const map = mapOf(game), p = map && palettes[map.tilesetName];
        if(!p) return;
        const x = round(game.screen.x), y = round(game.screen.y), t = time();
        prepare(map,p,game);
        if(!cache.has(p.id)) cache.set(p.id, create(p));
        const art=cache.get(p.id);
        begin(c);
        if(p.id==='mirror') drawMirror(c,x,y,t,art);
        else if(p.id==='laser') laserScene(c,game,x,y,t,art);
        else if(p.id==='shadow') shadowScene(c,x,y,t,art);
        else if(p.id!=='smoke'||y<420) {
            c.drawImage(art.sky,0,0);
            shift(c,art.clouds,.07*x-t*(p.id==='smoke'?8:3),0);
            art.planes.forEach((tile,i)=>{
                const offset=round(x*[.12,.28,.51][i]);
                if(p.id==='base' && i===2) rail(c,x,t);
                if(p.id==='smoke') exhaust(c,art.stacks[i],offset,t);
                shift(c,tile,offset,0);
            });
            c.drawImage(falloff,0,0);
        }
        if(p.id==='smoke'&&y>=220) drawWorkshop(c,x,y,t,art);
        for(let i=0;i<18;i++) {
            const px = wrap(i*91+sin(t+i)*5-x*.54,321);
            const py = wrap(i*37-t*(7+i%5),236);
            if(p.id==='shadow' && y>=1550 && py>216) continue;
            rectangle(c,i%4?p.lamp+'63':p.lamp+'a0',px,py,1,1);
        }
        alignActors(c,game,x,y);
        if(p.id==='smoke') {
            accessDoor(c,1392-x,544-y,false);
            accessDoor(c,1424-x,864-y,true);
        }
        if(p.id==='base') studio(c,game,x,y,t);
        if(p.id==='laser') descent(c,x,y,t);
        if(p.id==='laser'||p.id==='shadow') pads(c,game,x,y,false);
        if(p.id==='mirror'||p.id==='shadow') bridgeLight(c,game,x,y,t);
        stageLight(c,game,x,y,p);
        c.restore();
    }

    function front(game, c) {
        const map = mapOf(game), p=map&&palettes[map.tilesetName];
        if(!p) return;
        const x=round(game.screen.x), y=round(game.screen.y);
        begin(c);
        alignActors(c,game,x,y);
        if(p.id==='laser'||p.id==='shadow') pads(c,game,x,y,true);
        for(const e of game.entities) {
            const px=round(e.pos.x)-x, py=round(e.pos.y)-y;
            if(px < -64 || px > W+48 || py < -70 || py > H+60) continue;
            if(root.EntityPendantLamp && e instanceof EntityPendantLamp)
                glow(c,px+8,py+19,31,'#ffe095',.47);
            if(root.EntityTeleporter && e instanceof EntityTeleporter && e.active)
                glow(c,px+22,py-10,21,'#44d6fb',.13);
        }
        c.restore();
    }

    // Capture rendering references only. The collision map, timers and entity
    // positions are shared by both looks, even in the middle of a jump.
    const switcher=document.getElementById('style');
    let preferArchive=false;
    const look=game=>game.backgroundMaps.map(m=>({tiles:m.tiles,data:m.data,enabled:m.enabled}));
    function applyLook(game){
        const pair=game.artPair;
        game.originalArt=!!pair&&preferArchive;
        if(!pair)return;
        const view=game.originalArt?pair.old:pair.now;
        game.backgroundMaps.forEach((m,i)=>Object.assign(m,view[i]));
        for(const [e,before,after] of pair.props)e.displaySheet=game.originalArt?before:after;
        switcher.textContent=game.originalArt?'Encore art':'Original art';
    }
    function onStage(game){
        const map=mapOf(game),p=map&&palettes[map.tilesetName];
        game.artPair=game.artTransition=null;
        if(p&&!game.namedEntities?.afterHours){
            const old=look(game);
            const props=game.entities.filter(e=>e.displaySheet).map(e=>[e,e.displaySheet]);
            for(const m of game.backgroundMaps)m.preRender=false;
            prepare(map,p,game);
            for(const pair of props)pair.push(pair[0].displaySheet);
            game.artPair={old,now:look(game),props};
        }
        applyLook(game);
        switcher.hidden=!game.artPair;
    }
    function switchArt(game){
        if(!game?.artPair||game.paused||game.displayLibrary||game.levelup.displayed||game.clearAt)return;
        preferArchive=!preferArchive;
        if(!EncoreFeel.reduced()){
            const image=document.createElement('canvas');
            image.width=640;image.height=480;
            image.getContext('2d').drawImage(ig.system.canvas,0,0);
            game.artTransition={image,start:ig.Timer.time};
        }
        applyLook(game);
        game.selectSFX.play();
    }
    switcher.onclick=()=>{switcher.blur();switchArt(ig.game)};
    function wipe(game){
        const a=game.artTransition;
        if(!a)return;
        const t=Math.min(1,(ig.Timer.time-a.start)/.32);
        if(t>=1){game.artTransition=null;return}
        const x=Math.min(639,round(640*t)),c=ig.system.context;
        c.drawImage(a.image,x,0,640-x,480,x,0,640-x,480);
        rectangle(c,'#ffce43',x,0,3,480);
    }
    root.EncoreWorld = { back, terrain, front, switchArt, onStage, wipe };
})(window);
