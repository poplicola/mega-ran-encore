ig.module('game.entities.bossenemy')
.requires('impact.entity','game.entities.bossdamageflash')
.defines(function() {
	function ease(t) {
		t=Math.max(0,Math.min(1,t));
		return t*t*(3-2*t);
	}
	EntityBossenemy = ig.Entity.extend({
		type:ig.Entity.TYPE.B,
		checkAgainst:ig.Entity.TYPE.A,
		collides:ig.Entity.COLLIDES.PASSIVE,
		gravityFactor:1,
		maxVel:{x:280,y:560},
		hitSFX:new ig.Sound('media/audio/enemyHitB.*'),
		landingSFX:new ig.Sound('media/audio/ranLands.*'),
		heavySFX:new ig.Sound('media/audio/enemyHitC.*'),
		effectHue:'warm',
		health:100,
		maxHealth:100,
		xpVal:100,
		healthTile:6,
		healthColors:{green:0,yellow:1,red:2,blue:3,purple:4,gray:6},
		flip:true,
		isRealBoss:true,
		dying:false,
		hitDelay:0,
		recoil:0,
		recoilDir:1,
		shotKick:0,
		phase:1,
		turn:0,
		stateTime:0,
		attackTime:0,
		vulnerable:false,

		init:function(x,y,settings) {
			this.parent(x,y,settings);
			// Bosses and reflections spawn after the stage is sorted.
			ig.game.sortEntitiesDeferred();
			if (settings.healthbar in this.healthColors) this.healthTile=this.healthColors[settings.healthbar];
			this.anchorPoint={x:x,y:y};
			this.velocityScale=this.flip ? -1 : 1;
			this.trail=[];
			this.trailDelay=0;
			this.floor=this.bounds ? this.bounds.floor : y+this.size.y+128;
			if (this.isRealBoss) {
				this.gravityFactor=0;
				this.begin('dropfromcieling',1.05);
				this.dropDistance=Math.max(0,this.floor-this.size.y-y);
				this.vel.y=0;
				this.anims.dropfromcieling.frameTime=this.duration/this.anims.dropfromcieling.sequence.length;
				if (this.bounds) ig.game.allowInput=false;
			}
		},

		// Each attack owns a short timeline. State transitions use simulation
		// ticks so pausing during the windup never skips the dodge window.
		begin:function(state,seconds) {
			this.actionState=state;
			this.duration=seconds;
			this.stateTime=0;
			this.shots=0;
			this.vel.x=0;
			this.warning=null;
			this.tracing=false;
			this.currentAnim=this.anims[state].rewind();
			this.currentAnim.flip.x=this.flip;
		},
		facePlayer:function() {
			var p=ig.game.player;
			if (p) this.flip=p.pos.x+p.size.x/2<this.pos.x+this.size.x/2;
			this.velocityScale=this.flip ? -1 : 1;
			this.currentAnim.flip.x=this.flip;
		},
		warn:function(time,x,y) {
			var left=time-this.stateTime;
			if (left>0 && left<=.42) this.warning={x:x,y:y,left:left};
		},
		muzzle:function(y) {
			return {x:this.pos.x+(this.flip?-4:this.size.x+4), y:this.pos.y+y};
		},
		footfall:function(radius) {
			EncoreFeel.land(this,true);
			EntityBossBurst.emit('landing',this.pos.x+this.size.x/2,this.pos.y+this.size.y-1,
				this.effectHue,1,radius);
		},
		// Only swap patterns between attacks. Crossing half health mid-jump
		// must never cancel a warning the player has already seen.
		enterSecondPhase:function() {
			if (this.phase!==1 || !this.isRealBoss || this.health>this.maxHealth/2) return false;
			this.phase=2;
			this.turn=0;
			EntityBossBurst.emit('phase',this.pos.x+this.size.x/2,this.pos.y+this.size.y/2,this.effectHue);
			this.landingSFX.play();
			return true;
		},
		fireEffect:function(point) {
			EncoreFeel.muzzle(point.x,point.y,this.velocityScale,false);
			EntityBossBurst.emit('launch',point.x,point.y,this.effectHue,this.velocityScale);
			this.shotKick=.16;
		},
		update:function() {
			var dt=ig.system.tick;
			var state=this.actionState, landed=this.standing;
			this.hitDelay-=dt;
			this.recoil-=dt;
			this.shotKick-=dt;
			this.stateTime+=dt;
			this.warning=null;
			if (state==='dropfromcieling') {
				// Accelerate through the descent. Integrate the curve between
				// ticks so an intro lands at the same height at any frame rate.
				var a=Math.min(1,(this.stateTime-dt)/this.duration), b=Math.min(1,this.stateTime/this.duration);
				this.vel.y=dt>0 ? (b*b-a*a)*this.dropDistance/dt : 0;
				if (this.stateTime>=this.duration) {
					this.gravityFactor=1;
					this.begin('powerup',.86);
					this.currentAnim.frameTime=this.duration/this.currentAnim.sequence.length;
					this.footfall(this.size.y>45?74:42);
					this.landingSFX.play();
				}
			} else if (state==='powerup') {
				if (this.stateTime>=this.duration) {
					if (this.bounds) ig.game.allowInput=true;
					this.vulnerable=true;
					this.setNextAction();
				}
			} else if (this.stateTime>=this.duration) {
				this.setNextAction();
			} else {
				this.attack(dt);
			}
			this.parent();
			if (this.bounds) {
				var left=this.bounds.left, right=this.bounds.right-this.size.x;
				this.pos.x=Math.max(left,Math.min(right,this.pos.x));
			}
			if (!landed && this.standing && this.vulnerable) this.footfall(this.size.y>45?64:28);
			this.trailDelay-=dt;
			if (this.trailDelay<=0) {
				this.trailDelay=.042;
				if (this.tracing) this.trail.unshift({x:this.pos.x,y:this.pos.y,tile:this.currentAnim.tile,flip:this.flip});
				else this.trail.pop();
				if (this.trail.length>4) this.trail.pop();
			}
		},
		// A single impact drives the bent knees, the lagging shoulders and
		// the return past neutral. Sample the existing effect clock so the
		// recoil has no influence on collisions, warnings or the next attack.
		impactPose:function() {
			var flash=this.hitFlash;
			if (!flash || (flash._killed && !(this.reelTime>0)) || EncoreFeel.reduced()) return null;
			var heavy=flash.accent || flash.reflected;
			var t=this.reelTime>0 ? 1-this.reelTime/.23 : flash.age/(heavy ? .19 : .136);
			if (t>=1) return null;
			var load=ease((t+.14)/.22)*(1-ease((t-.19)/.31));
			var drive=ease((t+.04)/.25)*(1-ease((t-.32)/.35));
			var settle=ease((t-.44)/.26)*(1-ease((t-.72)/.28));
			return {
				heavy:heavy,load:load,
				kick:(drive-.29*settle)*(heavy?1:.67),
				sink:(load-.46*drive+.19*settle)*(heavy?1:.74)
			};
		},
		draw:function() {
			if (this.hidden) return;
			var ctx=ig.system.context;
			if (this.trail.length && !EncoreFeel.reduced()) {
				ctx.save();
				for (var i=this.trail.length-1;i>=0;i--) {
					var frame=this.trail[i];
					ctx.globalAlpha=.36-i*.075;
					this.animSheet.image.drawTile(frame.x-this.offset.x-ig.game._rscreen.x,
						frame.y-this.offset.y-ig.game._rscreen.y,frame.tile,this.animSheet.width,this.animSheet.height,frame.flip);
				}
				ctx.restore();
			}
			// Pivot from the feet. The shoulder leads a shot, then recoils
			// and settles while both boots remain on the same floor line.
			ctx.save();
			var hit=this.impactPose(),rim=this.rim;
			if (hit || (this.shotKick>0 && !EncoreFeel.reduced())) {
				var u=1-this.shotKick/.16,fire=0;
				if (!hit) fire=ease((u+.13)/.28)*(1-ease((u-.22)/.39))-.28*Math.sin(Math.PI*ease((u-.49)/.51));
				var lean=hit?hit.kick*this.recoilDir:-fire*this.velocityScale*.57;
				var squash=hit?hit.sink:fire*.32;
				var px=ig.system.getDrawPos(this.pos.x+this.size.x/2-ig.game._rscreen.x);
				var py=ig.system.getDrawPos(this.pos.y+this.size.y-ig.game._rscreen.y);
				ctx.translate(px,py);
				ctx.transform(1+.08*squash,0,-.25*lean,1-.2*squash,0,0);
				ctx.translate(-px,-py);
				if (hit && hit.load>.56 && rim) rim=hit.heavy?'#afffff':'#fff9bb';
			}
			if (rim) EncoreFeel.outline(this,rim,this.isRealBoss ? .91 : .79);
			this.currentAnim.alpha=this.isRealBoss ? 1 : .62;
			this.parent();
			ctx.restore();
			if (this.warning) EncoreFeel.bossCue(this);
		},
		check:function(other) {
			if (this.vulnerable && other===ig.game.player) other.collideWith(this,'x');
		},
		ignoreCollisionWith:function(other) {
			return other instanceof EntityEnemy || other instanceof EntityBossenemy ||
				(!this.vulnerable && other===ig.game.player);
		},
		collideWith:function(other,axis) {
			if (other.name!=='bustershot' || this._killed || this.dying || !this.vulnerable || this.hitDelay>0) return;
			this.hitDelay=this.isRealBoss ? .36 : .12;
			this.recoil=.14;
			this.recoilDir=other.flip?-1:1;
			(other.accent ? this.heavySFX : this.hitSFX).play();
			this.receiveDamage(other.damage || ig.game.gameState.weaponPower,other);
			// A staged knockout owns its debris and XP notice. Ordinary
			// hits and other bosses still use the standard breakup.
			if (!this._killed || !this.defeatVisual) EncoreFeel.hit(this,other);
			if (!this._killed) {
				if (this.hitFlash && !this.hitFlash._killed) this.hitFlash.kill();
				this.hitFlash=ig.game.spawnEntity(EntityBossdamageflash,this.pos.x,this.pos.y,{
					attachedBoss:this,direction:this.recoilDir,accent:other.accent,reflected:other.reflected,
					shiftX:Math.round(this.size.x/2-this.recoilDir*this.size.x*.35)-24,
					shiftY:Math.round(Math.max(8,Math.min(this.size.y*.66,other.pos.y+5-this.pos.y)))-24
				});
			}
		},
		kill:function() {
			if (this._killed) return;
			if (this.hitFlash && !this.hitFlash._killed) this.hitFlash.kill();
			this.parent();
			if (!this.isRealBoss) return;
			if (this.bounds) ig.game.allowInput=true;
			// A checkpoint reset or a player's death also calls kill(). Only
			// depletion of the real boss's HP earns a clear and opens exits.
			if (this.dying || this.health>0) return;
			if (this.defeatVisual) this.defeatVisual();
			else {
				EntityBossBurst.emit('blast',this.pos.x+this.size.x/2,this.pos.y+this.size.y/2,
					this.effectHue,1,this.size.y>45 ? 1.26 : .92);
				EntityBossBurst.emit('landing',this.pos.x+this.size.x/2,this.floor-1,this.effectHue,1,106);
			}
			var doors=ig.game.getEntitiesByType(EntityBossDoor);
			for (var i=0;i<doors.length;i++) doors[i].active=true;
			ig.game.gameState.experience+=this.xpVal;
			Encore.cleared?.(ig.game,this);
		}
	});
});
