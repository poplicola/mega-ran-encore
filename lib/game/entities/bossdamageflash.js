ig.module('game.entities.bossdamageflash')
.requires('impact.entity')
.defines(function() {
	// These effects sit between the actors in the same 320x240 pixel grid.
	// They never participate in collision detection or own gameplay timers.
	var ink='#180f32', warm=['#fffce0','#ffe35c','#ff8a36','#ec3f3f','#6e244f'];
	var mint=['#effff7','#79ffda','#19c5da','#3470ec','#422660'];
	var ice=['#f7fbff','#8aefff','#55adff','#5651cf','#362b82'];
	var violet=['#fff7ff','#ffb4f8','#ee58d5','#9236bd','#432062'];
	var tau=Math.PI*2, round=Math.round;
	function line(c,x0,y0,x1,y1,w,color) {
		var dx=x1-x0,dy=y1-y0,n=Math.ceil(Math.max(Math.abs(dx),Math.abs(dy)));
		c.fillStyle=color;
		for (var i=0;i<=n;i++) c.fillRect(round(x0+i*dx/(n||1)),round(y0+i*dy/(n||1)),w,w);
	}
	function disc(c,x,y,r,color) {
		if (r<1) return;
		c.fillStyle=color;
		for (var j=-r;j<=r;j++) {
			var w=round(Math.sqrt(r*r-j*j));
			c.fillRect(x-w,y+j,2*w+1,1);
		}
	}
	function arc(c,x,y,rx,ry,start,end,w,color) {
		var count=Math.max(5,Math.ceil((end-start)*Math.max(rx,ry)*.95));
		c.fillStyle=color;
		for (var i=0;i<=count;i++) {
			var angle=start+(end-start)*i/count;
			c.fillRect(x+round(Math.cos(angle)*rx),y+round(Math.sin(angle)*ry),w,w);
		}
	}
	function glow(c,x,y,r,color,power) {
		if (power<=0 || EncoreFeel.reduced()) return;
		var g=c.createRadialGradient(x,y,0,x,y,r);
		g.addColorStop(0,color);
		g.addColorStop(1,color+'00');
		c.save();
		c.globalCompositeOperation='lighter';
		c.globalAlpha*=power;
		c.fillStyle=g;
		c.fillRect(x-r,y-r,r*2,r*2);
		c.restore();
	}
	function star(c,x,y,r,colors) {
		for (var i=0;i<3;i++) {
			var w=[3,2,1][i],arm=round(r*(.82+.09*i));
			c.fillStyle=[colors[3],colors[1],colors[0]][i];
			c.fillRect(x-w,y-arm,2*w+1,2*arm+1);
			c.fillRect(x-arm,y-w,2*arm+1,2*w+1);
		}
	}
	function sparks(c,t,n,spread,dir,colors) {
		for (var i=0;i<n;i++) {
			var angle=i*2.39996, u=Math.min(1,t*(1+i%4*.16));
			if (u>=1) continue;
			var distance=spread*(.55+(i%5)*.135);
			var vx=(Math.cos(angle)+dir)*distance,vy=(Math.sin(angle)-.36)*distance;
			var x=vx*u,y=vy*u+u*u*distance*.41;
			var length=.13*(1-u);
			line(c,x-vx*length,y-vy*length,x,y,2,colors[3]);
			line(c,x-vx*length*.53,y-vy*length*.53,x,y,1,colors[0]);
		}
	}
	function puff(c,x,y,r,hot,colors) {
		disc(c,x,y,r+1,colors[4]);
		disc(c,x,y-1,r,hot>.4?colors[3]:'#453054');
		disc(c,x-1,y-2,round(r*.77),hot>.4?colors[2]:'#664367');
		disc(c,x-2,y-3,round(r*hot),hot>.64?colors[0]:colors[1]);
	}

	EntityBossBurst=ig.Entity.extend({
		gravityFactor:0,
		zIndex:109,
		age:0,
		init:function(x,y,settings) {
			this.parent(x,y,settings);
			this.life={landing:.32,launch:.24,blast:.72,phase:.54,wake:.33,crack:.29,splinter:.41,rupture:.54}[this.effect]||.28;
			this.colors=this.hue==='mint'?mint:this.hue==='ice'?ice:this.hue==='violet'?violet:warm;
			ig.game.sortEntitiesDeferred();
		},
		update:function() {
			this.age+=ig.system.tick;
			if (this.age>=this.life) this.kill();
		},
		draw:function() {
			var c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			var t=this.age/this.life, colors=this.colors;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x-screen.x),ig.system.getDrawPos(this.pos.y-screen.y));
			c.scale(s*(this.direction||1),s);
			if (EncoreFeel.reduced()) {
				c.globalAlpha=.65*(1-t);
				if (this.effect==='blast') arc(c,0,0,20,20,0,tau,2,colors[1]);
				else if (this.effect==='landing') {
					c.fillStyle=colors[1];c.fillRect(-22,-2,44,2);
				}
			} else this[this.effect](c,t,colors);
			c.restore();
		},
		landing:function(c,t,p) {
			var reach=round((this.radius||49)*(1-(1-t)*(1-t)));
			c.globalAlpha=Math.min(1,(1-t)*2);
			arc(c,0,0,reach,round(reach/9),0,tau,2,p[2]);
			arc(c,0,0,reach-1,round(reach/9),0,tau,1,p[0]);
			for (var side=-1;side<=1;side+=2) for (var i=1;i<5;i++) {
				var x=side*round(6+reach*(.26+i*.18)),y=-round(1+7*t+i%2*4);
				var r=round((5+i%3)*(1-t));
				puff(c,x,y,r,.18,p);
			}
		},
		launch:function(c,t,p) {
			var size=round(6+12*(1-t));
			glow(c,0,0,33,p[2],.6*(1-t));
			c.globalAlpha=Math.min(1,(1-t)*1.6);
			arc(c,round(t*22),0,4+6*t,size,-1.46,1.46,2,p[2]);
			arc(c,round(t*22),0,4+6*t,size,-1.46,1.46,1,p[0]);
			sparks(c,t,8,22,.9,p);
		},
		wake:function(c,t,p) {
			c.globalAlpha=.8*(1-t);
			for (var i=0;i<5;i++) {
				var x=-round(i*8+t*31),y=round(Math.sin(2.3*i)*6-14*t);
				puff(c,x,y,round((4+i%3)*(1-t)),.19,p);
			}
		},
		crack:function(c,t,p) {
			glow(c,0,0,44,p[2],.52*(1-t));
			sparks(c,t,13,54,.25,p);
			if (t<.3 && p!==mint) star(c,0,0,round(16-28*t),p);
			c.globalAlpha=1-t;
			arc(c,0,0,8+25*t,8+25*t,-1.28,1.28,2,p[1]);
		},
		phase:function(c,t,p) {
			c.globalAlpha=Math.min(1,(1-t)*2);
			for (var i=0;i<3;i++) {
				var r=round(16+78*t-i*11);
				if (r<5) continue;
				for (var j=0;j<6;j++) {
					var a=j*tau/6+t*2;
					arc(c,0,0,r,r,a,a+.71,2-i%2,p[1+i]);
				}
			}
			sparks(c,t,20,88,0,p);
		},
		splinter:function(c,t,p) {
			glow(c,0,0,42,p[1],.75*(1-t));
			c.globalAlpha=Math.min(1,(1-t)*2.3);
			for (var i=0;i<13;i++) {
				var a=i*2.4,d=(i%4+2)*11*t;
				var x=round(Math.cos(a)*d),y=round(Math.sin(a)*d-37*t+44*t*t);
				var r=round((1-t)*(4+i%4));
				line(c,x-r/2,y,x,y-r,2,p[2]);
				line(c,x,y-r,x+r/2,y,2,p[0]);
				line(c,x,y-r,x,y+r,2,p[1]);
				line(c,x-r/2,y,x,y+r,1,p[0]);
			}
		},
		rupture:function(c,t,p) {
			// Chips thrown up from the exact point of impact. The cracks
			// stay below the hot, parryable waves on the playing surface.
			glow(c,0,-4,76,'#fa4d62',.78*(1-t));
			c.globalAlpha=Math.min(1,(1-t)*3);
			for (var side=-1;side<=1;side+=2) {
				var x=0,y=1;
				for (var j=0;j<Math.min(8,Math.ceil(t*34));j++) {
					var nx=side*(j+1)*9,ny=round(6+Math.sin(j*2.6)*4);
					line(c,x,y,nx,ny,3,p[3]);
					line(c,x,y,nx,ny,1,p[0]);
					x=nx;y=ny;
				}
				for (var i=0;i<7;i++) {
					var u=t*(1+i%3*.19);
					if (u>=1) continue;
					var d=round(u*(33+i*11))*side;
					var h=round(4*u*(1-u)*(19+i%4*9));
					var b=round((4+i%3)*(1-u))+1;
					c.fillStyle=ink;c.fillRect(d,-h,b+2,b+2);
					c.fillStyle='#443554';c.fillRect(d+1,1-h,b,b);
					c.fillStyle=p[1];c.fillRect(d+1,1-h,b,1);
				}
			}
		},
		blast:function(c,t,p) {
			var power=this.radius||1;
			glow(c,0,0,round(127*power),p[2],.88*Math.sin(t*Math.PI));
			if (t<.2) {
				star(c,0,0,round(16+140*t),p);
				var r=round((1-t*5)*37+3);
				arc(c,0,0,r,r,0,tau,2,p[0]);
			}
			var u=Math.max(0,(t-.11)/.89);
			c.save();
			c.globalAlpha=Math.max(0,1-u*1.48);
			arc(c,0,0,round(130*u*power),round(104*u*power),0,tau,3,p[2]);
			arc(c,0,0,round(130*u*power),round(104*u*power),0,tau,1,p[0]);
			c.restore();
			for (var i=0;i<17;i++) {
				var v=(t-.1-i%6*.048)/.59;
				if (v<0 || v>=1) continue;
				var a=i*2.4,radius=(i%4+1)*9*power;
				var x=round(Math.cos(a)*radius*(.6+v)),y=round(Math.sin(a)*radius-20*v);
				var size=round((7+i%5*2)*power*Math.sin(Math.sqrt(v)*Math.PI));
				puff(c,x,y,size,1-v,p);
			}
			if (u<.47) {
				var core=round((24-48*u)*power);
				disc(c,0,0,core+4,p[1]);disc(c,0,0,core,p[0]);
			}
			sparks(c,u,34,111*power,0,p);
			for (var q=0;q<10;q++) {
				var d=(q%3+3)*22*power*(1-(1-u)*(1-u)),angle=q*tau/10-.18;
				var xx=round(Math.cos(angle)*d),yy=round(Math.sin(angle)*d-37*u+45*u*u);
				var rr=round(4-u*3);
				c.globalAlpha=Math.min(1,(1-t)*5);
				arc(c,xx,yy,rr,rr,0,tau,2,p[2]);
				arc(c,xx,yy,rr,rr,0,tau,1,p[0]);
			}
		}
	});
	EntityBossBurst.emit=function(effect,x,y,hue,direction,radius) {
		return ig.game.spawnEntity(EntityBossBurst,x,y,{effect:effect,hue:hue,direction:direction,radius:radius});
	};
	EntityBossBurst.art={line:line,disc:disc,arc:arc,glow:glow,star:star,puff:puff,ink:ink,
		warm:warm,mint:mint,ice:ice,violet:violet};

	// A hit spark is purely visual. It must not share a name, block a shot,
	// or reset the boss's action when two targets are struck at once.
	EntityBossdamageflash = ig.Entity.extend({
		gravityFactor:0,
		zIndex:110,
		direction:1,
		animSheet:new ig.AnimationSheet('media/bossflash.png',48,48),
		init:function(x,y,settings) {
			this.parent(x,y,settings);
			this.age=0;
			ig.game.sortEntitiesDeferred();
			this.addAnim('flash',this.accent ? .048 : .034,[0,1,2,3],true);
			this.currentAnim.alpha=this.accent ? .85 : .57;
			this.pos.x+=this.shiftX;
			this.pos.y+=this.shiftY;
		},
		update:function() {
			var boss=this.attachedBoss;
			if (!boss || boss._killed || boss.hidden || this.currentAnim.loopCount) {
				this.kill();
				return;
			}
			this.pos.x=boss.pos.x+this.shiftX;
			this.pos.y=boss.pos.y+this.shiftY;
			this.age+=ig.system.tick;
			this.currentAnim.update();
		},
		draw:function() {
			var c=ig.system.context,s=ig.system.scale, screen=ig.game._rscreen;
			var u=Math.min(1,this.age/(this.accent ? .2 : .14)),p=this.reflected?mint:this.accent?ice:warm;
			var x=ig.system.getDrawPos(this.pos.x+24-screen.x),y=ig.system.getDrawPos(this.pos.y+24-screen.y);
			// Use just the first flash/open pair of the native sprite. The
			// second white frame used to read as a second, unearned hit.
			if (this.currentAnim.frame<2) {
				var r=this.accent ? .72 : .51;
				c.save();
				c.translate(x,y);c.scale(r,r);c.translate(-x,-y);
				this.parent();
				c.restore();
			}
			if (EncoreFeel.reduced()) return;
			c.save();
			c.translate(x,y);
			c.scale(s*this.direction,s);
			glow(c,0,0,this.accent?36:19,p[1],.4*(1-u));
			if (u<.34) star(c,-3,0,round((this.accent?14:8)*(1-u)),p);
			sparks(c,u,this.accent?11:6,this.accent?41:22,-.91,p);
			c.restore();
		}
	});
});
