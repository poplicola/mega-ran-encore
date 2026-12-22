ig.module('game.entities.MirrormanSpawnzone')
.requires('impact.entity', 'game.entities.mirrormanboss')
.defines(function() {
	EntityMirrormanSpawnzone = ig.Entity.extend({
		size: {x: 16, y: 16},
		gravityFactor: 0,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		collides: ig.Entity.COLLIDES.NEVER,
		_wmScalable: true,
		_wmDrawBox: true,
		_wmBoxColor: 'rgba(196, 0, 0, 0.2)',
		zIndex: -100,
		triggerActivated:function() {
			if (ig.game.getEntitiesByType(EntityBossenemy).some(function(b) { return b.isRealBoss; })) return;
			// The exits and floor of this level's original boss chamber.
			ig.game.spawnEntity(EntityMirrormanboss,this.pos.x,this.pos.y,{
				bounds:{left:3024,right:3440,floor:976},
				deathTarget:this.deathTarget
			});
		}
	});
});
