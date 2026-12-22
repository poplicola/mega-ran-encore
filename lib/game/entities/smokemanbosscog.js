ig.module('game.entities.smokemanbosscog')
.requires('game.entities.enemy', 'game.entities.bossdamageflash')
.defines(function() 
{
		EntitySmokemanbosscog = EntityEnemy.extend({
		name: "smokemanbosscog",
		maxVel: {x:500, y:500},	
		accel: {x:0, y:0},
		friction: {x:0, y:0},
		collides: ig.Entity.COLLIDES.PASSIVE,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 8, y: 8},
		offset: {x: 3, y: 3},
		zIndex: 99,
		gravityFactor:0,
		health:1,
		xpVal:0,
		spawner:false,
		animSheet: new ig.AnimationSheet('media/smokemanbosscog.png', 14, 14),
		init: function(x, y, settings) {
			this.addAnim('shoot',.045,[0,1,2,1]);
			this.currentAnim.flip.x = settings.flip;
			this.parent(x,y,settings);
			this.currentAnim=this.anims.shoot.rewind();
			if(settings.flip == true) {
				this.flip=true;
				this.anims.shoot.flip.x=true;
			}
			this.vel.x = settings.velocityX;
			this.vel.y = settings.velocityY;
			this.pos.x += settings.shiftX;
			this.pos.y += settings.shiftY;
		},
		update: function() {
			if (!ig.game.boss || ig.game.boss._killed || this.pos.x<ig.game.screen.x ||
				this.pos.x>ig.game.screen.x+ig.system.width) {
				this.kill();
				return;
			}
			this.parent();
		},
		draw:function() {
			var art=EntityBossBurst.art,c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			c.save();
			c.translate(ig.system.getDrawPos(this.pos.x+4-screen.x),ig.system.getDrawPos(this.pos.y+4-screen.y));
			c.scale(s,s);
			art.glow(c,0,0,25,'#ff5f29',.55);
			if (!EncoreFeel.reduced()) for (var i=-1;i<=1;i++) {
				var f=.102-.05*Math.abs(i),dy=i*4;
				art.line(c,-this.vel.x*f,dy-this.vel.y*f,0,dy,2,'#c24238');
				art.line(c,-this.vel.x*f*.58,dy-this.vel.y*f*.58,0,dy,1,'#ffdb4b');
			}
			c.restore();
			EncoreFeel.outline(this,'#fff6ba',1);
			this.parent();
		},
		collideWith: function(other, axis) {
			if(!(other instanceof EntityProjectile)){
			   	this.kill();
			}
			this.parent(other, axis);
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
