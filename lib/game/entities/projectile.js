ig.module('game.entities.projectile')
.requires('impact.entity')
.defines(function() {
	EntityProjectile = ig.Entity.extend({
		name: 'bustershot',
		maxVel: {x:500, y:0},
		collides: ig.Entity.COLLIDES.LITE,
		type: ig.Entity.TYPE.A,
		checkAgainst: ig.Entity.TYPE.B,
		size: {x:7, y:11},
		offset: {x:0, y:0},
		zIndex: 99,
		gravityFactor:0,
		accent:false,
		reflected:false,
		animSheet: new ig.AnimationSheet('media/projectile.png', 36, 10),
		init: function(x,y,settings) {
			this.parent(x,y-1,settings);
			var state = ig.game.gameState;
			this.power = state.weaponPower;
			this.damage = this.power * (this.accent ? 2 : 1);
			this.origin = x;
			this.reach = state.weaponRange + (this.accent ? 36 : 0);
			this.vel.x = (this.flip ? -1 : 1) * (this.accent ? 440 : 372);
			this.offset.x = this.flip ? 0 : 29;
			var tile = this.accent || this.power>10 ? 6 : this.power>5 ? 3 : 0;
			this.addAnim('flight', .055, [tile,tile+1,tile+2,tile+1]);
			this.currentAnim.flip.x = !!this.flip;
		},
		update: function() {
			if(this.guard) Samples.sweep(this);
			var screen = ig.game.screen;
			if (this.pos.x+this.size.x < screen.x || this.pos.x > screen.x+ig.system.width ||
				Math.abs(this.pos.x-this.origin) >= this.reach) {
				this.kill();
				return;
			}
			this.parent();
		},
		draw:function() {
			if(this.sample) Samples.draw(this);
			EncoreFeel.outline(this,this.accent ? '#162562' : '#41182a',1);
			this.parent();
			if (this.reflected) EncoreFeel.reflection(this);
		},
		check: function(other) {
			// Passive skimmers and bosses would otherwise ignore LITE projectiles.
			if (!this._killed && other.collides === ig.Entity.COLLIDES.PASSIVE &&
				(other instanceof EntityEnemy || other instanceof EntityBossenemy)) {
				other.collideWith(this,'x');
				this.collideWith(other,'x');
			}
		},
		collideWith: function(other,axis) {
			this.burst();
			this.parent(other,axis);
		},
		handleMovementTrace: function(res) {
			this.parent(res);
			if(this.bounces && res.collision.x) Samples.reflect(this);
			else if (res.collision.x || res.collision.slope || res.collision.y) this.burst();
		},
		burst: function() {
			if (this._killed) return;
			EncoreFeel.impact(this.pos.x + (this.flip ? 0 : 7), this.pos.y+5, this.flip ? -1 : 1, this.accent);
			this.kill();
		}
	});
});
