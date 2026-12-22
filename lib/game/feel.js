// All positions use the same 320 x 240 coordinate space as the level.
(function () {
    'use strict';
    var particles = [], tags = [], breaks = [], chain = 0, chainLife = 0, impulse = 0, shaking = false;
    var reduce = Studio.motion;
    var gold = ['#fffbd1','#ffd343','#ff8137'], blue = ['#f4ffff','#55f9ff','#379bff'];
    var red = ['#fff2b1','#ff785a','#e63859'], dust = ['#f5ebcd','#b7b2c7','#8789b0'];

    // Cache pixel-perfect silhouettes in the source sheet's own scale.
    var masks = Object.create(null);
    function mask(entity,tile,flip,x,y,color,alpha,outline) {
        var sheet=entity.animSheet, image=sheet.image, s=ig.system.scale;
        if (!image.loaded) return;
        var w=sheet.width*s,h=sheet.height*s;
        var key=[image.path,tile,s,color,outline].join('/'), stamp=masks[key];
        if (!stamp) {
            stamp=masks[key]=document.createElement('canvas');
            stamp.width=w+2*s;
            stamp.height=h+2*s;
            var c=stamp.getContext('2d');
            var sx=tile*sheet.width%image.width*s, sy=Math.floor(tile*sheet.width/image.width)*h;
            var offsets=outline ? [[-1,0],[1,0],[0,-1],[0,1]] : [[0,0]];
            for (var i=0;i<offsets.length;i++)
                c.drawImage(image.data,sx,sy,w,h,s*(1+offsets[i][0]),s*(1+offsets[i][1]),w,h);
            c.globalCompositeOperation='source-in';
            c.fillStyle=color;
            c.fillRect(0,0,stamp.width,stamp.height);
        }
        var ctx=ig.system.context, screen=ig.game._rscreen;
        ctx.save();
        ctx.globalAlpha=alpha;
        ctx.translate(ig.system.getDrawPos(x-screen.x)-s+(flip?stamp.width:0),ig.system.getDrawPos(y-screen.y)-s);
        if (flip) ctx.scale(-1,1);
        if (entity.verticalFlip) { ctx.translate(0,stamp.height); ctx.scale(1,-1); }
        ctx.drawImage(stamp,0,0);
        ctx.restore();
    }

    function bit(x, y, vx, vy, gravity, duration, color, size) {
        if (particles.length < 120) particles.push({
            x:x, y:y, vx:vx, vy:vy, g:gravity, t:duration, life:duration, color:color, size:size
        });
    }

    function spray(x, y, palette, count, speed, gravity, angle, spread) {
        if (reduce.matches) count = Math.ceil(count / 3);
        for (var i=0; i<count; i++) {
            var a = angle + ((i + Math.random()) / count - .5) * spread;
            var v = speed * (.4 + Math.random() * .6);
            bit(x, y, Math.cos(a)*v, Math.sin(a)*v, gravity, .12+Math.random()*.21, palette[i%3], i%3===0 ? 2 : 1);
        }
    }

    function tag(x, y, text) {
        tags.push({x:x, y:y, text:text, t:.7});
        if (tags.length > 6) tags.shift();
    }

    function kick(size) {
        if (!reduce.matches) impulse = Math.max(size, impulse);
    }

    function breakup(enemy, shot) {
        var a = enemy.currentAnim;
        if (!a || !a.sheet || !a.sheet.image.data) return;
        var tile = enemy.preHitTile === undefined ? a.tile : enemy.preHitTile;
        var sheet = a.sheet, image = sheet.image;
        var parts = [], dir = shot.flip ? -1 : 1;
        var cx = enemy.pos.x + enemy.size.x/2, cy = enemy.pos.y + enemy.size.y/2;
        var left = enemy.pos.x - enemy.offset.x, top = enemy.pos.y - enemy.offset.y;
        var startX = tile*sheet.width % image.width;
        var startY = Math.floor(tile*sheet.width/image.width)*sheet.height;
        var d = Math.ceil(Math.max(sheet.width,sheet.height)/5);
        for (var i=0; i<sheet.width; i+=d) for (var j=0; j<sheet.height; j+=d) {
            var w = Math.min(d,sheet.width-i), h = Math.min(d,sheet.height-j);
            var x = left+(a.flip.x?sheet.width-i-w:i), y = top+(a.flip.y?sheet.height-j-h:j);
            parts.push({x:x,y:y,w:w,h:h,sx:startX+i,sy:startY+j,
                vx:(x+w/2-cx)*5.8+dir*(39+Math.random()*71),vy:(y+h/2-cy)*4.6-41-Math.random()*88});
        }
        breaks.push({image:image.data,parts:parts,flip:a.flip.x,vertical:a.flip.y,cx:cx,cy:cy,dir:dir,t:0});
    }

    function fireball(ctx,x,y,t,radius) {
        if (t<0 || t>=1) return;
        // White centre to gold rim to hollow ember. Two-pixel scanlines
        // keep the shape in the same grid as the sprite fragments.
        var r=Math.max(2,Math.round(radius*Math.min(1,.35+t*3.9)));
        var inner=Math.max(0,Math.round(r*(t-.23)*1.2));
        for (var i=-r; i<=r; i+=2) {
            var d=Math.round(Math.sqrt(r*r-i*i));
            var hole=Math.round(Math.sqrt(Math.max(0,inner*inner-i*i)));
            ctx.fillStyle=t<.65?'#631038':'#ff8943';
            ctx.fillRect(x-d-1,y+i,d-hole+1,2);
            ctx.fillRect(x+hole,y+i,d-hole+2,2);
            if (d-hole<2) continue;
            ctx.fillStyle=t<.27?'#fffbd1':t<.62?'#ffd343':'#ffce63';
            ctx.fillRect(x-d+1,y+i,d-hole-1,2);
            ctx.fillRect(x+hole,y+i,d-hole,2);
        }
    }

    function drawBreaks(ctx, screen, s, dt) {
        for (var i=breaks.length-1; i>=0; i--) {
            var b=breaks[i], age=Math.max(0,b.t-.075);
            var kickX=b.dir*Math.min(11,b.t*150), kickY=-Math.min(5,b.t*67);
            ctx.save();
            ctx.globalAlpha=Math.max(0,Math.min(1,1.5-age*3.8));
            ctx.scale(b.flip?-1:1,b.vertical?-1:1);
            for (var j=0; j<b.parts.length; j++) {
                var p=b.parts[j];
                var x=Math.round(p.x+kickX-screen.x+p.vx*age), y=Math.round(p.y+kickY-screen.y+p.vy*age+182*age*age);
                ctx.drawImage(b.image,p.sx*s,p.sy*s,p.w*s,p.h*s,b.flip?-x-p.w:x,b.vertical?-y-p.h:y,p.w,p.h);
            }
            ctx.restore();
            var cx=Math.round(b.cx-screen.x+kickX), cy=Math.round(b.cy-screen.y+kickY);
            if (b.t>=.075 && age<.16) {
                var r=Math.round(17-age*88);
                ctx.fillStyle='#421139';
                ctx.fillRect(cx-r-1,cy-4,r*2+3,9);
                ctx.fillRect(cx-4,cy-r-1,9,r*2+3);
                ctx.fillRect(cx-8,cy-8,17,17);
                ctx.fillStyle='#ff8137';
                ctx.fillRect(cx-r,cy-3,r*2+1,7);
                ctx.fillRect(cx-3,cy-r,7,r*2+1);
                ctx.fillStyle='#fff6b0';
                ctx.fillRect(cx-5,cy-5,11,11);
                ctx.fillRect(cx-r-3,cy-1,2*r+7,3);
                ctx.fillRect(cx-1,cy-r-3,3,2*r+7);
                ctx.fillStyle='#fff';
                ctx.fillRect(cx-3,cy-3,7,7);
                for (var q=0;q<12;q++) {
                    var angle=q*Math.PI/6, radius=13+age*103;
                    var xx=Math.round(cx+Math.cos(angle)*radius),yy=Math.round(cy+Math.sin(angle)*radius);
                    ctx.fillStyle='#381027'; ctx.fillRect(xx-2,yy-2,5,5);
                    ctx.fillStyle=q%2?'#ff8238':'#ffec75';ctx.fillRect(xx-1,yy-1,3,3);
                }
            }
            fireball(ctx,cx+15*b.dir,cy-10,(age-.085)/.195,10);
            fireball(ctx,cx+4*b.dir,cy+5,(age-.176)/.163,7);
            if ((b.t+=dt)>.47) breaks.splice(i,1);
        }
    }

    function draw(game, ctx) {
        var dt = ig.system.tick, s = ig.system.scale, screen = game._rscreen;
        ctx.save();
        ctx.scale(s,s);
        drawBreaks(ctx,screen,s,dt);
        for (var i=particles.length-1; i>=0; i--) {
            var p = particles[i];
            var size = p.t < p.life*.33 ? 1 : p.size;
            ctx.fillStyle = p.color;
            ctx.fillRect(Math.round(p.x-screen.x), Math.round(p.y-screen.y), size, size);
            p.vy += p.g * dt;
            p.x += p.vx * dt;
            p.y += p.vy * dt;
            if ((p.t-=dt)<=0) particles.splice(i,1);
        }
        ctx.restore();
        for (var j=tags.length-1; j>=0; j--) {
            var t = tags[j], x = Math.round(t.x-screen.x), y = Math.round(t.y-screen.y);
            var w = game.font.widthForString(t.text), px = game.player;
            if (px && Math.abs(t.x-px.pos.x-11)<18+w/2 && Math.abs(t.y-px.pos.y-12)<28) {
                y = Math.min(y,Math.round(px.pos.y-screen.y)-19);
            }
            x = Math.max(w/2+4,Math.min(ig.system.width-w/2-4,x));
            y = Math.max(28,Math.min(ig.system.height-12,y));
            ctx.save();
            ctx.scale(s,s);
            ctx.fillStyle='#160f26';
            ctx.fillRect(x-Math.ceil(w/2)-3,y-2,w+6,11);
            ctx.fillStyle='#55f1ce';
            ctx.fillRect(x-Math.ceil(w/2)-3,y-2,1,11);
            ctx.restore();
            game.font.draw(t.text, x, y, ig.Font.ALIGN.CENTER);
            t.y -= 20*dt;
            if ((t.t-=dt)<=0) tags.splice(j,1);
        }
        if (shaking) { ctx.restore(); shaking = false; }
        if (chainLife > 0) {
            chainLife -= dt;
            if (chain >= 2) {
                var label = chain + ' HIT', width = game.font.widthForString(label);
                ctx.save();
                ctx.scale(s,s);
                ctx.fillStyle = '#130f2b';
                ctx.fillRect(7,29,width+8,13);
                ctx.fillStyle = chain>=4 ? blue[1] : gold[1];
                ctx.fillRect(9,40,Math.ceil((width+4)*chainLife/1.6),1);
                ctx.restore();
                game.font.draw(label,11,31);
            }
            if (chainLife <= 0) chain = 0;
        }
    }

    window.EncoreFeel = {
        draw:draw,
        reduced:function() { return reduce.matches; },
        outline:function(e,color,opacity) {
            var a=e.currentAnim;
            if (!a) return;
            mask(e,a.tile,a.flip.x,e.pos.x-e.offset.x,e.pos.y-e.offset.y,color,opacity,true);
        },
        flash:function(e) {
            var a=e.currentAnim;
            if (a && !reduce.matches) mask(e,a.tile,a.flip.x,e.pos.x-e.offset.x,e.pos.y-e.offset.y,'#fffde4',.94,false);
        },
        coral:function(e) {
            var a=e.currentAnim;
            mask(e,a.tile,a.flip.x,e.pos.x-e.offset.x,e.pos.y-e.offset.y,'#ff624c',.66,false);
        },
        knockback:function(p) {
            // The glove holds the initial pose during hit stop. The damage
            // timer and remaining stun distinguish it from a grazing shot.
            var t=.32-p.hurtTime,age=p.anims.damage.timer.delta();
            if (age+p.hurtTime<.28 || t>.69 || p.dashTime>0 || p.dropTime>0) return false;
            var landing=p.standing && t>.22 && p.landTime>0;
            if (!landing && p.hurtTime<=0) return false;
            var c=ig.system.context,view=ig.game._rscreen;
            var dir=p.vel.x===0 ? (p.flip?1:-1) : Math.sign(p.vel.x);
            var x=p.pos.x-p.offset.x,y=p.pos.y-p.offset.y, tile=p.currentAnim.tile;
            var px=ig.system.getDrawPos(p.pos.x+11-view.x);
            var py=ig.system.getDrawPos(p.pos.y+(landing?30:15)-view.y);
            function ease(u){u=Math.max(0,Math.min(1,u));return u*u*(3-2*u);}
            c.save();
            c.translate(px,py);
            if (landing) {
                // Plant both soles, fold into the contact pose, spring out.
                var load=ease(p.landTime/.095);
                c.transform(1+.13*load,0,dir*.16*load,1-.2*load,0,0);
            } else {
                // Hips leave the glove first, then the knees tuck toward the
                // chest and the boots swing back underneath for the landing.
                var fold=ease((t-.015)/.154),brace=ease((t-.18)/.141);
                var crush=1-ease(t/.067);
                c.rotate(dir*(.23+1.22*fold-1.27*brace));
                c.scale(1-.27*crush,1+.08*crush-.11*(fold-brace));
                if (!ig.game.originalArt && t>.056) tile=t<.134?23:t<.235?22:24;
            }
            c.translate(-px,-py);
            mask(p,tile,p.flip,x,y,landing?'#fff1ad':'#ff5d54',1,true);
            p.animSheet.image.drawTile(x-view.x,y-view.y,tile,32,40,p.flip);
            if (p.hurtTint>0) mask(p,tile,p.flip,x,y,'#ff624c',.66,false);
            c.restore();
            return true;
        },
        dash:function(p) {
            var dir=p.flip?-1:1;
            spray(p.pos.x+11,p.pos.y+17,blue,20,113,63,dir>0?Math.PI:0,2.38);
            kick(.76);
        },
        parry:function(x,y) {
            spray(x,y,['#f4fff2','#58ffd2','#1dc680'],16,130,150,0,Math.PI*2);
            tag(x,y-18,'PARRY');
            tags[tags.length-1].t=.43;
            kick(2.25);
        },
        reflection:function(e) {
            var s=ig.system.scale, ctx=ig.system.context, view=ig.game._rscreen;
            var x=e.pos.x+3,y=e.pos.y+5, dir=e.flip?-1:1;
            var a=e.currentAnim, span=Math.min(57,12+Math.abs(e.pos.x-e.origin));
            mask(e,a.tile,e.flip,e.pos.x-e.offset.x,e.pos.y,'#39ffb8',.62,false);
            ctx.save();
            ctx.translate(ig.system.getDrawPos(x-view.x),ig.system.getDrawPos(y-view.y));
            ctx.scale(s*dir,s);
            // The mint double helix belongs only to a returned projectile.
            for (var i=0;i<span;i+=2) {
                var d=Math.round((6-i*.07)*Math.sin(i*.18));
                ctx.fillStyle='#083044';
                ctx.fillRect(-i-1,-d-1,4,4);ctx.fillRect(-i-1,d-1,4,4);
                ctx.fillStyle='#39ffb8';ctx.fillRect(-i,-d,2,2);
                ctx.fillStyle='#fbffab';ctx.fillRect(-i,d,2,2);
            }
            ctx.fillStyle='#fff';ctx.fillRect(-8,-1,11,3);ctx.fillRect(-2,-4,2,9);
            ctx.restore();
            if (!reduce.matches) {
                bit(x-dir*12,y-5,-dir*78,-22,0,.14,'#58ffd2',2);
                bit(x-dir*12,y+5,-dir*93,27,0,.13,'#fbffab',2);
            }
        },
        dashTrail:function(p) {
            var shades=['#ae5cff','#505cfd','#25c1ff','#4ef5ff'];
            var trail=p.dashTrail;
            if (!reduce.matches) {
                for (var i=trail.length-1;i>=0;i--) {
                    var f=trail[i];
                    mask(p,28,f.flip,f.x,f.y,shades[3-i],.75-i*.14,false);
                }
            }
            if (p.dashTime<=0) return;
            this.outline(p,'#8bffff',1);
            var ctx=ig.system.context,s=ig.system.scale;
            ctx.save();
            ctx.translate(ig.system.getDrawPos(p.pos.x+11-ig.game._rscreen.x),
                ig.system.getDrawPos(p.pos.y+16-ig.game._rscreen.y));
            ctx.scale(p.flip?-s:s,s);
            for (var j=-12;j<=12;j++) {
                var d=Math.round(15-j*j/17);
                ctx.fillStyle='#172271'; ctx.fillRect(d-1,j,5,1);
                ctx.fillStyle='#4ff9ff'; ctx.fillRect(d,j,3,1);
                ctx.fillStyle='#fffbe3'; ctx.fillRect(d+1,j,1,1);
            }
            ctx.fillStyle='#50eaff';
            ctx.fillRect(-32,-8,28,1);ctx.fillRect(-37,2,29,1);ctx.fillRect(-22,9,18,2);
            ctx.restore();
        },
        bossCue:function(enemy) {
            var ctx=ig.system.context, s=ig.system.scale, screen=ig.game._rscreen;
            var cue=enemy.warning, progress=1-Math.min(1,cue.left/.42);
            var state=enemy.actionState, short=state==='smash';
            ctx.save();
            ctx.translate(ig.system.getDrawPos(enemy.pos.x+cue.x-screen.x),
                ig.system.getDrawPos(enemy.pos.y+cue.y-screen.y));
            ctx.scale(enemy.flip?-s:s,s);
            if (state==='dash' || short || state==='fastskate') {
                // A sliding row of chevrons marks the lane and the direction
                // the boss committed to. A short punch shows a shorter lane.
                var length=short?45:94, count=short?2:4;
                var ground=enemy.size.y-cue.y-4;
                ctx.fillStyle='#451130';
                ctx.fillRect(0,ground,length,4);
                ctx.fillStyle='#ff5356';
                ctx.fillRect(0,ground+1,length,2);
                ctx.fillStyle='#fff29a';
                ctx.fillRect(0,ground+1,Math.floor(length*progress),2);
                for (var i=0;i<count;i++) {
                    var x=4+i*15+(reduce.matches?0:Math.floor(progress*16));
                    for (var j=-7;j<=7;j++) {
                        var d=x+7-Math.abs(j);
                        ctx.fillStyle='#431032'; ctx.fillRect(d-2,j,8,1);
                        ctx.fillStyle='#ff5342'; ctx.fillRect(d-1,j,6,1);
                        ctx.fillStyle=progress*count>=i?'#fff8ac':'#ffaf49';
                        ctx.fillRect(d+1,j,3,1);
                    }
                }
            } else {
                // Missile and buster shots gather light at the muzzle.
                var radius=reduce.matches?10:Math.round(16-progress*10);
                for (var n=0;n<8;n++) {
                    var a=(n+(reduce.matches?0:progress*1.8))*Math.PI/4;
                    var dx=Math.round(Math.cos(a)*radius), dy=Math.round(Math.sin(a)*radius);
                    ctx.fillStyle='#461437'; ctx.fillRect(dx-2,dy-2,5,5);
                    ctx.fillStyle=n%2?'#ff624f':'#ffdc62'; ctx.fillRect(dx-1,dy-1,3,3);
                }
                var r=2+Math.round(progress*4);
                ctx.fillStyle='#631038'; ctx.fillRect(-r-2,-r+1,r*2+5,r*2-1);
                ctx.fillRect(-r+1,-r-2,r*2-1,r*2+5);
                ctx.fillStyle='#ff5960'; ctx.fillRect(-r,-r,r*2+1,r*2+1);
                ctx.fillStyle='#fff6b0'; ctx.fillRect(-r+1,-r+1,r*2-1,r*2-1);
                ctx.fillStyle='#fff';ctx.fillRect(-r-3,0,r*2+7,1);ctx.fillRect(0,-r-3,1,r*2+7);
            }
            ctx.restore();
        },
        warning:function(enemy,dx,dy,left) {
            var s=ig.system.scale, ctx=ig.system.context, screen=ig.game._rscreen;
            var x=Math.round(enemy.pos.x+dx-screen.x), y=Math.round(enemy.pos.y+dy-screen.y);
            var r=left>.18 ? 2 : 3;
            ctx.save();
            ctx.scale(s,s);
            ctx.fillStyle='#60092d';
            ctx.fillRect(x-2,y-2,5,5);
            ctx.fillStyle='#ff4d4f';
            ctx.fillRect(x-r-1,y-1,2*r+3,3);
            ctx.fillRect(x-1,y-r-1,3,2*r+3);
            ctx.fillStyle='#fff6b0';
            ctx.fillRect(x-r,y,2*r+1,1);
            ctx.fillRect(x,y-r,1,2*r+1);
            ctx.restore();
        },
        reset:function() {
            particles.length = breaks.length = tags.length = chain = chainLife = impulse = 0;
        },
        shake:function(game,ctx) {
            if (impulse <= 0 || shaking) return;
            var s = ig.system.scale;
            ctx.save();
            shaking = true;
            ctx.fillStyle = '#151128';
            ctx.fillRect(0,0,ig.system.realWidth,ig.system.realHeight);
            ctx.translate(Math.round(Math.sin(ig.Timer.time*180)*impulse)*s, Math.round(Math.cos(ig.Timer.time*125)*impulse*.7)*s);
            impulse = Math.max(0, impulse - ig.system.tick*19);
        },
        land:function(p, hard) {
            var x=p.pos.x+p.size.x/2, y=p.pos.y+p.size.y-2;
            for (var side=-1; side<=1; side+=2) {
                spray(x+side*5,y,dust,hard?7:3,hard?61:41,200,side>0?-.55:3.7,.85);
            }
        },
        drop:function(p) {
            var c=ig.system.context,screen=ig.game._rscreen;
            c.save();c.scale(ig.system.scale,ig.system.scale);
            if(p.dropTime>0) {
                var x=Math.round(p.pos.x+11-screen.x),y=Math.round(p.pos.y+31-screen.y);
                c.fillStyle='#fff095';
                c.fillRect(x-8,y-1,16,3);
                c.fillStyle='#ff6239';
                c.fillRect(x-6,y+2,12,2);c.fillRect(x-3,y+4,6,2);
                if(!reduce.matches){
                    var length=Math.min(42,Math.max(3,(.37-p.dropTime)*260));
                    for(var side of [-1,1]){
                        c.fillStyle='#ff673e';c.fillRect(x+side*11-1,y-6,3,-Math.round(length*.7));
                        c.fillStyle='#ffdc5c';c.fillRect(x+side*14,y-10,1,-Math.round(length));
                    }
                }
            }
            if(p.dropShock>0&&p.dropPoint&&!reduce.matches){
                var x=Math.round(p.dropPoint.x-screen.x),y=Math.round(p.dropPoint.y-screen.y);
                var t=1-p.dropShock/.24, r=8+Math.round(30*(2*t-t*t));
                c.globalAlpha=1-t;
                for(var k=0;k<22;k++) {
                    var angle=k*Math.PI/11;
                    c.fillStyle=k%2?'#ff6740':'#fff4a4';
                    c.fillRect(x+Math.round(r*Math.cos(angle))-4,y+Math.round(r*.18*Math.sin(angle)),8,2);
                }
            }
            c.restore();
        },
        step:function(p) {
            window.Mixdesk?.step?.(p);
            if (!reduce.matches) spray(p.pos.x+(p.flip?19:3),p.pos.y+p.size.y-1,dust,2,23,100,p.flip?-.6:3.75,.75);
        },
        jump:function(p, air) {
            if (air) spray(p.pos.x+11,p.pos.y+28,blue,14,85,95,1.57,3.45);
            else this.land(p,false);
        },
        muzzle:function(x,y,dir,accent) {
            spray(x,y,accent?blue:gold,accent?10:4,74,80,dir>0?0:Math.PI,2.7);
        },
        impact:function(x,y,dir,accent) {
            spray(x,y,accent?blue:gold,accent?9:4,73,170,dir<0?0:Math.PI,3.3);
        },
        heavy:function(e,dir) {
            var x=e.pos.x+e.size.x/2,y=e.pos.y+e.size.y*.55;
            spray(x,y,gold,14,163,200,dir<0?3.6:-.46,1.85);
            kick(2);
        },
        hit:function(enemy, shot) {
            var x=enemy.pos.x+enemy.size.x/2, y=enemy.pos.y+enemy.size.y/2;
            chain++;
            chainLife=1.6;
            if (enemy.health <= 0) {
                if (!reduce.matches) breakup(enemy, shot);
                spray(x,y,gold,16,106,220,0,Math.PI*2);
                spray(x,y,blue,8,75,145,0,Math.PI*2);
                if (enemy.xpVal) tag(x,y-23,'+'+enemy.xpVal+' XP');
                kick(1.8);
            } else if (shot.accent) kick(1);
        },
        hurt:function(p) {
            chain = chainLife = 0;
            for (var i=tags.length-1;i>=0;i--) if (tags[i].text==='PARRY') tags.splice(i,1);
            kick(2.8);
            spray(p.pos.x+11,p.pos.y+12,red,16,102,215,0,Math.PI*2);
        },
        pickup:function(item, label) {
            var x=item.pos.x+item.size.x/2, y=item.pos.y+item.size.y/2;
            spray(x,y,blue,11,71,88,-1.57,3.5);
            if (label) tag(x,y-12,label);
        }
    };
}());
