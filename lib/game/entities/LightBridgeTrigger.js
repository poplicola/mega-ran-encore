ig.module('game.entities.LightBridgeTrigger')
.requires('impact.entity')
.defines(function() {
	EntityLightBridgeTrigger= ig.Entity.extend({
		flip:false,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		collides: ig.Entity.COLLIDES.FIXED,
		gravityFactor:0,
		size:{x:16,y:16},
		animSheet: new ig.AnimationSheet('media/LightBridgeTrigger.png', 32,16),
		init: function(x,y,settings) {
			this.addAnim('off', 1, [0]);
			this.addAnim('on', 1, [1]);
			this.parent(x,y,settings);
			if(this.flip) {
            	this.anims.on.flip.x = true;
				this.anims.off.flip.x = true;
			} else {
             	this.offset.x = 16;
			}
			// The visible switch extends 16px beyond the solid block. Catch
			// shots there before the wall behind it consumes the projectile.
			ig.game.spawnEntity(EntitySwitchFace, x+(this.flip?16:-16), y, {switchBlock:this});
		},
		toggle: function(){
			if (this.lastBurst === ig.game.burstId) return;
			this.lastBurst = ig.game.burstId;
			for (const id of Object.values(this.target||{})) {
				const bridge=ig.game.getEntityByName(id);
				if(!bridge?.triggerActivated)continue;
				bridge.triggerActivated(this);
				this.active=bridge.active;
				ig.game.selectSFX.play();
			}
		},
		update: function() {
			this.currentAnim=this.active?this.anims.on:this.anims.off;
			this.parent();
		},
		collideWith: function(other, axis) {
			if(other.name==='bustershot')this.toggle();
			this.parent(other,axis);
		}
	});
	EntitySwitchFace = ig.Entity.extend({
		size:{x:16,y:16},gravityFactor:0,checkAgainst:ig.Entity.TYPE.A,
		check: function(other){
			if(other.name==='bustershot' && !other._killed){
				this.switchBlock.toggle();
				other.burst();
			}
		}
	});
});
