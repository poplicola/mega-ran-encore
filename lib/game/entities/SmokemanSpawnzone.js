ig.module('game.entities.SmokemanSpawnzone')
.requires('impact.entity', 'game.entities.smokemanboss')
.defines(function() {
	EntitySmokemanSpawnzone = ig.Entity.extend({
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
			ig.game.spawnEntity(EntitySmokemanboss,this.pos.x,this.pos.y,{
				bounds:{left:656,right:944,floor:1872},
				deathTarget:this.deathTarget
			});
		}
	});
});
