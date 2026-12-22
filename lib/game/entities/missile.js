ig.module('game.entities.missile')
.requires('game.entities.enemy','game.entities.missileexplosion')
.defines(function() {
	EntityMissile=EntityEnemy.extend({
		name:'missile',
		collides:ig.Entity.COLLIDES.NEVER,
		type:ig.Entity.TYPE.B,
		checkAgainst:ig.Entity.TYPE.A,
		size:{x:8,y:8},
		offset:{x:6,y:6},
		maxVel:{x:228,y:165},
		zIndex:101,
		spawner:false,
		gravityFactor:0,
		animSheet:new ig.AnimationSheet('media/missile.png',20,20),
		init:function(x,y,settings) {
			this.addAnim('fly',.12,[0,1,0,7]);
			this.parent(x,y,settings);
			this.dir=this.flip ? -1 : 1;
			this.vel.x=this.dir*(this.shotType==='swarm' ? 113 : 67);
			this.vel.y=this.vertical||0;
			this.age=0;
		},
		update:function() {
			var dt=ig.system.tick, p=ig.game.player;
			this.age+=dt;
			if (!p || this.age>3.15 || Math.abs(this.pos.x-p.pos.x)>355) {
				this.kill();
				return;
			}
			if (this.shotType==='swarm') {
				this.vel.x+=this.dir*dt*88;
				this.vel.y=(this.vertical||0)+Math.sin(this.age*11)*14;
			} else if (this.age<1.33) {
				// Steer briefly, then commit. Acceleration is measured per second.
				var a=this.angleTo(p), blend=Math.min(1,dt*4.5);
				this.vel.x+=(Math.cos(a)*108-this.vel.x)*blend;
				this.vel.y+=(Math.sin(a)*108-this.vel.y)*blend;
			}
			this.currentAnim.flip.x=this.vel.x>0;
			this.parent();
		},
		check:function(other) {
			if (this._killed) return;
			if (other instanceof EntityProjectile) {
				// A returned missile can clear a volley on its path back.
				if (!other.reflected) other.burst();
				this.explode();
			} else if (other instanceof EntityMegaran && other.dashTime<=0) {
				other.collideWith(this,'x');
				this.explode();
			}
		},
		handleMovementTrace:function(res) {
			this.parent(res);
			if (res.collision.x || res.collision.y) this.explode();
		},
		explode:function() {
			if (this._killed) return;
			ig.game.spawnEntity(EntityMissileexplosion,this.pos.x+2,this.pos.y+2);
			this.kill();
		},
		draw:function() {
			EncoreFeel.outline(this,'#fff2ae',.94);
			this.parent();
		}
	});
});
