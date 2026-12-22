ig.module('game.entities.enemy')
.requires('impact.entity', 'game.entities.PickupHealth', 'game.entities.PickupOneUp')
.defines(function() {
	EntityEnemy = ig.Entity.extend({
		
		enemyHitA: new ig.Sound('media/audio/enemyHitA.*'),
		enemyHitB: new ig.Sound('media/audio/enemyHitB.*'),
		enemyHitC: new ig.Sound('media/audio/enemyHitC.*'),
		
		flip:false,
		type: ig.Entity.TYPE.NONE,
		checkAgainst: ig.Entity.TYPE.A,
		collides: ig.Entity.COLLIDES.ACTIVE,
		vel: {x: 0, y:0},
		size: {x: 21, y:18},
		offset: {x: 0, y: 0},

		health: 20,
		xpVal: 2,
		spawner: true,
		update: function() {
			if (this.anims.flash && this.currentAnim === this.anims.flash &&
				this.currentAnim.loopCount && this.anims.idle) {
				this.currentAnim = this.anims.idle;
			}
			this.parent();
		},
		draw: function() {
			// Move the art for six frames, keeping the collision body on its path.
			var age = ig.Timer.time - this.struckAt;
			if (!(age >= 0 && age < .11) || EncoreFeel.reduced()) return this.parent();
			var c = ig.system.context;
			var kick = Math.sin((age/.11)*Math.PI);
			c.save();
			c.translate(ig.system.getDrawPos(5*kick*this.struckDir), ig.system.getDrawPos(-2*kick));
			this.parent();
			c.restore();
		},
		collideWith: function(other,axis) {
			if (!this._killed && other.name === 'bustershot') {
				this.takeShot(other);
			}
			this.parent(other,axis);
		},
		takeShot: function(shot) {
			var hits = [this.enemyHitA,this.enemyHitB,this.enemyHitC];
			hits[Math.floor(Math.random()*hits.length)].play();
			if (this.currentAnim !== this.anims.flash && this.currentAnim) this.preHitTile = this.currentAnim.tile;
			if (this.anims.flash) {
				this.struckAt = ig.Timer.time;
				this.struckDir = (shot.vel ? shot.vel.x < 0 : shot.flip) ? -1 : 1;
				this.currentAnim = this.anims.flash.rewind();
				this.currentAnim.flip.x = this.flip;
			}
			this.receiveDamage(shot.damage || ig.game.gameState.weaponPower,shot);
			if (this.health <= 0) ig.game.gameState.experience += this.xpVal;
			EncoreFeel.hit(this,shot);
		},
		kill: function() {
			if (this._killed) return;
			if(this.spawner && this.health <= 0){
				var itemSpawn = Math.floor(Math.random()*100);
				if(itemSpawn > 20) {
					/* No spawn */
				} else if (itemSpawn > 5) {
					ig.game.spawnEntity(EntityPickupHealth, this.pos.x, this.pos.y);
				} else if (itemSpawn > .1) {
					ig.game.spawnEntity(EntityPickupHealth, this.pos.x, this.pos.y, {value: 30});
				} else
				{	
					ig.game.spawnEntity(EntityPickupOneUp, this.pos.x, this.pos.y);
				}
			}
			if(this.deathTarget != undefined)
			{
				for(var t in this.deathTarget){
						var activator = ig.game.getEntityByName(this.deathTarget[t]);
						if(activator && activator.triggerActivated) 
						{
							activator.triggerActivated(this);
						}
				}
			}
			this.parent();
		}
	});
});
