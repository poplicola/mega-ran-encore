ig.module('game.entities.LasermanSpawnzone')
.requires('impact.entity', 'game.entities.lasermanboss')
.defines(function() {
	EntityLasermanSpawnzone = ig.Entity.extend({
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
			ig.game.spawnEntity(EntityLasermanboss,this.pos.x,this.pos.y,{
				bounds:{left:5104,right:5392,floor:1408},
				deathTarget:this.deathTarget
			});
		}
	});
});
