ig.module('game.entities.missileexplosion')
.requires('impact.entity')
.defines(function() {
	EntityMissileexplosion=ig.Entity.extend({
		offset:{x:7,y:7},
		zIndex:101,
		gravityFactor:0,
		animSheet:new ig.AnimationSheet('media/missileexplosion.png',18,18),
		init:function(x,y,settings) {
			this.parent(x,y,settings);
			ig.game.sortEntitiesDeferred();
			this.addAnim('explode',.045,[1,2,3,4,3,2,0],true);
		},
		update:function() {
			this.currentAnim.update();
			if (this.currentAnim.loopCount) this.kill();
		}
	});
});
