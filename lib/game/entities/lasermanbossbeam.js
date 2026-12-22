ig.module('game.entities.lasermanbossbeam')
.requires('game.entities.enemy', 'game.entities.bossdamageflash')
.defines(function() 
{
		EntityLasermanbossbeam = EntityEnemy.extend({
		name: "lasermanbossbeam",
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
		actionTimer: null,
		isMoving: false,
		upward: true,
		beamSFX:new ig.Sound('media/audio/fireballD.*'),
		animSheet: new ig.AnimationSheet('media/lasermanbossbeam.png', 18, 31),
		init: function(x, y, settings) {
				this.actionTimer = new ig.Timer();
				this.actionTimer.set(0.5);
				this.addAnim( 'shoot', 10, [0], true);
				this.parent(x,y,settings);
				this.currentAnim = this.anims.shoot.rewind();
				if (settings.column) {
					this.size={x:14,y:164};
					this.age=0;
					while (this.size.y>16 && ig.game.collisionMap.getTile(x+7,this.pos.y)) {
						this.pos.y++;
						this.size.y--;
					}
					return;
				}
				this.vel.x = settings.velocityX;
				this.vel.y = settings.velocityY;
				this.upward = settings.upward;
				this.collides = ig.Entity.COLLIDES.NEVER;
		},
		update: function() {

			if (this.column) {
				this.age+=ig.system.tick;
				if (this.age>.9 || !ig.game.boss || ig.game.boss._killed) {
					this.kill();
					return;
				}
				if (!this.fired && this.age>=.56) {
					this.fired=true;
					this.beamSFX.play();
					EntityBossBurst.emit('landing',this.pos.x+7,this.pos.y+this.size.y-1,'warm',1,51);
				}
				var p=ig.game.player;
				if (this.age>=.56 && this.age<.79 && p && this.touches(p)) p.collideWith(this,'x');
				return;
			}
			if (this.actionTimer.delta() >= 0)
			{
				if (this.upward)
					this.vel.y -= 255;
				else
					this.vel.y += 255;
				this.isMoving = true;
			}
			
			if (this.actionTimer.delta() >= 0.5)
				this.kill();
			
			/* since we are set to COLLISION.NEVER manually test for collision with player */
			if (ig.game.getEntityByName('megaran') != undefined)
			{
				if (!ig.game.getEntityByName('megaran').invincible)
					if (ig.game.getEntityByName('megaran').touches(this))
						ig.game.getEntityByName('megaran').collideWith(this, 'x');
			}
			/* kill ourself if we are more than 1 screen away from the current viewfield */
        	if(this.pos.y < ig.game.screen.y - ig.system.height)
				this.kill();
			else if(this.pos.y > (ig.game.screen.y + 2 * ig.system.height))
			   this.kill();
			this.parent();
		},
		draw:function() {
			if (!this.column) return this.parent();
			var ctx=ig.system.context, s=ig.system.scale;
			var x=Math.round(this.pos.x-ig.game._rscreen.x), y=Math.round(this.pos.y-ig.game._rscreen.y);
			var h=this.size.y,art=EntityBossBurst.art,round=Math.round;
			ctx.save();
			ctx.translate((x+7)*s,y*s);
			ctx.scale(s,s);
			if (this.age<.56) {
				var u=this.age/.56;
				var r=round(6+16*(1-u));
				ctx.fillStyle='rgba(244,51,85,.22)';ctx.fillRect(-7,0,14,h);
				ctx.fillStyle='#ff515d';
				for (var j=0;j<h-5;j+=8) ctx.fillRect(-1,j,2,4);
				for (var side=-1;side<=1;side+=2) {
					var at=side*r;
					ctx.fillStyle='#ff695e';ctx.fillRect(at-2,h-9,4,9);
					ctx.fillStyle='#fff6ab';ctx.fillRect(at-1,h-8,2,7);
					art.line(ctx,at,0,side*6,11,2,'#ffdd88');
				}
				art.arc(ctx,0,h-3,r,5,0,Math.PI*2,2,'#ff5647');
				art.arc(ctx,0,h-3,r,5,0,Math.PI*2,1,'#fff7bc');
				art.glow(ctx,0,4,27,'#ff354b',.8);
				art.star(ctx,0,6,round(5+u*7),art.warm);
				if (!EncoreFeel.reduced()) {
					var d=round((h-34)*u*u)+12;
					for (var i=0;i<2;i++,d+=10) {
						art.line(ctx,-5,d,0,d+5,3,'#ea4450');
						art.line(ctx,0,d+5,5,d,3,'#ea4450');
						art.line(ctx,-5,d,0,d+5,1,'#fff5c2');
						art.line(ctx,0,d+5,5,d,1,'#fff5c2');
					}
				}
			} else {
				ctx.globalAlpha=this.age<.79?1:Math.max(0,(.9-this.age)/.11);
				art.glow(ctx,0,h-7,58,'#ff6a26',.86);
				art.glow(ctx,0,6,53,'#ff426b',.73);
				ctx.fillStyle='rgba(245,57,82,.31)';ctx.fillRect(-15,0,30,h);
				ctx.fillStyle='#e83563';ctx.fillRect(-10,0,20,h);
				ctx.fillStyle='#ffb339';ctx.fillRect(-8,0,16,h);
				ctx.fillStyle='#fffcca';ctx.fillRect(-5,0,10,h);
				ctx.fillStyle='#fff';ctx.fillRect(-2,0,4,h);
				art.star(ctx,0,3,13,art.warm);
				art.star(ctx,0,h-5,14,art.warm);
				if (!EncoreFeel.reduced()) for (var k=0;k<10;k++) {
					var v=(k*.11+this.age*4)%1;
					var a=(k%2===0?1:-1)*round(11+7*v);
					ctx.fillStyle=k%3?'#ffb61d':'#fff29b';
					ctx.fillRect(a,round((h-15)*v),2,7);
				}
			}
			ctx.restore();
			if (this.age<.56) EncoreFeel.warning(this,7,h-10,.56-this.age);
		},
		collideWith: function(other, axis) {
          	//this.kill();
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
