ig.module('game.entities.mirrormanboss')
.requires('game.entities.bossenemy')
.defines(function() {
	var art=EntityBossBurst.art,round=Math.round;
	function prism(c,x,y,w,h,p) {
		for (var i=-h;i<=h;i++) {
			var d=round((1-Math.abs(i)/h)*w);
			c.fillStyle=i<0?p[2]:p[3];c.fillRect(x-d,y+i,d+1,1);
			c.fillStyle=i<0?p[1]:p[2];c.fillRect(x,y+i,d+1,1);
			c.fillStyle=p[0];c.fillRect(x-d,y+i,1,1);
		}
		art.line(c,x,y-h,x,y+h,1,p[0]);
	}

	EntityMirrormanboss = EntityBossenemy.extend({
		name: "mirrormanboss",
		displayName: "MIRROR MAN",
		effectHue:'ice',
		rim:'#90e8ff',
		size: {x: 22, y:30},
		offset: {x:13, y:18},
		animSheet: new ig.AnimationSheet('media/mirrormanboss.png', 48,48),
		portrait: new ig.Image("media/Portrait_Mirror.png"),
		init:function(x,y,settings) {
			this.addAnim('idle', 0.15, [0,0,0,3,3,0,0,3,3,0]);
			this.addAnim('strikeapose', 0.15, [1,7,7]);
			this.addAnim('slowskate', 0.15, [1,2,3,2]);
			this.addAnim('fastskate', 0.075, [1,2,3,2]);
			this.addAnim('jumpturn', 0.15, [1,3,5,6,1], true);
			this.addAnim('jumppose', 0.15, [1,3,5,6,5,6,5,6,7], true);
			this.addAnim('summonpose', 0.10, [0,0,0,4,7,8,7,8,9,8,9,10,9,10,10,8],true);
			this.addAnim('summonspawn', 0.10 , [1,3,5,6,5]);
			this.addAnim('dropfromcieling', .25, [5,5,5,5,5,5,5,5,5,5,5,5,4,4,4,4,1,1,1,1,0], true);
			this.addAnim('powerup', 0.1, [1,1,7,7,8,7,8,9,8,9,8,9,10,9,10,10,9,8,9,10,9,10,9,8,9,8,7,8,7,7], true);
			this.parent(x,y,settings);
			if (!this.isRealBoss) {
				this.name=null;
				this.health=this.maxHealth=10;
				this.xpVal=0;
				this.effectHue='violet';
				this.rim='#ffadf7';
				// Violet reflections are harmless until they have landed.
				this.collides=ig.Entity.COLLIDES.NEVER;
				this.split();
			}
		},
		// The original and reflection spring apart. Once the mirror opens
		// across the rink, each skater pushes off from a different end.
		split:function() {
			this.begin('summonspawn',.63);
			this.vel.x=this.velocityScale*74;
			this.vel.y=-108;
			this.tracing=true;
		},
		setNextAction:function() {
			if (!this.isRealBoss && !this.vulnerable) {
				this.vulnerable=true;
				this.collides=ig.Entity.COLLIDES.PASSIVE;
				this.footfall(29);
			}
			this.facePlayer();
			this.enterSecondPhase();
			var style=this.phase===2 ? ['summonpose','strikeapose','fastskate','jumpturn','slowskate','jumppose','fastskate'] :
				['fastskate','strikeapose','jumppose','summonpose','slowskate','fastskate','jumpturn'];
			if (!this.isRealBoss) style=this.phase===2 ? ['fastskate','jumpturn','strikeapose','slowskate'] :
				['slowskate','fastskate','strikeapose','jumppose'];
			var move=style[this.turn++%style.length];
			if (move==='summonpose') {
				var copies=ig.game.getEntitiesByType(EntityMirrormanboss).length-1;
				if (copies>=this.phase) move='strikeapose';
			}
			if (move==='jumppose') {
				this.begin(move,1.18);
				this.vel.x=this.velocityScale*(this.isRealBoss?105:69);
				this.vel.y=-192;
			} else if (move==='jumpturn') {
				this.begin(move,.72);
				this.vel.x=-this.velocityScale*54;
				this.vel.y=-122;
			} else if (move==='slowskate') {
				this.begin(move,.86);
				this.vel.x=this.velocityScale*(this.isRealBoss?88:53);
			} else if (move==='fastskate') {
				this.begin(move,1.25);
			} else if (move==='summonpose') {
				this.begin(move,1.12);
				this.currentAnim.frameTime=.066;
				this.reflectionX=this.pos.x;
				if (this.bounds && this.phase===2) {
					// The rink is wider than the viewport. Choose a portal
					// the player can see before the clone materializes.
					var screen=ig.game._rscreen.x;
					var left=Math.max(this.bounds.left+27,screen+42);
					var right=Math.min(this.bounds.right-49,screen+ig.system.width-64);
					this.reflectionX=this.pos.x<(left+right)/2 ? right : left;
				}
			} else this.begin('strikeapose',.52);
		},
		attack:function() {
			var t=this.stateTime;
			if (this.actionState==='fastskate') {
				this.warn(.39,this.flip?-6:28,20);
				if (t>.39 && t<1.09) {
					if (!this.tracing) {
						this.landingSFX.play();
						EntityBossBurst.emit('launch',this.pos.x+11,this.pos.y+22,this.effectHue,this.velocityScale);
					}
					var speed=this.isRealBoss ? (this.phase===2 ? 272 : 235) : 153;
					this.vel.x=this.velocityScale*speed*Math.min(1,(1.09-t)/.14);
					this.tracing=true;
				} else {
					if (this.tracing) this.footfall(36);
					this.vel.x=0;
					this.tracing=false;
				}
			} else if (this.actionState==='summonpose') {
				if (t>=.96) {
					var remote=this.reflectionX!==this.pos.x;
					var facing=remote ? this.reflectionX>this.pos.x : !this.flip;
					ig.game.spawnEntity(EntityMirrormanboss,this.reflectionX,this.pos.y,{
						flip:facing,isRealBoss:false,bounds:this.bounds,phase:this.phase
					});
					EntityBossBurst.emit('splinter',this.reflectionX+11,this.pos.y+14,'violet');
					this.heavySFX.play();
					this.split();
				}
			}
		},
		draw:function() {
			var c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			var p=this.isRealBoss?art.ice:art.violet,t=this.stateTime;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x+11-screen.x),ig.system.getDrawPos(this.pos.y+15-screen.y));
			c.scale(s,s);
			if (this.actionState==='summonpose') {
				var dx=round(this.reflectionX-this.pos.x),u=Math.min(1,t/.74);
				if (dx) {
					var span=Math.ceil(Math.abs(dx)/16);
					for (var i=0;i<span*u;i++) {
						var j=i/span;
						prism(c,round(j*dx),round(-5-62*Math.sin(Math.PI*j)),2,4,art.violet);
					}
				}
				var rise=round(22*u);
				art.glow(c,dx,0,44,'#ee58d5',.6*u);
				for (var side=-1;side<=1;side+=2) {
					art.line(c,dx,-rise,dx+side*rise,0,2,'#fab6ff');
					art.line(c,dx,rise,dx+side*rise,0,2,'#be77ff');
				}
				prism(c,dx,-rise-5,6,10,art.violet);
			}
			if (!this.isRealBoss) {
				art.glow(c,0,0,31,'#ef57dc',.42);
				prism(c,0,-23,4,6,art.violet);
			}
			if (this.tracing && this.actionState==='fastskate' && !EncoreFeel.reduced()) {
				c.scale(this.velocityScale,1);
				var n=Math.min(7,Math.floor((t-.39)*37));
				for (var k=0;k<n;k++) {
					var v=(t*3+k/7)%1;
					prism(c,-round(9+v*54),round(12-15*Math.sin(Math.PI*v)),2,3+k%3,p);
				}
				art.line(c,-44,14,11,14,2,p[2]);
				art.line(c,-29,13,12,13,1,p[0]);
			}
			c.restore();
			this.parent();
		},
		kill:function() {
			if (!this.isRealBoss && !this._killed && this.health<=0)
				EntityBossBurst.emit('splinter',this.pos.x+11,this.pos.y+15,'violet');
			this.parent();
		}
	});
});
