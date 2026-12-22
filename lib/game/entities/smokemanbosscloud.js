ig.module('game.entities.smokemanbosscloud')
.requires('game.entities.enemy', 'game.entities.bossdamageflash')
.defines(function() 
{
		EntitySmokemanbosscloud = EntityEnemy.extend({
		name: "smokemanbosscloud",
		maxVel: {x:500, y:500},	
		accel: {x:0, y:0},
		friction: {x:0, y:0},
		collides: ig.Entity.COLLIDES.LITE,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 12, y: 10},
		offset: {x: 8, y: 9},
		zIndex: 101,
		gravityFactor:0,
		age:0,
		animSheet: new ig.AnimationSheet('media/smokemanbosscloud.png', 28, 28),
		spawner: false,
		init: function(x, y, settings) {
			this.addAnim('shortlife', 0.15, [0,1,2,3,4,5,6], true);
			this.currentAnim.flip.x = settings.flip;
			this.parent(x,y,settings);
			if (settings.lifespan == 'shortlife')
			{
				this.currentAnim=this.anims.shortlife.rewind();
				if(settings.flip == true) 
				{
					this.flip=true;
					this.anims.shortlife.flip.x=true;
				}
				this.vel.x = settings.velocityX;
				this.vel.y = settings.velocityY;
				this.collides = ig.Entity.COLLIDES.NEVER;
			}
		},
		update: function() {
			this.age+=ig.system.tick;
			this.hot=this.age>=.30 && this.age<.75;
			this.collides=this.hot ? ig.Entity.COLLIDES.LITE : ig.Entity.COLLIDES.NEVER;
			if (this.age>=1.05 || !ig.game.boss || ig.game.boss._killed ||
				this.pos.x+this.size.x<ig.game.screen.x || this.pos.x>ig.game.screen.x+ig.system.width) {
				this.kill();
				return;
			}
			this.parent();
		},
		draw:function() {
			var art=EntityBossBurst.art,c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
			var x=ig.system.getDrawPos(this.pos.x+6-screen.x),y=ig.system.getDrawPos(this.pos.y+5-screen.y);
			this.currentAnim.alpha=this.hot ? 1 : .7;
			EncoreFeel.outline(this,this.hot?'#ff9237':'#a6949a',this.hot?1:.5);
			this.parent();
			if (!this.hot) return;
			c.save();
			c.translate(x,y);
			c.scale(s,s);
			art.glow(c,0,0,16,'#ff7526',.55);
			art.disc(c,0,0,5,'#df3834');
			art.disc(c,0,-1,4,'#ff9426');
			art.disc(c,0,0,2,'#fff589');
			c.restore();
		},
		collideWith: function(other, axis) {
          	this.kill();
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
