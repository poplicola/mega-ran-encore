ig.module('game.entities.Checkpoint')
.requires('game.entities.trigger')
.defines(function() {
	EntityCheckpoint = ig.Entity.extend({
		size: {x: 16, y: 16},
		target: {},
		gravityFactor: 0,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		collides: ig.Entity.COLLIDES.NEVER,
		_wmScalable: true,
		_wmDrawBox: true,
		_wmBoxColor: 'rgba(0, 255, 255, 0.7)',
		zIndex: -100,
		init: function(x,y,settings) {
			this.parent(x,y,settings);
		},
		check: function(other) {
			const g=ig.game;
			if(other!==g.player||other._killed||g.boss||g.rush)return;
			g.respawnPosition.x=other.pos.x;
			g.respawnPosition.y=other.pos.y;
			if(!this.visited){
				this.visited=true;
				Encore.checkpoint(g,this);
			}
		}
	});
});
