ig.module('game.entities.shadowfistboss')
.requires('game.entities.bossenemy', 'game.entities.missile')
.defines(function() {
	var art=EntityBossBurst.art, round=Math.round;
	function clamp(t) { return Math.min(1,Math.max(0,t)); }
	function ease(t) { t=clamp(t);return t*t*(3-2*t); }
	// Integral of the wheel speed: ignition, cruise, then a braking ramp.
	// Sampling distance at both ends of the tick keeps the skid independent
	// of the frame rate, even when an update straddles the ignition frame.
	function rushDistance(t) {
		t=clamp(t);
		if (t<.15) return t*t/(.3*.8);
		if (t>.75) return 1-(1-t)*(1-t)/(.5*.8);
		return (t-.075)/.8;
	}

	// A returning shockwave uses the same dash counter as a missile. It
	// travels below normal shots and dissipates at the wall or on contact.
	EntityBossPulse=EntityMissile.extend({
		name:'bosspulse',
		size:{x:16,y:10},
		update:function() {
			this.age+=ig.system.tick;
			if (this.age>2 || !ig.game.boss || ig.game.boss._killed) {
				this.kill();
				return;
			}
			this.vel.x=this.dir*186;
			this.vel.y=0;
			ig.Entity.prototype.update.call(this);
		},
		check:function(other) {
			if (other===ig.game.player) this.parent(other);
		},
		draw:function() {
			var c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x+8-screen.x),ig.system.getDrawPos(this.pos.y+9-screen.y));
			c.scale(s*this.dir,s);
			art.glow(c,0,-4,25,'#ff623b',.56);
			var trail=EncoreFeel.reduced()?11:24;
			for (var i=-trail;i<=8;i++) {
				var h=i>0 ? 11-i : Math.max(1,round(11*Math.exp(i*.1)));
				c.fillStyle=art.ink;c.fillRect(i,-h-2,1,h+3);
				c.fillStyle='#ed3f62';c.fillRect(i,-h-1,1,h+1);
				c.fillStyle='#ffaf39';c.fillRect(i,-h+1,1,h-1);
				c.fillStyle='#fffcd1';c.fillRect(i,-round(h*.6),1,2);
			}
			art.arc(c,0,0,8,13,-1.89,0,2,'#ff6946');
			art.arc(c,0,0,8,13,-1.89,0,1,'#fff9be');
			if (!EncoreFeel.reduced()) for(var k=0;k<5;k++) {
				var u=(this.age*5+k*.21)%1;
				c.fillStyle=k%2?'#ffc841':'#ff6347';
				c.fillRect(-round(8+27*u),-round(11*Math.sin(u*3.14))-2,2,2);
			}
			c.restore();
		}
	});

	// The victory timer stops with the final shot. The wreck below has no
	// collision, input or save state. Its first frame is the actual struck
	// pose, even when the last hit interrupts a lunge or an overhead slam.
	var ShadowWreck=ig.Entity.extend({
		zIndex:108,
		gravityFactor:0,
		age:0,
		init:function(x,y,settings) {
			this.parent(x,y,settings);
			var b=this.owner,scale=ig.system.scale;
			this.image=b.animSheet.image.data;
			this.floor=b.floor-y;
			this.face=b.flip?-1:1;
			this.direction=b.recoilDir;
			this.frame=document.createElement('canvas');
			this.frame.width=168;
			this.frame.height=128;
			var c=this.frame.getContext('2d');
			c.imageSmoothingEnabled=false;
			if (b.rigState===b.actionState) {
				c.drawImage(b.rig,0,b.swing?0:40);
			} else {
				var tile=b.currentAnim.tile;
				c.drawImage(this.image,(tile%6)*120*scale,Math.floor(tile/6)*80*scale,
					120*scale,80*scale,0,40,120,80);
			}
			ig.game.sortEntitiesDeferred();
			if (!EncoreFeel.reduced()) EncoreFeel.heavy(b,this.direction);
		},
		update:function() {
			this.age+=ig.system.tick;
			if (this.age>=.32 && !this.broken) {
				this.broken=true;
				this.owner.launchSFX.play();
				if (!EncoreFeel.reduced()) {
					EncoreFeel.heavy(this.owner,this.direction);
					EntityBossBurst.emit('landing',this.pos.x,this.pos.y+this.floor-1,'warm',1,123);
				}
			}
			if (this.age>=.86 && !this.credit) {
				this.credit=true;
				// The original reward was already credited on impact.
				EncoreFeel.hit({pos:this.owner.pos,size:this.owner.size,xpVal:this.owner.xpVal,health:0},
					{flip:this.direction<0});
			}
			if (this.age>=this.owner.koDuration) this.kill();
		},
		armor:function(c,t) {
			if (t>.44) return;
			// The last blow folds the suspension, throws the hull back,
			// then pitches it forward as the cockpit breaks free.
			var load=ease(t/.046)*(1-ease((t-.052)/.065));
			var lurch=ease((t-.038)/.087),drop=ease((t-.157)/.119);
			var drift=round(this.direction*(lurch*9-drop*4));
			var x=this.face<0?-63:-57;
			c.save();
			c.globalAlpha=1-ease((t-.32)/.1);
			c.save();
			c.scale(this.face,1);
			c.drawImage(this.frame,0,104,168,24,x,19,168,24);
			c.restore();
			c.translate(drift,19);
			c.rotate(this.direction*(lurch*.39-drop*.56));
			c.scale(this.face,1);
			var cut=t<.274?0:76;
			var y=round(load*9+drop*11);
			c.drawImage(this.frame,0,cut,168,104-cut,x,cut-104+y,168,104-cut);
			c.restore();
			var focus=1-clamp(t/.115);
			if (focus>0) art.star(c,-this.direction*20,2,round(18*focus),art.ice);
			if (t<.09) return;
			var power=clamp((t-.09)/.23);
			art.glow(c,drift,9,44,'#ff7e39',power*.73);
			for (var j=0;j<4;j++) {
				var u=clamp((t-.09-j*.043)/.09);
				if (!u) continue;
				var px=drift+[-17,19,-19,5][j],py=[6,-4,21,12][j];
				art.puff(c,px,py,round(u*7),.9,art.warm);
			}
		},
		eject:function(c,t) {
			// Keep the pilot in front of the fire for the entire ascent.
			var dt=t-.274,s=ig.system.scale;
			if (dt<0 || dt>.72) return;
			var x=round(this.direction*(8+37*dt)),y=round(-15-226*dt-72*dt*dt);
			art.glow(c,x,y+21,23,'#ffd13d',.72);
			for (var i=0;i<12;i++) {
				var w=8-Math.floor(i*.57);
				c.fillStyle=i<5?'#fff584':i<9?'#ff9b35':'#ed4836';
				c.fillRect(x-round(w/2),y+12+i*2,w,2);
			}
			c.save();
			c.translate(x,y);
			c.rotate(this.direction*(dt*.37-.13));
			c.scale(this.face,1);
			c.drawImage(this.image,282*s,0,42*s,40*s,-21,-20,42,40);
			c.restore();
		},
		shell:function(c,t) {
			// Metal panels, springs and wheels tumble under gravity.
			var s=ig.system.scale,dt=Math.max(0,t-.32);
			var image=this.image,facing=this.face,floor=this.floor;
			function piece(x,y,w,h,dx,dy,angle) {
				c.save();c.translate(round(dx),round(dy));
				c.rotate(angle);c.scale(facing,1);
				c.drawImage(image,(240+x)*s,y*s,w*s,h*s,-round(w/2),-round(h/2),w,h);
				c.restore();
			}
			c.save();
			c.globalAlpha=1-ease((dt-.64)/.20);
			var parts=[[27,35,23,22],[64,66,19,14],[47,66,16,14],[52,41,28,14],[37,56,10,10]];
			for (var j=0;j<8;j++) {
				var src=parts[j%parts.length],side=j%2?1:-1;
				// Keep the near-side salvage above the player's head, or
				// skip it short. Leave the return lane clear of tumbling steel.
				var vx=side*(66+(j*29)%138),vy=-128-(j*77)%173;
				if (side!==this.direction) {
					vx=side*(j%4<2 ? 51 : 177);
					vy=j%4<2 ? -108-j*5 : -258-j*6;
				}
				var x=side*14+vx*dt,y=vy*dt+353*dt*dt;
				// One damped bounce at floor contact.
				var impact=(-vy+Math.sqrt(vy*vy+1412*(floor-8)))/706;
				if (dt>impact) {
					var d=dt-impact;
					y=floor-8+Math.min(0,-78*d+353*d*d);
					x-=vx*d*.6;
				}
				piece(src[0],src[1],src[2],src[3],x,y,side*(dt>impact?impact+(dt-impact)*.44:dt)*(5+j%4));
			}
			c.restore();
		},
		plume:function(c,x,y,r,age,seed) {
			// Shaded, overlapping lobes roll out of the hot core and cool
			// from yellow through red to mauve smoke as they rise.
			if (r<2) return;
			var palette=age<.27?['#992341','#ee4436','#ffa63b','#fff2a5','#ffffdf']:
				age<.48?['#741938','#bc233d','#f45627','#ffba42','#ffea8c']:
				age<.62?['#4b1934','#77304a','#a64037','#f8672f','#ffb643']:
					['#342441','#513353','#755170','#9e696e','#f4a147'];
			var phase=age*4+seed*2.4;
			for (var i=0;i<5;i++) {
				var a=phase+i*1.257;
				var dx=x+round(Math.cos(a)*r*.53),dy=y+round(Math.sin(a)*r*.47);
				var size=round(r*(.56+.08*(i%3)));
				art.disc(c,dx,dy,size+1,palette[0]);
				art.disc(c,dx,dy-1,size,palette[1]);
				art.disc(c,dx-1,dy-2,round(size*.85),palette[2]);
				if (i<3) art.disc(c,dx-2,dy-3,round(size*.53),palette[3]);
			}
			art.disc(c,x,y,round(r*.79),palette[2]);
			art.disc(c,x-1,y-2,round(r*.68),palette[3]);
			art.disc(c,x-2,y-3,round(r*(.64-age*.75)),palette[4]);
		},
		fire:function(c,t) {
			var u=t-.32;
			if (u<-.08) return;
			var spark=clamp((u+.08)/.12)*(1-ease((u-.04)/.20));
			var surge=ease(u/.28);
			art.glow(c,0,0,130,'#ff8229',.73*(1-ease((u-.06)/.61))*clamp((u+.08)/.12));
			if (spark>.02) {
				// An asymmetrical burst of light breaks the armor seams.
				for (var k=0;k<10;k++) {
					var a=k*2.39996+.14,d=round((45+k%5*12)*spark);
					var x=Math.cos(a)*d,y=Math.sin(a)*d;
					for (var m=0;m<9;m++) {
						var p=m/9,w=round((1-p)*8*spark)+1,off=round(w*.5);
						art.line(c,x*p-off,y*p-off,x*(p+.14)-off,y*(p+.14)-off,w,'#ff8428');
						art.line(c,x*p-off*.5,y*p-off*.5,x*(p+.14)-off*.5,y*(p+.14)-off*.5,off+1,'#fff5bb');
					}
				}
			}
			if (u<0) return;
			c.save();
			c.globalAlpha=1-ease((u-.05)/.28);
			art.arc(c,0,0,round(surge*125),round(surge*104),0,Math.PI*2,4,'#ff6339');
			art.arc(c,0,0,round(surge*125),round(surge*104),0,Math.PI*2,2,'#fff4a1');
			c.restore();
			for (var j=0;j<12;j++) {
				var age=(u-j%5*.048)/.70;
				if (age<0 || age>=1) continue;
				var angle=j*2.4,dist=(j%4+1)*13*(.53+age*.93);
				var dx=round(Math.cos(angle)*dist*1.04);
				var dy=Math.min(this.floor-12,round(Math.sin(angle)*dist*.74-38*age));
				var r=round((13+j%4*3)*Math.sin(Math.sqrt(age)*Math.PI));
				this.plume(c,dx,dy,r,age,j);
			}
			if (spark>0) {
				var radius=round(26*spark);
				art.disc(c,0,0,radius+6,art.warm[2]);
				art.disc(c,0,0,radius+3,art.warm[1]);
				art.disc(c,0,0,radius,art.warm[0]);
			}
			c.save();
			c.globalAlpha=1-ease((u-.64)/.34);
			for (var i=0;i<18;i++) {
				var b=i*2.4,rad=(i%6+4)*18*(1-(1-u)*(1-u));
				var vx=round(Math.cos(b)*rad),vy=round(Math.sin(b)*rad*.86-70*u+82*u*u);
				if (vy>this.floor) continue;
				var ring=round((2+i%4)*(1-u*.76));
				art.arc(c,vx,vy,ring,ring,0,Math.PI*2,3,'#d74739');
				art.arc(c,vx,vy,ring,ring,0,Math.PI*2,2,'#ffb63c');
				art.arc(c,vx,vy,ring,ring,0,Math.PI*2,1,'#fff4a4');
			}
			c.restore();
		},
		draw:function() {
			var c=ig.system.context,s=ig.system.scale,view=ig.game._rscreen,t=this.age;
			c.save();
			c.scale(s,s);
			var x=round(this.pos.x-view.x),y=round(this.pos.y-view.y);
			if (EncoreFeel.reduced()) {
				c.globalAlpha=1-ease(t/.75);
				c.translate(x,y);c.scale(this.face,1);
				c.drawImage(this.frame,this.face<0?-63:-57,-85);
				art.arc(c,0,0,35,35,0,Math.PI*2,2,art.warm[1]);
				c.restore();return;
			}
			var dark=ease(t/.125)*(1-ease((t-.35)/.70));
			c.fillStyle='rgba(23,11,48,'+(.44*dark)+')';c.fillRect(-4,-4,328,248);
			c.translate(x,y);
			this.armor(c,t);
			if (t>=.32) this.shell(c,t);
			c.translate(0,7);
			this.fire(c,t);
			c.translate(0,-7);
			this.eject(c,t);
			c.restore();
		}
	});

	EntityShadowfistboss = EntityBossenemy.extend({
		name: "shadowfistboss",
		displayName: "SHADOW FIST",
		health:150,
		maxHealth:150,
		koDuration:1.30,
		reelTime:0,
		phase:1,
		cannonKick:0,
		stagger:0,
		wakeTime:0,
		maxVel:{x:580,y:560},
		size: {x: 34, y:70},
		offset: {x:40, y:10},
		animSheet: new ig.AnimationSheet('media/shadowfistboss.png', 120,80),
		portrait: new ig.Image("media/Portrait_Shadowfist.png"),
		launchSFX:new ig.Sound('media/audio/enemyHitC.*'),
		rocketSFX:new ig.Sound('media/audio/fireballD.*'),
		plantSFX:new ig.Sound('media/audio/ranLands.*'),
		init:function(x,y,settings) {
			this.addAnim('dropfromcieling', 0.5, [0,6,0,6,0,6], true);
			this.addAnim('powerup', 0.14, [6,7,8,8,9,8,8,7,6,11,12,13,13,14,2,3,4,5,4,3,4], true);
			this.addAnim('stompinplace', 0.08, [10,11,12,13,14,15,16,17,15,13,11,17,15], true);
			this.addAnim('walk', 0.15, [10,11,12,13,14,15,16,17]);
			this.addAnim('smash', 0.15, [2,3,4,1,4,5], true);
			this.addAnim('dash', 0.1, [2,3,4,1,4,1,1,4,1,1,1,4,1,1,4,1,4], true);
			this.addAnim('groundslam',.15,[2,3,3,3,4,5,2],true);
			this.addAnim('firehoming', 0.10, [6,6,12,15,11,16,6,7,7,8,8,8,8,9,9,6,0], true);
			this.addAnim('fireswarm', 0.10, [17,15,13,11,17,15,13,11,17,15,13,11,17,15,6,7,9,7,9,7,9,7,9,7,9,7,9,7,9,7,9,7,8,8,8,8,8,6],true);
			this.parent(x,y,settings);
			this.rig=document.createElement('canvas');
			this.rig.width=168;
			this.rig.height=128;
			this.rig.getContext('2d').imageSmoothingEnabled=false;
			this.rockets=[];
		},
		disarmRockets:function(counter) {
			for (var i=0;i<this.rockets.length;i++) {
				var rocket=this.rockets[i];
				if (rocket._killed) continue;
				if (counter) EncoreFeel.impact(rocket.pos.x+4,rocket.pos.y+4,-rocket.dir,true);
				rocket.kill();
			}
		},
		defeatVisual:function() {
			this.disarmRockets(false);
			for (var pulse of ig.game.getEntitiesByType(EntityBossPulse)) pulse.kill();
			ig.game.spawnEntity(ShadowWreck,this.pos.x+17,this.pos.y+35,{owner:this});
		},
		setNextAction:function() {
			this.facePlayer();
			var p=ig.game.player;
			var gap=p ? Math.abs(p.pos.x-this.pos.x) : 200;
			this.swing=null;
			this.contact=false;
			this.launched=false;
			this.stopped=false;
			this.brakeTime=null;
			this.clearedJump=false;
			this.rushLength=0;
			this.rushSpan=0;
			this.shortRush=false;
			this.retracted=false;
			this.gravityFactor=1;
			this.jet=0;
			if (this.health<=this.maxHealth/2 && this.phase===1) {
				this.phase=2;
				this.turn=0;
				EntityBossBurst.emit('phase',this.pos.x+17,this.pos.y+33,'warm');
				this.plantSFX.play();
			}
			var order=['firehoming','dash','stompinplace','fireswarm','walk','smash','stompinplace'];
			if (this.phase===2) order=['groundslam','stompinplace','dash','fireswarm','walk','smash','firehoming'];
			var move=order[this.turn++%order.length];
			if (move==='dash' && gap<90) move='smash';
			if (move==='smash' && gap>103) move='dash';
			if (move==='groundslam') {
				this.begin(move,1.61);
				this.wind=.82;
				this.reachTime=.18;
				this.footfall(32);
			} else if (move==='walk') {
				this.begin(move,.64);
				this.vel.x=(gap<87 ? -70 : 84)*this.velocityScale;
			} else if (move==='firehoming') this.begin(move,1.8);
			else if (move==='fireswarm') {
				this.begin(move,2.23);
				this.currentAnim.frameTime=.057;
			} else if (move==='stompinplace') {
				this.begin(move,.76);
				this.retreat=gap<86?135:78;
			} else {
				this.begin(move,move==='dash'?1.52:1.24);
				this.wind=move==='dash' ? .64 : .53;
				this.reachTime=move==='dash' ? .445 : .24;
				this.plantSFX.play();
				EncoreFeel.land(this,true);
			}
		},
		update:function() {
			var dt=ig.system.tick;
			this.reelTime-=dt;
			this.hitLight=Math.max(0,(this.hitLight||0)-dt);
			this.cannonKick-=dt;
			this.stagger-=dt;
			this.wakeTime-=dt;
			for(var i=this.rockets.length-1;i>=0;i--) {
				var rocket=this.rockets[i];
				if(rocket._killed) { this.rockets.splice(i,1);continue; }
				if ((rocket.traceTime-=dt)<=0) {
					rocket.traceTime=.024;
					rocket.trace.push({x:rocket.pos.x+4,y:rocket.pos.y+4});
					if (rocket.trace.length>8) rocket.trace.shift();
				}
			}
			if (this.strikePause>0) {
				this.strikePause-=dt;
				return;
			}
			this.parent();
			// Leave space for the rear thruster, the counter animation and
			// the pilot when the mech backs into a corner.
			if (this.bounds) this.pos.x=Math.max(this.bounds.left+27,Math.min(this.bounds.right-61,this.pos.x));
			if (this.swing && !this.swing.slam) this.checkFist();
			if (this.jet>.35 && this.wakeTime<=0 && !EncoreFeel.reduced()) {
				this.wakeTime=.132;
				EntityBossBurst.emit('wake',this.pos.x+17-21*this.velocityScale,this.pos.y+61,'warm',this.velocityScale);
			}
		},
		// In a rush the pilot folds low enough to clear a jumper. Keep
		// clearance until the trailing skate has passed their landing spot.
		underpass:function(player) {
			if (player!==ig.game.player || this.actionState!=='dash' || this.stopped ||
				!this.swing || this.swing.time<.01 || this.swing.time>this.reachTime+.12) return false;
			if (player.pos.y+player.size.y<=this.floor-33 || player.dashTime>0 || player.parryGuard>0) {
				this.clearedJump=true;
			}
			return this.clearedJump;
		},
		check:function(other) {
			if (!this.underpass(other)) this.parent(other);
		},
		ignoreCollisionWith:function(other) {
			return this.underpass(other) || this.parent(other);
		},
		collideWith:function(other,axis) {
			var before=this.health;
			// A counter is a deliberate timing reward. A normal round which
			// arrived a few ticks earlier must not consume the reflected hit.
			if (other.reflected && other.name==='bustershot') this.hitDelay=0;
			this.parent(other,axis);
			if (this._killed || this.health>=before) return;
			// Keep the cockpit, fist and legs readable during a hit. Light
			// only the armor struck by this round, in local sprite space.
			var ix=Math.max(1,Math.min(33,other.pos.x+4-this.pos.x));
			var iy=Math.max(3,Math.min(65,other.pos.y+5-this.pos.y));
			this.hitX=round(this.flip?80-ix:40+ix);
			this.hitY=round(10+iy);
			this.hitLight=other.accent ? .094 : .068;
			this.recoil=other.accent ? .1 : .076;
			if (this.hitFlash) {
				this.hitFlash.shiftX=round(ix)-24;
				this.hitFlash.shiftY=round(iy)-24;
			}
			if (other.accent || other.reflected) {
				this.reelTime=.23;
				EncoreFeel.heavy(this,this.recoilDir);
				if (other.reflected) {
					EntityBossBurst.emit('crack',this.pos.x+17,this.pos.y+37,'mint',this.recoilDir);
					if (this.actionState==='fireswarm' || this.actionState==='firehoming') {
						// A counter interrupts the launcher, including unspent rounds.
						this.disarmRockets(true);
						this.stagger=.33;
						this.warning=null;
						this.shots=9;
						this.duration=this.stateTime+this.stagger;
					} else if (this.actionState==='groundslam' && this.launched && !this.countered) {
						// A successfully returned shockwave also delays the next
						// maneuver, leaving an opening for a follow-up shot.
						this.countered=true;
						this.duration+=.33;
					}
				}
			}
		},
		lightArmor:function(c) {
			if (!this.hitLight || EncoreFeel.reduced()) return;
			c.save();
			c.globalCompositeOperation='source-atop';
			var heavy=this.reelTime>0;
			c.globalAlpha=clamp(this.hitLight*13);
			art.disc(c,this.hitX,this.hitY,heavy?13:10,heavy?'#55bced':'#fd7238');
			art.disc(c,this.hitX,this.hitY,heavy?8:6,heavy?'#dcffff':'#fff7c1');
			c.restore();
		},
		slamPose:function(t) {
			var time=t-this.wind;
			var dip=ease(t/.15)*(1-ease((t-.15)/.19));
			var lift=ease((t-.09)/.49),coil=ease((t-.46)/.33);
			var swing=ease(time/.145),back=ease((time-.31)/.37);
			var reach=swing-back,hold=lift-swing;
			var squash=ease((time-.092)/.073)*(1-ease((time-.165)/.115));
			var angle=-.14+.55*dip-1.04*lift-.42*coil+2.19*swing-.73*back;
			var radius=26+28*(lift-back);
			return {
				slam:true,time:time,load:hold,full:reach,brake:0,tilt:-.31*hold+.48*reach,
				hip:round(-9*hold+9*reach),cab:round(-17*hold+16*reach),
				down:round(12*dip-4*hold+11*reach+7*squash),
				tipX:round(66+radius*Math.cos(angle)),tipY:round(46+radius*Math.sin(angle)),
				angle:angle
			};
		},
		slam:function(t) {
			this.swing=this.slamPose(t);
			if (t<this.wind+.134 || this.launched) return;
			this.launched=true;
			this.countered=false;
			this.strikePause=.066;
			var x=this.pos.x+(this.flip?80-this.swing.tipX:this.swing.tipX-40);
			EntityBossBurst.emit('landing',x,this.floor-1,'warm',1,93);
			EntityBossBurst.emit('crack',x,this.floor-4,'warm',this.velocityScale);
			EntityBossBurst.emit('rupture',x,this.floor-1,'violet',this.velocityScale);
			this.launchSFX.play();
			EncoreFeel.heavy(this,this.velocityScale);
			for (var dir=-1;dir<=1;dir+=2)
				ig.game.spawnEntity(EntityBossPulse,x-8,this.floor-10,{flip:dir<0});
			ig.game.sortEntitiesDeferred();
		},
		// The same pixel offsets drive the glove's drawing and contact test.
		// The legs stay planted while the cockpit winds up over the hips.
		swingPose:function(t) {
			var time=t-this.wind;
			var snap=ease(time/.095),release=time-(this.brakeTime||this.reachTime);
			var load=ease(t/(this.wind*.78))*(1-snap);
			var full=snap*(1-ease(release/.19));
			var brake=ease((release+.105)/.105)*(1-ease((release-.08)/.21));
			var over=ease((release+.055)/.095)*(1-ease((release-.04)/.095));
			var back=ease((release-.055)/.105)*(1-ease((release-.17)/.19));
			var tuck=this.actionState==='dash'?ease((time-.02)/.096)*(1-ease((release+.042)/.122)):0;
			var spring=Math.sin(snap*Math.PI);
			return {
				time:time,full:full,load:load,brake:brake,tuck:tuck,
				hip:round(-10*load+9*full+6*over-8*back),
				cab:round(-14*load+17*full+14*over-15*back),
				tilt:-.30*load+.46*full+.23*over-.41*back,
				arm:round(-17-24*load+35*full-10*back-16*brake),
				lift:round(-5-3*load+6*full+8*tuck-3*back),
				down:round(15*load+5*full+24*tuck+9*back+4*over-4*spring)
			};
		},
		checkFist:function() {
			var p=ig.game.player, pose=this.swing;
			if (!p || p._killed || this.contact || this.clearedJump || pose.time<.025 || pose.time>this.reachTime) return;
			var tip=this.pos.x+(this.flip?80-109-pose.arm:109+pose.arm-40);
			var y=this.pos.y+50+pose.lift;
			var inside=this.flip ? p.pos.x+p.size.x>=tip && p.pos.x<this.pos.x+10 :
				p.pos.x<=tip && p.pos.x+p.size.x>this.pos.x+24;
			if (!inside || p.pos.y+p.size.y<y-9 || p.pos.y>y+9) return;
			// A dash through the active glove beats the entire swing.
			this.contact=true;
			if (p.invincible || p.dashTime>0 || p.parryGuard>0) {
				// A retreating dash can finish in the path of the skates.
				// Once the punch misses, brake at the end of the glove
				// instead of landing a second hit with the cockpit.
				if (this.actionState==='dash' && p.vel.x*this.velocityScale>0) {
					this.brakeTime=pose.time;
					this.shortRush=this.stopped=true;
					this.vel.x=this.jet=0;
				}
				return;
			}
			p.collideWith(this,'x');
			if (!p._killed && p.hurtTime>0) {
				p.strikePause=this.strikePause=.073;
				p.hurtTime=.32;
				p.vel.x=this.velocityScale*124;
				p.vel.y=-114;
				this.vel.x=0;
				this.stopped=true;
				this.brakeTime=pose.time;
				this.jet=0;
				EncoreFeel.impact(tip,y,this.velocityScale,true);
				EntityBossBurst.emit('crack',tip,y,'warm',this.velocityScale);
			}
		},
		drawRockets:function(c,s,screen) {
			if (EncoreFeel.reduced() || !this.rockets.length) return;
			c.save();
			c.scale(s,s);
			for (var i=0;i<this.rockets.length;i++) {
				var m=this.rockets[i], trace=m.trace;
				if(m._killed) continue;
				var x=round(m.pos.x+4-screen.x), y=round(m.pos.y+4-screen.y);
				for (var j=0;j<trace.length;j++) {
					var p=trace[j],u=j/trace.length;
					var px=round(p.x-screen.x),py=round(p.y-screen.y-u*2);
					c.globalAlpha=.25+u*.75;
					var r=1+round(2*u);
					art.disc(c,px,py,r+1,u<.5?'#593452':'#a62449');
					art.disc(c,px,py,r,u<.5?'#ffd19c':'#ff9e3a');
					if (u>.63) art.disc(c,px,py,r-1,'#fffad5');
				}
				c.globalAlpha=1;
				art.glow(c,x,y,16,'#ff6832',.58);
			}
			c.restore();
		},
		// Tapered strips of hot exhaust point away from the direction of thrust.
		drawJet:function(c,x,y,strength,angle) {
			if (strength<.03 || EncoreFeel.reduced()) return;
			var p=this.phase===2?art.violet:art.warm;
			var time=ig.Timer.time*38;
			c.save();
			c.translate(round(x),round(y));
			c.rotate(angle||0);
			art.glow(c,-6,0,37,p[2],.68*strength);
			var length=round((41+5*Math.sin(time))*strength);
			for (var i=0;i<length;i++) {
				var u=1-i/length;
				var edge=round((7+Math.sin(time+i*.7)*2)*u*strength);
				var center=round((1-u)*Math.sin(.28*i-time*.39)*3);
				for(var j=0;j<4;j++) {
					var h=edge-j*2;
					if (h<0) break;
					c.fillStyle=p[3-j];c.fillRect(-i,center-h,1,h*2+1);
				}
			}
			for(var line=0;line<4;line++) {
				var d=round(length*((time*.055+line*.31)%1));
				c.fillStyle=p[line%2];
				c.fillRect(-d-14,-7+line*5,7,1);
			}
			c.restore();
		},
		drawEngine:function(c,entry) {
			if (this.jet>.01) {
				if (this.actionState==='stompinplace') {
					this.drawJet(c,45,73,this.jet,-1.75);
					this.drawJet(c,71,73,this.jet,-1.75);
				} else {
					var y=47+(this.swing?round(this.swing.down*.5):0);
					var x=29+(this.swing?this.swing.hip:0);
					this.drawJet(c,x,y,this.jet*1.22,0);
					this.drawJet(c,x+5,y+9,this.jet*.61,0);
				}
			}
			if (entry) {
				var power=.68-.47*ease(this.stateTime/.95);
				this.drawJet(c,45,72,power,-Math.PI/2);
				this.drawJet(c,71,72,power,-Math.PI/2);
			}
			if (this.phase===2) {
				art.glow(c,58,50,55,'#ff4938',.31);
				if(!EncoreFeel.reduced()) for (var j=0;j<8;j++) {
					var u=(ig.Timer.time*1.5+j*.194)%1;
					c.fillStyle=j%3?'#ff8839':'#fff288';
					c.fillRect(25+round(Math.sin(j*2.17+u*1.2)*15),round(53-52*u),2,j%2?3:1);
				}
			}
		},
		drawChamber:function(c,x,y,charge,kick) {
			// A continuous, hollow red lens belongs to the launcher. Solid
			// four-point flashes are reserved for a shot striking the armor.
			if (charge>0) {
				var radius=round(5+charge*7),outer=radius+4;
				var pulse=EncoreFeel.reduced()?0:Math.sin(this.stateTime*19)*1.5;
				art.glow(c,x,y,39,'#ff2851',charge*.69);
				art.arc(c,x,y,round(radius*.56),radius,0,Math.PI*2,3,'#710d42');
				art.arc(c,x,y,round(radius*.56),radius,0,Math.PI*2,2,'#ff4148');
				art.arc(c,x,y,round(radius*.56),radius,0,Math.PI*2,1,'#fff4a2');
				art.disc(c,x,y,4,'#ac1137');
				art.disc(c,x,y,round(2+charge*1.6),'#ffad37');
				art.disc(c,x,y,round(charge*2),'#ffffd4');
				for (var i=0;i<3;i++) {
					var a=i*Math.PI*2/3+(EncoreFeel.reduced()?0:this.stateTime*4.1);
					art.arc(c,x,y,round((outer+pulse)*.66),round(outer+pulse),a,a+1.45,2,'#ff6663');
				}
			}
			if (kick>0 && !EncoreFeel.reduced()) {
				c.save();
				c.globalAlpha=kick;
				var span=round(8+(1-kick)*14),off=round(x+31*(1-kick));
				art.arc(c,off,y,7,span,0,Math.PI*2,2,'#fa4a42');
				art.arc(c,off,y,7,span,0,Math.PI*2,1,'#fff2a6');
				c.restore();
			}
		},
		drawLauncher:function(ctx,hit) {
			this.rigState=this.actionState;
			var c=this.rig.getContext('2d'), s=ig.system.scale, image=this.animSheet.image.data;
			var swarm=this.actionState==='fireswarm',t=this.stateTime;
			var remaining=(swarm?(this.health<=75?6:4):2)-this.shots;
			var charge=remaining<=0 ? 0 : !this.shots ? ease((t-.04)/(swarm ? .5 : .42)) :
				swarm ? 1 : ease((t-.71)/.39);
			var kick=clamp(this.cannonKick/.215),jam=clamp(this.stagger/.33);
			var punch=ease((kick-.71)/.29),rebound=Math.sin((1-kick)*Math.PI);
			var recoil=EncoreFeel.reduced()?0:round(9*punch-10*rebound);
			var pull=charge*(1-kick);
			var buckle=Math.sin(jam*Math.PI);
			// The barrel sits on a sliding mount. It absorbs the first
			// impact, then the cab tips further back over the planted skates.
			var impact=hit ? hit.kick*this.recoilDir*this.velocityScale*(1-.55*jam) : 0;
			var sink=hit ? hit.sink : 0;
			var slide=round(-10*pull+recoil-8*buckle+6*impact);
			var down=Math.max(-2,round(pull*8+buckle*12+5*rebound+11*sink));
			var lean=round(slide*1.55-buckle*7+impact*5);
			var frame=jam>0?9:kick>.48?8:charge>.45?7:6;
			function part(tile,x,y,w,h,dx,dy) {
				c.drawImage(image,((tile%6)*120+x)*s,((tile>=6?80:0)+y)*s,w*s,h*s,x+dx,y+dy,w,h);
			}
			c.clearRect(0,0,168,128);
			this.drawStruts(c,{load:pull,full:punch,brake:buckle},slide,down,part,sink);
			c.fillStyle='#19182b';c.fillRect(42+slide,48+round(down*.4),23,10);
			part(6,26,35,57,20,slide,round(down*.45));
			c.save();
			c.translate(63+lean,37+down);
			c.rotate(slide*.021-buckle*.27+.16*impact);
			part(frame,39,0,49,39,-63,-37);
			if (this.phase===2) {
				c.fillStyle='#fff56c';c.fillRect(-13,-10,27,1);
				c.fillStyle='#ff814b';c.fillRect(-15,-9,31,2);
			}
			c.restore();
			var lens=90+slide,axis=47;
			c.fillStyle=art.ink;c.fillRect(lens-25,axis-7,23,15);
			c.fillStyle='#545266';c.fillRect(lens-24,axis-5,22,10);
			c.fillStyle='#b9bbc6';c.fillRect(lens-24,axis-5,22,2);
			for (var i=0;i<4;i++) {
				c.fillStyle=charge*4>i?'#ff6242':'#282038';
				c.fillRect(lens-23+i*4,axis-2,2,5);
			}
			part(6,73,44,10,9,lens-80,axis-48);
			this.lightArmor(c);
			ctx.drawImage(this.rig,0,0);
			this.drawChamber(ctx,lens,axis,charge,kick);
			if (jam>0 && !EncoreFeel.reduced()) {
				ctx.save();
				ctx.globalAlpha=clamp(jam*2);
				art.glow(ctx,lens,axis,42,'#42ffba',.66*jam);
				for (var j=0;j<3;j++) {
					var xx=lens,yy=axis;
					for (var n=1;n<=6;n++) {
						var tx=lens-8*n,ty=axis+round(4*Math.sin(t*52+4*j+n*3.3)+(j-1)*n*2.2);
						art.line(ctx,xx,yy,tx,ty,3,'#2172a3');
						art.line(ctx,xx,yy,tx,ty,1,'#b8ffdb');
						xx=tx;yy=ty;
					}
				}
				ctx.restore();
			}
		},
		drawSlamCue:function(c,pose) {
			if (pose.time>.134) return;
			var u=ease((this.stateTime-.11)/.78);
			var r=round(4+22*(1-u));
			var start=111;
			c.fillStyle='#421330';c.fillRect(start-16,78,130,3);
			c.fillStyle='#ff483f';c.fillRect(start-16,79,130,1);
			c.fillStyle='#fff786';c.fillRect(start-16,78,round(130*u),2);
			for (var k=-1;k<=1;k+=2) {
				var a=k===1?-Math.PI*.43:Math.PI;
				art.arc(c,start,78,r,round(r*.72),a,a+1.31,2,'#c42944');
				art.arc(c,start,78,r,round(r*.72),a,a+1.31,1,'#fff0a0');
			}
			for (var i=0;i<4;i++) {
				var x=start+22+i*23;
				art.line(c,x-4,65,x,71,3,'#ac182b');
				art.line(c,x+4,65,x,71,3,'#ac182b');
				art.line(c,x-3,66,x+1,72,1,'#fff099');
				art.line(c,x+5,66,x+1,72,1,'#fff099');
			}
		},
		drawStruts:function(c,pose,hip,down,part,sink) {
			// Independent steel links keep both skates on the floor when
			// the suspension folds and the cockpit drives past the waist.
			var load=pose.load,drive=pose.full,brake=pose.brake;
			var rear=round(-9*load-17*drive+4*brake);
			var lead=round(6*load-4*drive+15*brake);
			var axleY=53+Math.floor(down/2);
			function piston(ax,ay,bx,by) {
				art.line(c,ax-3,ay-3,bx-3,by-3,7,art.ink);
				art.line(c,ax-2,ay-2,bx-2,by-2,5,'#545366');
				art.line(c,ax-1,ay-2,bx-1,by-2,2,'#c7c9bb');
			}
			for (var i=0;i<2;i++) {
				var foot=i ? 70+lead : 53+rear;
				var knee=round((i?59:42)+hip*.6-9*load-8*drive+6*brake-8*sink);
				var ky=round(60+4*load+3*brake+4*sink);
				piston((i?69:51)+hip,axleY,knee,ky);
				piston(knee,ky,foot,69);
				part(2,37,56,10,10,knee-42,ky-61);
				if (i) part(2,64,66,19,14,lead,0);
				else part(2,45,66,19,14,rear,0);
			}
			if (brake>.18 && !EncoreFeel.reduced()) {
				var length=round(24*brake);
				for (var j=0;j<7;j++) {
					var amount=round(length*(.4+.3*(j%3)));
					art.line(c,foot+8,77,foot+8+amount,77-round(j*2*brake),1,j%2?'#ff6725':'#fff5ad');
				}
			}
		},
		draw:function() {
			var pose=this.swing, ctx=ig.system.context, s=ig.system.scale;
			var view=ig.game._rscreen;
			var state=this.actionState,entry=state==='dropfromcieling';
			var lift=entry?round(105*(1-Math.pow(clamp(this.stateTime/this.duration),2))):0;
			var x=ig.system.getDrawPos(this.pos.x-this.offset.x-view.x)+(this.flip?120*s:0);
			var y=ig.system.getDrawPos(this.pos.y-this.offset.y-view.y)-lift*s;
			this.drawRockets(ctx,s,view);
			ctx.save();
			ctx.translate(x,y);
			ctx.scale(this.flip?-s:s,s);
			this.drawEngine(ctx,entry);
			if (pose && pose.slam) this.drawSlamCue(ctx,pose);
			ctx.restore();
			if (!pose) {
				ctx.save();
				if (state==='firehoming' || state==='fireswarm') {
					ctx.translate(x,y);
					ctx.scale(this.flip?-s:s,s);
					this.drawLauncher(ctx,this.impactPose());
				} else {
					ctx.translate(0,-lift*s);
					if (state==='stompinplace' && !EncoreFeel.reduced()) {
						// Compress before ignition, then settle at the point
						// where the skates actually meet the floor.
						var t=this.stateTime;
						var press=ease(t/.073)*(1-ease((t-.091)/.046));
						if (this.standing && this.launched) press+=1-ease((t-.38)/.19);
						if (press>0 && !(this.hitFlash && !this.hitFlash._killed)) {
							var px=x+this.velocityScale*59*s,py=y+80*s;
							ctx.translate(px,py);
							ctx.transform(1+.04*press,0,-this.velocityScale*.074*press,1-.135*press,0,0);
							ctx.translate(-px,-py);
						}
					}
					this.parent();
				}
				ctx.restore();
				if (this.warning && state!=='firehoming' && state!=='fireswarm') EncoreFeel.bossCue(this);
				return;
			}
			var c=this.rig.getContext('2d'), image=this.animSheet.image.data;
			this.rigState=this.actionState;
			// Articulate around the fixed glove. During the low pass there
			// is less suspension travel left under the pilot.
			var hit=this.impactPose(),travel=1-.67*(pose.tuck||0);
			var shove=hit ? hit.kick*this.recoilDir*this.velocityScale*travel : 0;
			var sink=hit ? hit.sink*travel : 0;
			var hip=pose.hip+round(shove*6),cab=pose.cab+round(shove*13);
			var down=pose.down+round(11*sink),arm=pose.arm;
			var tilt=pose.tilt+.26*shove;
			var part=function(tile,x,y,w,h,dx,dy) {
				c.drawImage(image,(tile*120+x)*s,y*s,w*s,h*s,x+dx,y+dy,w,h);
			};
			c.clearRect(0,0,168,128);
			c.save();
			c.translate(0,40);
			// Layer native pixels from the idle and punch frames around the
			// waist, shoulder and elbow. Keep every joint on the pixel grid.
			this.drawStruts(c,pose,hip,down,part,sink);
			c.fillStyle='#171225';c.fillRect(44+hip,44+Math.floor(down/2),27,12);
			part(2,26,35,49,20,hip,Math.floor(down/2));
			c.save();
			c.translate(63+cab,37+down);
			c.rotate(tilt);
			part(2,41,0,45,39,-63,-37);
			c.restore();
			if (pose.slam) {
				var elbowX=pose.tipX-round(22*Math.cos(pose.angle)),elbowY=pose.tipY-round(22*Math.sin(pose.angle));
				art.line(c,62+hip,44,elbowX-5,elbowY-5,11,art.ink);
				art.line(c,64+hip,46,elbowX-3,elbowY-3,7,'#75727b');
				art.line(c,65+hip,46,elbowX-1,elbowY-3,2,'#c8cbc1');
				c.save();c.translate(pose.tipX,pose.tipY);c.rotate(pose.angle);
				var power=1+.22*clamp((this.stateTime-.14)/.42)*(1-ease((pose.time-.28)/.34));
				c.scale(power,power);
				part(4,75,44,36,23,-106,-60);
				c.restore();
			} else if (arm>0) {
				c.save();
				c.translate(0,round(11*pose.tuck));
				c.fillStyle='#100d21';c.fillRect(70,47,arm+16,9);
				c.fillStyle='#747284';c.fillRect(70,49,arm+14,5);
				c.fillStyle='#eaeacd';c.fillRect(70,49,arm+14,1);
				for (var i=75;i<arm+74;i+=5) {
					c.fillStyle='#2d283a';c.fillRect(i,48,2,7);
				}
				c.restore();
			}
			if (!pose.slam) part(4,75,44,36,23,arm,pose.lift);
			if (pose.tuck>.58) {
				c.save();
				c.translate(63+cab,37+down);
				c.rotate(tilt);
				part(2,41,0,45,25,-63,-37);
				c.restore();
			}
			if (pose.time<0) {
				var handX=pose.slam?pose.tipX:106+arm, handY=pose.slam?pose.tipY:60+pose.lift;
				var radius=3+Math.floor(Math.min(1,this.stateTime/this.wind)*6);
				var heat=clamp(this.stateTime/this.wind);
				art.glow(c,handX,handY,4*radius,'#ff6c33',.72);
				art.disc(c,handX,handY,radius,'#c12e47');
				art.disc(c,handX,handY,radius-2,'#ff9c23');
				art.disc(c,handX,handY,radius-4,'#fff78c');
				if (pose.slam) for (var q=0;q<4;q++) {
					var offset=q*Math.PI/2+(EncoreFeel.reduced()?0:this.stateTime*6);
					var ring=round(21-heat*7);
					art.arc(c,handX,handY,ring,ring,offset,offset+1.08,2,'#ed4073');
					art.arc(c,handX,handY,ring,ring,offset,offset+1.08,1,'#fff6bd');
				}
			}
			this.lightArmor(c);
			c.restore();
			ctx.save();
			ctx.translate(x,y);
			ctx.scale(this.flip?-s:s,s);
			if (pose.slam && pose.time>0 && pose.time<.27 && !EncoreFeel.reduced()) {
				var from=-1.60+2.16*ease((pose.time-.138)/.14);
				art.arc(ctx,66,46,55,55,from,pose.angle,7,'#e5366b');
				art.arc(ctx,66,46,55,55,from,pose.angle,4,'#fe7331');
				art.arc(ctx,66,46,55,55,from,pose.angle,2,'#fff6bd');
				art.arc(ctx,66,46,49,49,from,pose.angle,1,'#fe7331');
			} else if (!pose.slam && pose.full>.7 && !EncoreFeel.reduced()) {
				for (var k=0;k<7;k++) {
					ctx.fillStyle=k%2?'#ff5b36':'#ffde6c';
					ctx.fillRect(63+k*4,42+k*5,44-k*3,1);
				}
				var a=clamp(pose.time/this.reachTime);
				art.arc(ctx,103+arm,61,8+round(a*6),13+round(a*7),-1.37,1.37,2,'#fe7331');
				art.arc(ctx,103+arm,61,8+round(a*6),13+round(a*7),-1.37,1.37,1,'#fffbb8');
			}
			ctx.drawImage(this.rig,0,-40);
			ctx.restore();
			if (this.warning) EncoreFeel.bossCue(this);
		},
		attack:function() {
			var state=this.actionState, t=this.stateTime, enraged=this.health<=75;
			if (state==='groundslam') {
				this.slam(t);
				return;
			}
			if (state==='stompinplace') {
				// Push off, coast above the floor, then bleed the retreat speed
				// into a landing. The map still stops the jump at low platforms.
				if (t>=.105 && !this.launched) {
					this.launched=true;
					this.gravityFactor=1.73;
					this.vel.y=-178;
					this.footfall(32);
				}
				this.jet=ease(t/.15)*(1-ease((t-.24)/.23));
				if (this.launched) this.vel.x=-this.velocityScale*this.retreat*(1-ease((t-.44)/.22));
				return;
			}
			if (state==='firehoming' || state==='fireswarm') {
				var swarm=state==='fireswarm';
				// Brace the launcher before its first shot. If both fighters
				// finished the previous attack crowded, roll back on the rails.
				this.vel.x=0;
				if (t<.38 && ig.game.player) {
					var gap=Math.abs(ig.game.player.pos.x+11-this.pos.x-17);
					if (gap<68) this.vel.x=-this.velocityScale*Math.min(138,(68-gap)*7);
				}
				if (this.shots>=(swarm?(enraged?6:4):2)) return;
				var next=swarm ? .78+this.shots*.184 : .65+this.shots*.62;
				this.warn(next,this.flip?-7:42,37);
				if (t>=next) {
					var muzzle={x:this.pos.x+(this.flip?-4:38),y:this.pos.y+37};
					var rocket=ig.game.spawnEntity(EntityMissile,muzzle.x-4,muzzle.y-4,{
						shotType:swarm?'swarm':'homing',flip:this.flip,
						vertical:swarm ? [-23,12,24,-10,19,-22][this.shots] : -36
					});
					rocket.trace=[];
					rocket.traceTime=0;
					this.rockets.push(rocket);
					this.cannonKick=.215;
					this.rocketSFX.play();
					this.shots++;
				}
			} else if (state==='dash' || state==='smash') {
				this.swing=this.swingPose(t);
				this.warn(this.wind,this.flip?-9:43,46);
				var p=ig.game.player, time=this.swing.time;
				this.vel.x=0;
				this.jet=state==='dash' && !this.stopped ? ease((time+.125)/.15)*(1-ease((time-this.reachTime*.66)/.125)) : 0;
				if (time<0) return;
				if (!this.launched) {
					this.launched=true;
					this.launchSFX.play();
					if (state==='dash') {
						var room=this.bounds ? (this.flip ? this.pos.x-this.bounds.left-27 : this.bounds.right-61-this.pos.x) : 190;
						var range=p ? (p.pos.x+11-this.pos.x-17)*this.velocityScale : 136;
						this.shortRush=room<range+36;
						this.rushLength=Math.max(0,Math.min(188,room,this.shortRush ? range-60 : Math.max(131,range+67)));
						this.rushSpan=this.shortRush ? .255 : this.reachTime+.055;
						if (this.shortRush) this.brakeTime=.238;
						EntityBossBurst.emit('wake',this.pos.x+17,this.floor-6,'warm',this.velocityScale);
					} else this.footfall(36);
				}
				if (state==='dash') {
					if (!this.stopped) {
						var dt=ig.system.tick;
						var travel=rushDistance(time/this.rushSpan)-rushDistance((time-dt)/this.rushSpan);
						this.vel.x=dt>0?this.velocityScale*this.rushLength*travel/dt:0;
						if (this.shortRush) this.jet*=1-ease((time-.118)/.126);
					}
				} else if (time<this.reachTime && !this.stopped) {
					var distance=p?(p.pos.x+11-this.pos.x-17)*this.velocityScale:0;
					if (distance<60) this.stopped=true;
					else if (time<.105) this.vel.x=this.velocityScale*132;
				}
				var release=time-(this.brakeTime||this.reachTime);
				if (release>-.046) {
					if (!this.retracted) {
						this.retracted=true;
						var stopX=this.pos.x+17+this.velocityScale*25;
						EntityBossBurst.emit('wake',stopX,this.floor-4,'warm',-this.velocityScale);
						this.footfall(45);
						this.gravityFactor=1;
						this.plantSFX.play();
					}
					if ((state==='smash' || this.shortRush) && release>.018 && release<.28) this.vel.x=-this.velocityScale*84;
				}
			}
		}
	});
});
