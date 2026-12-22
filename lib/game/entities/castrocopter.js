ig.module('game.entities.castrocopter')
.requires('game.entities.flyer')
.defines(function() {
	EntityCastrocopter = EntityFlyer.extend({
		name: 'castrocopter',
		health: 20,
		vel: {x:50,y:0},
		size: {x:21,y:18},
		offset: {x:5,y:9},
		xpVal: 4,
		animSheet: new ig.AnimationSheet('media/CastroCopter.png',36,36),
		init: function(x,y,settings) {
			this.addAnim('idle', .032, [0,1,2,3,2,1]);
			this.addAnim('flash', .033, [3,2,1]);
			this.parent(x,y,settings);
			this.phase = x*.036;
			this.cooldown = .25;
			this.swoop = 0;
		},
		update: function() {
			var p=ig.game.player, dt=ig.system.tick;
			this.phase += dt*3.6;
			this.cooldown -= dt;
			var dx=p ? p.pos.x-this.pos.x : 999, dy=p ? p.pos.y-this.pos.y : 999;
			// Commit to the player's old lane. Sidestepping or jumping then beats the dive.
			if (this.cooldown<=0 && p && !p.warping && Math.abs(dx)<151 && Math.abs(dy)<66) {
				this.cooldown = 3.35;
				this.swoop = 1.28;
				this.lane = Math.max(this.anchorPoint.y+9,Math.min(this.anchorPoint.y+35,p.pos.y+6));
				this.flip = dx>0;
			}
			this.swoop -= dt;
			var warning = this.swoop>.91;
			var target = this.anchorPoint.y + Math.sin(this.phase)*5;
			this.travelVelocity = 48;
			if (warning) {
				target = this.anchorPoint.y-6;
				this.travelVelocity = 0;
			} else if (this.swoop>0) {
				target = this.lane;
				this.travelVelocity = 98;
			}
			this.vel.y = Math.max(-62,Math.min(62,(target-this.pos.y)*5));
			// Arrest the dive first. An approaching drone otherwise absorbs
			// almost all of the shot's kick in its forward motion.
			if (this.recoil>0) {
				this.travelVelocity=0;
				this.vel.y=0;
			}
			this.parent();
			this.currentAnim.flip.x = this.flip;
			if (this.recoil>0) {
				var t=Math.min(dt,this.recoil), push=70+this.recoil*940;
				this.recoil-=dt;
				var res=ig.game.collisionMap.trace(this.pos.x,this.pos.y,this.recoilDir*t*push,-t*30,this.size.x,this.size.y);
				this.pos=res.pos;
			}
		},
		takeShot:function(shot) {
			this.recoil=.108;
			this.recoilDir=shot.flip?-1:1;
			this.parent(shot);
		},
		draw: function() {
			EncoreFeel.outline(this,this.currentAnim===this.anims.flash?'#ff743d':'#ffdc83',.82);
			// This flyer physically recoils. A second, cosmetic offset would
			// separate its sprite from the trail and the hit silhouette.
			ig.Entity.prototype.draw.call(this);
			if (this.recoil>.076) EncoreFeel.flash(this);
			if (this.swoop>.91) EncoreFeel.warning(this,10,-6,this.swoop-.91);
		}
	});
});
