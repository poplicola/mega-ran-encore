ig.module('game.entities.lasermanbossshot')
.requires('game.entities.enemy', 'game.entities.bossdamageflash')
.defines(function() 
{
		EntityLasermanbossshot = EntityEnemy.extend({
		name: "lasermanbossshot",
		maxVel: {x:500, y:500},	
		accel: {x:0, y:0},
		friction: {x:0, y:0},
		collides: ig.Entity.COLLIDES.NEVER,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 29, y: 3},
		offset: {x: 2, y: 3},
		zIndex: 101,
		gravityFactor:0,
		spawner: false,
		spawnTimer: null,
		animSheet: new ig.AnimationSheet('media/lasermanbossshot.png', 33, 9),
		init: function(x, y, settings) {
				this.spawnTimer = new ig.Timer();
				this.addAnim( 'shoot', 10, [0], true);
				this.parent(x,y,settings);
				this.currentAnim = this.anims.shoot.rewind();
				this.vel.x = settings.velocityX;
				this.vel.y = settings.velocityY;
				this.collides = ig.Entity.COLLIDES.NEVER;
		},
		update: function() {
			if (!ig.game.boss || ig.game.boss._killed || this.pos.x+29<ig.game.screen.x ||
				this.pos.x>ig.game.screen.x+ig.system.width) {
				this.kill();
				return;
			}
			var p=ig.game.player;
			if (p && this.touches(p)) p.collideWith(this,'x');
			this.parent();
		},
		draw:function() {
			var art=EntityBossBurst.art,c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x+14-screen.x),ig.system.getDrawPos(this.pos.y+1-screen.y));
			c.scale(this.vel.x<0?-s:s,s);
			art.glow(c,0,0,31,'#ff365b',.75);
			c.fillStyle='#8c1141';c.fillRect(-17,-4,33,9);
			c.fillStyle='#ff4849';c.fillRect(-20,-3,38,7);
			c.fillStyle='#ffb44e';c.fillRect(-25,-1,44,3);
			art.star(c,14,0,6,art.warm);
			c.restore();
			this.parent();
		},
		handleMovementTrace: function(res) {
          	if(res.collision.x) {
				this.kill();
			} 
			this.parent(res);
		},    
		kill: function() {
			this.parent();
		}
	});
});
