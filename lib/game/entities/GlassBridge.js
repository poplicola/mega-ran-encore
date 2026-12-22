ig.module('game.entities.GlassBridge')
.requires('impact.entity')
.defines(function() {
		EntityGlassBridge = ig.Entity.extend({
		collides: ig.Entity.COLLIDES.NEVER,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 48, y:16},
		health: [],
		numBlocks: 0,
		gravityFactor:0,
		_wmScalable: true,
		_wmDrawBox: true,
		_wmBoxColor: 'rgba(128, 128, 140, 0.7)',
		hitTimer: null,
		displaySheet: new ig.Image('media/GlassBridge.png'),
		init: function(x, y, settings) {
			this.parent(x,y,settings);
			if(this.size.x < 48)
				this.size.x = 48;
            this.numBlocks = this.size.x/16 - 2;
			this.blockStart = this.pos.x + 16;
			this.hitTimer = new ig.Timer();
			for(var i=0;i<this.numBlocks;i++) {
            	this.health[i] = 3;
			}
		},
		update: function() {
			/* Check if the player is above a cell of this bridge */
			this.collides = ig.Entity.COLLIDES.FIXED;
			
			if(ig.game.player) {
				if(ig.game.player.pos.y+ig.game.player.size.y > this.pos.y+2)
				{ 
					this.collides = ig.Entity.COLLIDES.NEVER;
				} else {
					var tile = this.underFoot(ig.game.player);
					if(tile >= 0 && tile < this.numBlocks) {
						/* Okay, they're over the bridge */
						if(this.health[tile] < 1)
							this.collides = ig.Entity.COLLIDES.NEVER;
					}
				}
				
			}
			this.parent();
		},
		underFoot: function(player) {
			return Math.floor((player.pos.x + player.size.x/2 - this.blockStart)/16);
		},
		draw: function() {
			const x = this.pos.x - ig.game._rscreen.x, y = this.pos.y - ig.game._rscreen.y;
			this.displaySheet.drawTile(x, y, 0, 16);
			for(let i=0; i<this.numBlocks; i++) {
				if(this.health[i]>0)
					this.displaySheet.drawTile(x+(i+1)*16, y, 2*this.health[i]+(i ? 1 : 0), 16);
			}
			this.displaySheet.drawTile(x+(this.numBlocks+1)*16, y, 1, 16);
		},
		collideWith: function(other, axis) {
        	if(axis == 'y' && other == ig.game.player) {
				var tile = this.underFoot(ig.game.player);
				if(tile < 0 || tile >= this.numBlocks) return;
				if(this.hitTimer.tick() > .25 || tile != this.lastTile) {
					this.health[tile]=this.health[tile]-1;
				}
				this.lastTile = tile;
			}
		}
	});
});
