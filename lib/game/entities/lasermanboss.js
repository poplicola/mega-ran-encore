ig.module('game.entities.lasermanboss')
.requires('game.entities.bossenemy', 'game.entities.lasermanbossshot', 'game.entities.lasermanbossbeamgenerator')
.defines(function() {
	var art=EntityBossBurst.art,round=Math.round;
	EntityLasermanboss = EntityBossenemy.extend({
		name: "lasermanboss",
		displayName: "LASER MAN",
		effectHue:'violet',
		rim:'#ffb5ed',
		warpSFX:new ig.Sound('media/audio/teleporterActivated.*'),
		laserSFX:new ig.Sound('media/audio/fireballC.*'),
		size: {x: 16, y:23},
		offset: {x:15, y:25},
		animSheet: new ig.AnimationSheet('media/lasermanboss.png', 48,48),
		portrait: new ig.Image("media/Portrait_Laser.png"),
		init:function(x,y,settings) {
			this.addAnim('salute', 0.15, [0,6,5,4,4,5,6,0]);
			this.addAnim('wink', 0.15, [0,14,15,16,17,25]);
			this.addAnim('walk', 0.15, [1,2,3,2]);
			this.addAnim('teleportout', 0.15, [0,14,15,16,17,27,28,29,30], true);
			this.addAnim('teleportin', 0.15, [30,29,28,27,10,10,11,10,13,26], true);
			this.addAnim('singleshot', .1, [0,18,19,20,21,22,23,22,20,18,0],true);
			this.addAnim('twinshot', .09, [0,18,19,20,21,22,23,20,21,22,23,22,20,18,0,0],true);
			this.addAnim('dropfromcieling', 0.1, [10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,10,11,10,9,9,9,9,9,9,9,9,9,2,0], true);
			this.addAnim('powerup', 0.15, [6,6,5,4,4,4,4,5,6,0,25,14,15,16,17,20,20,19,20,18,0], true);
			this.addAnim('smalljump', 0.1, [26,9,10,10,11,10,10,11,9,6,6,12,12,13,26], true);
			this.parent(x,y,settings);
		},
		setNextAction:function() {
			this.facePlayer();
			// Finish the entire teleport even when the hit which starts the
			// second phase arrives on the last visible frame.
			if (this.actionState!=='teleportout' && !this.hidden) this.enterSecondPhase();
			var cycle=this.phase===2 ? ['twinshot','smalljump','teleportout','orbitallaser','teleportin','walk','salute'] :
				['singleshot','smalljump','wink','singleshot','teleportout','orbitallaser','teleportin','walk','salute'];
			var move=cycle[this.turn++%cycle.length];
			if (move==='walk') {
				this.begin(move,.65);
				this.vel.x=96*this.velocityScale;
			} else if (move==='smalljump') {
				this.begin(move,1.15);
				this.currentAnim.frameTime=.076;
				this.tracing=true;
				this.vel.x=144*this.velocityScale;
				this.vel.y=-200;
				EntityBossBurst.emit('landing',this.pos.x+8,this.pos.y+22,'violet',1,28);
			} else if (move==='singleshot' || move==='twinshot') {
				this.begin(move,move==='twinshot' ? 1.43 : 1.02);
			} else if (move==='teleportout') {
				this.begin(move,.61);
				this.currentAnim.frameTime=.067;
				this.warpSFX.play();
			} else if (move==='orbitallaser') {
				this.begin('teleportout',this.phase===2 ? 2.95 : 2.13);
				this.actionState=move;
				this.hidden=true;
				this.vulnerable=false;
				this.collides=ig.Entity.COLLIDES.NEVER;
			} else if (move==='teleportin') {
				if (this.bounds) {
					var mid=(this.bounds.left+this.bounds.right)/2;
					this.pos.x=ig.game.player && ig.game.player.pos.x<mid ? this.bounds.right-59 : this.bounds.left+43;
					this.pos.y=this.floor-this.size.y;
				}
				this.facePlayer();
				this.begin(move,.62);
				this.currentAnim.frameTime=.062;
				this.hidden=false;
				this.warpSFX.play();
			} else {
				this.begin(move,.64);
				this.currentAnim.frameTime=.64/this.currentAnim.sequence.length;
			}
		},
		column:function(x) {
			if (this.bounds) x=Math.max(this.bounds.left+10,Math.min(this.bounds.right-10,x));
			ig.game.spawnEntity(EntityLasermanbossbeam,x-7,this.floor-164,{column:true});
		},
		attack:function() {
			var state=this.actionState,t=this.stateTime;
			if (state==='teleportin' && !this.vulnerable && t>.2) {
				this.vulnerable=true;
				this.collides=ig.Entity.COLLIDES.PASSIVE;
				this.footfall(46);
			} else if (state==='orbitallaser') {
				if (t>.01+this.shots*.83 && this.shots<(this.phase===2 ? 3 : 2)) {
					var p=ig.game.player;
					if (p) {
						var x=p.pos.x+11;
						this.column(x);
						// The middle volley pins a second lane. Keep at least
						// two player widths of safe ground between both beams.
						if (this.phase===2 && this.shots===1 && this.bounds)
							this.column(x+((this.bounds.left+this.bounds.right)/2>x?91:-91));
					}
					this.shots++;
				}
			} else if (state==='singleshot' || state==='twinshot') {
				var next=this.shots===0 ? .54 : state==='twinshot' && this.shots===1 ? .98 : 0;
				if (!next) return;
				this.warn(next,this.flip?-5:21,6);
				if (t>=next) {
					var point=this.muzzle(6);
					ig.game.spawnEntity(EntityLasermanbossshot,point.x-(this.flip?29:0),point.y-1,{
						velocityX:this.velocityScale*242,velocityY:0
					});
					this.fireEffect(point);
					this.laserSFX.play();
					this.shots++;
				}
			}
		},
		draw:function() {
			if (this.hidden) return;
			var c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			var state=this.actionState,t=this.stateTime;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x+8-screen.x),ig.system.getDrawPos(this.pos.y+23-screen.y));
			c.scale(this.velocityScale*s,s);
			if (state==='teleportin' || state==='teleportout') {
				var u=t/this.duration;
				if (state==='teleportin') u=1-u;
				var h=round(154*u*u),r=round(22-14*u);
				art.glow(c,0,-11,45,'#eb68ff',.63*u);
				art.arc(c,0,-2,r,4,0,Math.PI*2,2,'#df47e6');
				art.arc(c,0,-2,r,4,0,Math.PI*2,1,'#fff6bd');
				for (var i=-1;i<=1;i+=2) {
					c.fillStyle='#b96aed';c.fillRect(i*r-1,-h,3,h);
					c.fillStyle='#fff2ac';c.fillRect(i*r,-h,1,h);
				}
				if (!EncoreFeel.reduced()) {
					c.globalAlpha=u;
					c.fillStyle='#ffc680';
					for (var k=0;k<7;k++) c.fillRect(k*5-15,-round(h*((u+.17*k)%1)),2,9);
				}
			} else if (this.warning) {
				// The thin targeting line is always at the projectile's
				// real height, even when the shooter is recoiling.
				var end=Math.min(290,round(300*(1-this.warning.left/.42)));
				c.globalAlpha=.78;
				c.fillStyle='#fc4360';
				for (var j=24;j<end;j+=9) c.fillRect(j,-17,6,1);
				c.fillStyle='#fff49d';c.fillRect(14,-17,Math.min(40,end),1);
			}
			c.restore();
			this.parent();
		}
	});
});
