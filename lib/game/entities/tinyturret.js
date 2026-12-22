ig.module('game.entities.tinyturret')
.requires('game.entities.enemy','game.entities.tinyturretprojectile')
.defines(function() {
	EntityTinyturret = EntityEnemy.extend({
		collides: ig.Entity.COLLIDES.FIXED,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		gravityFactor: 0,
		health: 15,
		size: {x:14,y:11},
		offset: {x:6,y:8},
		name: 'tinyturret',
		animSheet: new ig.AnimationSheet('media/tinyturret.png',28,20),
		verticalFlip:false,
		init:function(x,y,settings) {
			this.addAnim('cycle', .17, [0,1,2,3,4,3,2,1]);
			this.addAnim('damage', .035, [0,1,0,2], true);
			this.parent(x,y,settings);
			this.cooldown = .45 + (x%29)/45;
			this.lock = 0;
			if (this.verticalFlip) this.offset.y -= 8;
			this.anims.cycle.flip.y = this.anims.damage.flip.y = !!this.verticalFlip;
		},
		update:function() {
			var p=ig.game.player, dt=ig.system.tick;
			if (this.currentAnim===this.anims.damage && this.currentAnim.loopCount) this.currentAnim=this.anims.cycle;
			if (this.lock>0) {
				this.lock -= dt;
				if (this.lock<=0) {
					ig.game.spawnEntity(EntityTinyturretprojectile,this.pos.x+5,this.pos.y+3,{
						velocityX:this.aimX*88,velocityY:this.aimY*88
					});
					this.cooldown=1.36;
				}
			} else if (p && !p.warping) {
				var dx=p.pos.x+11-this.pos.x-7, dy=p.pos.y+15-this.pos.y-5;
				this.flip = dx<0;
				if (Math.abs(dx)<166 && Math.abs(dy)<105 && this.pos.x>ig.game.screen.x-10 &&
					this.pos.x<ig.game.screen.x+ig.system.width && (this.cooldown-=dt)<=0) {
					// Quantize to the five barrel angles drawn on the original sheet.
					var vertical=this.verticalFlip ? 1 : -1;
					var angle=Math.atan2(Math.max(0,dy*vertical),Math.abs(dx));
					this.barrel=Math.round(angle*8/Math.PI);
					this.aimX=Math.cos(this.barrel*Math.PI/8)*(this.flip?-1:1);
					this.aimY=Math.sin(this.barrel*Math.PI/8)*vertical;
					this.lock=.36;
				}
			}
			this.currentAnim.flip.x=this.flip;
			this.parent();
			if (this.lock>0) this.currentAnim.tile=this.barrel;
		},
		takeShot:function(shot) {
			this.parent(shot);
			this.currentAnim=this.anims.damage.rewind();
			this.currentAnim.flip.x=this.flip;
		},
		draw:function() {
			this.parent();
			if (this.lock>0) EncoreFeel.warning(this,7+this.aimX*13,5+this.aimY*12,this.lock);
		}
	});
});
