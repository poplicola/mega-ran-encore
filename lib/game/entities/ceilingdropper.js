ig.module('game.entities.ceilingdropper')
.requires('game.entities.ceilingwalker')
.defines(function() {
	EntityCeilingdropper = EntityCeilingwalker.extend({
		name: "ceilingdropper",
		vel: {x: 0, y:0},
		size: {x: 22, y:16},
		maxVel: {x:100, y:800},
		animSheet: new ig.AnimationSheet('media/CeilingWalker.png', 22,26),
		dropRange: 75,
		hitBoxes: [ { x: 22, y: 16},  
					{ x: 22, y: 16}, 
					{ x: 22, y: 19},
					{ x: 22, y: 25},
					{ x: 22, y: 24},
					{ x: 22, y: 18},
					{ x: 22, y: 17},
					{ x: 22, y: 16},
					{ x: 22, y: 16} ],
		init: function(x,y,settings) {
         	this.addAnim('idle', 0.1, [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,1,0,0,1,0,0,0,0,0,1,0,0,0]);
			this.addAnim('walk', 0.2, [0,2,3,4,5,6]);
			this.addAnim('drop', 0.2, [0]);
			this.addAnim('flash', 0.05, [7,8,7,8]);
			this.parent(x,y,settings);
		},
		update: function() {
			var p = ig.game.player;
			if (this.health <= 0) {
				if (this.currentAnim.loopCount) this.kill();
				else this.currentAnim.update();
				return;
			}
			this.size = this.hitBoxes[this.currentAnim.tile];
			if (this.actionState === 'warning') {
				this.windup -= ig.system.tick;
				if (this.windup<=0) {
					this.gravityFactor=1.32;
					this.actionState='drop';
					this.currentAnim=this.anims.drop;
					this.vel.y=60;
				}
			} else if (this.actionState!=='drop' && p && p.pos.y>this.pos.y && p.pos.y-this.pos.y<188 &&
					Math.abs(p.pos.x-this.pos.x) < Math.max(6,this.dropRange)) {
				this.actionState='warning';
				this.windup=.25;
				this.vel.x=0;
				this.currentAnim=this.anims.idle;
			}
			this.parent();
		},
		draw:function() {
			this.parent();
			if (this.actionState==='warning') EncoreFeel.warning(this,11,22,this.windup);
		},
		handleMovementTrace: function(res) {
			if (this.actionState==='drop' && this.vel.y>0 && res.collision.y) {
				this.health = 0;
				this.collides = ig.Entity.COLLIDES.NEVER;
				this.currentAnim = this.anims.flash.rewind();
				EncoreFeel.land(this,true);
			}
			this.parent(res);
		}
	});
});
