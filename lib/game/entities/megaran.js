ig.module('game.entities.megaran')
.requires('impact.entity', "game.entities.projectile", "game.entities.enemy", "game.entities.object", "game.entities.PickupCrate","game.entities.PickupBlueprint","game.entities.PickupBook","game.entities.PickupHealth")
.defines(function() {
		EntityMegaran = ig.Entity.extend({

		deathSFX: new ig.Sound('media/audio/death.*'),
		damageSFX: new ig.Sound('media/audio/damageTaken.*'),
		jumpSFX: new ig.Sound('media/audio/ranSingleJump.*'),
		doubleJumpSFX: new ig.Sound('media/audio/ranDoubleJump.*'),
		ranLandsSFX: new ig.Sound('media/audio/ranLands.*'),

		startPosition: null,
		zIndex:120,
		name: "megaran",
		maxVel: {x:124, y:800},
		accel: {x:0, y:0},
		friction: {x:1560, y:0},
		jumpBuffer: 0,
		grace: 0,
		canCutJump: false,
		fireDelay: 0,
		fireBuffer: 0,
		firePose: 0,
		fireCount: 0,
		hurtTime: 0,
		hurtTint: 0,
		stepTime: 0,
		dashTime: 0,
		dropTime: 0,
		dropShock: 0,
		dashCooldown: 0,
		parryGuard: 0,
		airDashUsed: false,
		dashTrail: [],
		trailDelay: 0,
		dashSFX: new ig.Sound('media/audio/ranDoubleJump.*'),
		accelGround: 1800,
		accelAir:1050,
		jump:232,
		jumpCount:0,
		flip:false,
		warping:1,
		collides: ig.Entity.COLLIDES.ACTIVE,
		type: ig.Entity.TYPE.A,
		checkAgainst: ig.Entity.TYPE.B,
		size: {x: 22, y:30},
		offset: {x: 2, y: 10},
		offsetLeft: {x: 9, y: 10},
		offsetRight: {x: 2, y: 10},
		health: 100,
		animSheet: new ig.AnimationSheet('media/Random.png', 32, 40),
		portrait: new ig.Image("media/Portrait_Ran.png"),
		invincible: true,
		invincibleDelaySpawn: 4.0,
		invincibleDelayNormal: 1.0,
		invincibleTimer: null,
		shootTimer: undefined,
		saveTimer: undefined,
		init: function(x, y, settings) {
			RanPoses.extend(this.animSheet);
			for(let tile=20;tile<60;tile++)this.addAnim('pose'+tile,.1,[tile]);
			this.addAnim( 'run', 0.092, [6,7,8,7]);
			this.addAnim( 'idle', 0.1, [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,3,3,3,3,3,3,3,3,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]);
			this.addAnim( 'jump', 0.2, [9]);
			this.addAnim( 'rise', .1, [7]);
			this.addAnim( 'risefire', .1, [12]);
			this.addAnim( 'fall', .1, [6]);
			this.addAnim( 'fallfire', .1, [11]);
			this.addAnim( 'land', .1, [8]);
			this.addAnim( 'landfire', .1, [13]);
			this.addAnim( 'warp', .1, [0], true);
			this.addAnim( 'standfire', .05, [5,10,10], true);
			this.addAnim( 'runfire', 0.092, [11,12,13,12]);
			this.addAnim( 'jumpfire', .05, [14,14,14], true);
			this.addAnim( 'warpout', .05, [2,1,0], true);
			this.addAnim( 'warpin', .05, [0,1,2,3], true);
			this.addAnim( 'damage', 0.05, [16,15,16,15,15,15], true);
			this.currentAnim=this.anims.warp;
			this.vel.y=800;
			this.startPosition = {x:x,y:y};
			this.last_action_jump = false;
			this.invincibleTimer = new ig.Timer();
			this.makeInvincible(this.invincibleDelaySpawn);
			this.parent(x,y,settings);
			ig.game.megaran = this;
			EncoreFeel.reset();
			if(ig.game && ig.game.gameState && ig.game.gameState.maxHealth) {
				this.health = ig.game.gameState.maxHealth;
			}

		},
		fire: function() {
			if (this._killed || this.warping || this.hurtTime > 0 || this.fireDelay > 0)
				return;
			if (this.fireDelay < -.35) this.fireCount = 0;
			var index = this.fireCount++ % 4, accent = index === 3;
			var game = ig.game, dir = this.flip ? -1 : 1;
			var x = this.pos.x + (this.flip ? -5 : 22);
			var y = this.pos.y + (this.standing ? 10 : 6);
			var onBeat = Encore.beatShot?.(game,this);
			if (Duet.accent(game)||onBeat) { accent = true; index = 3; }
			var shot=game.spawnEntity(EntityProjectile, x, y, {flip:this.flip, accent:accent});
			Samples.play(game,this,shot);
			[game.fireballA,game.fireballB,game.fireballC,game.fireballD][index].play();
			EncoreFeel.muzzle(x+(this.flip ? 0 : 5),y+3,dir,accent);
			this.fireDelay = .15;
			this.fireBuffer = 0;
			this.firePose = .155;
			if (this.fireCount===1) this.anims.standfire.rewind();
		},
		warpin: function() {
			//TODO: Position the sprite at the top of the current screen
			this.warping = 1;
			this.currentAnim = this.anims.warp;
			this.vel.y = 800;
		},
		warpin_complete: function() {
			this.warping=0;
			EncoreFeel.land(this,true);
			this.currentAnim = this.anims.idle.rewind();
		},
		warpout: function() {
			this.warping = 2;
			this.currentAnim = this.anims.warpout.rewind();
			this.gravityFactor = 0;
		},
		warpout_complete: function() {
			this.warping=0;
		},
		getItem: function(item) {
			if(item instanceof EntityPickupBook && ig.game.gameState.books.some(b=>b.name===item.name))return;
			var label = item instanceof EntityPickupOneUp ? '1 UP' : item instanceof EntityPickupHealth ?
				'+' + Math.min(item.value, ig.game.gameState.maxHealth - this.health) + ' HP' : item.name;
			EncoreFeel.pickup(item,item instanceof EntityPickupBook?'BOOK':label === '+0 HP' ? null : label);
			if(item instanceof EntityPickupOneUp)
			{
				ig.game.gameState.lives++;
				ig.game.powerUp.play();
			} else if (item instanceof EntityPickupHealth)
			{
				ig.game.player.health = Math.min(ig.game.player.health + item.value, ig.game.gameState.maxHealth);
				ig.game.powerUp.play();
			} else if (item instanceof EntityPickupBlueprint)
			{
				ig.game.gameState.collectables["blueprint:"+item.name] = {type:"blueprint", name:item.name};
				ig.game.gameItem.play();

			} else if (item instanceof EntityPickupCrate){
				ig.game.gameState.collectables["material:"+item.name] = {type:"material", name:item.name};
				ig.game.gameItem.play();
			}
			else if (item instanceof EntityPickupBook)
			{
				ig.game.gameState.collectables[item.storage_name()]={type:'book',name:item.name};
				ig.game.newBook=ig.Timer.time;
				if(ig.game.gameState.findBook===item.name)ig.game.gameState.findBook=null;
				ig.game.gameState.books.push({type:"book", name:item.name, bonus:item.bonus, value:item.value, image:item.style, read:0});
				ig.game.store.save(ig.game.gameState);
				ig.game.gameItem.play();
			}
		},
		// Down + Dash spends the air dash. A clean stomp gives it back.
		beginDrop:function() {
			this.airDashUsed=true;
			this.canCutJump=false;
			this.dropTime=.43;
			this.dashCooldown=.48;
			this.grace=this.jumpBuffer=this.fireBuffer=0;
			this.vel.x=Math.max(-68,Math.min(68,this.vel.x*.5));
			this.accel.x=this.vel.y=this.friction.x=0;
			this.gravityFactor=0;
			this.dashSFX.play();
		},
		landDrop:function(target) {
			var g=ig.game;
			this.dropTime=0;
			this.gravityFactor=1.18;
			this.dropShock=.24;
			this.dropPoint={x:this.pos.x+11,y:this.pos.y+29};
			EncoreFeel.land(this,true);
			this.ranLandsSFX.play();
			if(!target){
				this.vel.y=0;
				this.landTime=.1;
				return;
			}
			var boss=target instanceof EntityBossenemy;
			var shot={name:'bustershot',flip:this.flip,accent:true,pos:this.dropPoint,vel:{x:0,y:430},
				damage:g.gameState.weaponPower*(boss?2:4)};
			if(boss)target.collideWith(shot,'y');
			else target.takeShot(shot);
			EncoreFeel.heavy(target,this.flip?-1:1);
			this.dashCooldown=.08;
			this.airDashUsed=this.standing=false;
			this.parryGuard=.21;
			this.vel.y=-this.jump*1.02;
			this.currentAnim=this.anims.rise;
			this.jumpCount=1;
			this.last_action_jump=true;
		},
		findDropTarget:function() {
			const feet=this.pos.y+this.size.y,head=this.last.y+this.size.y;
			let top=Infinity,found=null;
			for(const e of ig.game.entities){
				if(e._killed||e.health<=0||e.pos.x>this.pos.x+this.size.x+4||e.pos.x+e.size.x<this.pos.x-4)continue;
				if(!e.wordPad&&!(e instanceof EntityEnemy&&e.spawner&&e.collides)&&
					!(e instanceof EntityBossenemy&&e.vulnerable&&!e.hidden&&!e.dying&&e.hitDelay<=0))continue;
				if(e.pos.y>=head-9&&e.pos.y<=feet+3&&e.pos.y<top){
					top=e.pos.y;found=e;
				}
			}
			return found;
		},
		startDash:function() {
			if (ig.input.state('left') || ig.input.state('right')) this.flip=!!ig.input.state('left');
			this.airDashUsed=!this.standing;
			this.dashTime=.15;
			// In Rhyme Lab, commit a dash all the way to the chosen deck.
			if(ig.game.rhyme){
				const gap=Math.abs(this.pos.x+11-(this.flip?55:265));
				this.dashTime=Math.max(.15,(gap-15)/324);
			}
			this.dashCooldown=.44;
			this.parryTime=.105;
			this.dashHits={};
			this.dashSFX.play();
			this.trailDelay=0;
			EncoreFeel.dash(this);
		},
		stepDash:function() {
			this.maxVel.x=324;
			this.accel.x=this.friction.x=0;
			this.vel.x=(this.flip?-1:1)*this.maxVel.x;
			this.vel.y=0;
			this.gravityFactor=this.standing?1:0;
			this.currentAnim=this.dashTime>.117?this.anims.pose27:this.anims.pose28;
			this.currentAnim.flip.x=this.flip;
			this.offset=this.flip?this.offsetLeft:this.offsetRight;
			if (this.trailDelay<=0) {
				this.dashTrail.unshift({x:this.pos.x-this.offset.x,y:this.pos.y-this.offset.y,flip:this.flip});
				if (this.dashTrail.length>4) this.dashTrail.pop();
				this.trailDelay=.026;
			}
		},
		dashContact:function() {
			var game=ig.game, left=this.pos.x-5,right=this.pos.x+this.size.x+5;
			for (var i=0;i<game.entities.length;i++) {
				var e=game.entities[i];
				if (!(e instanceof EntityEnemy) || e._killed || this.dashHits[e.id] ||
					e.pos.x>right || e.pos.x+e.size.x<left || e.pos.y>this.pos.y+30 || e.pos.y+e.size.y<this.pos.y) continue;
				if (this.parryTime>0 && (e instanceof EntityTinyturretprojectile || e instanceof EntityMissile ||
					e instanceof EntitySmokemanbosscog || e instanceof EntityLasermanbossshot)) {
					e.kill();
					game.spawnEntity(EntityProjectile,this.pos.x+(this.flip?-6:22),this.pos.y+9,
						{flip:this.flip,accent:true,reflected:true});
					EncoreFeel.parry(this.pos.x+11,this.pos.y+11);
					game.powerUp.play();
					this.airDashUsed=false;
					this.dashCooldown=.17;
					this.parryGuard=.32;
					this.parryTime=0;
				} else if (e.spawner && e.collides && e.health>0) {
					this.dashHits[e.id]=true;
					e.takeShot({flip:this.flip,accent:true,damage:game.gameState.weaponPower*2});
					EncoreFeel.impact(e.pos.x+e.size.x/2,e.pos.y+e.size.y/2,this.flip?-1:1,true);
				}
			}
		},
		control: function(dt) {
			var move = (ig.input.state('right') ? 1 : 0) - (ig.input.state('left') ? 1 : 0);
			this.wallDelay=(this.wallDelay||0)-dt;
			this.wallGrace=(this.wallGrace||0)-dt;
			if(this.wallDelay>0)move=0;
			if (move) {
				if (this.vel.x * move < 0) {
					if (this.standing){ EncoreFeel.land(this,false);this.turnTime=.095; }
					this.vel.x = 0;
				}
				this.flip = move < 0;
			}
			this.accel.x = move * (this.standing ? this.accelGround : this.accelAir);
			this.friction.x = this.wallDelay>0?0:this.standing ? 1560 : 1020;

			// Track late takeoffs separately from the book's second jump.
			if (this.standing) {
				if (this.last_action_jump) {
					this.ranLandsSFX.play();
					this.landTime = .108;
					EncoreFeel.land(this,true);
					this.last_action_jump = false;
				}
				this.grace = .1;
				this.jumpCount = 0;this.wallSpent=false;this.wallGrace=0;
				this.airDashUsed = false;
				this.canCutJump = false;
			} else {
				this.grace -= dt;
				if (this.vel.y > 70) this.last_action_jump = true;
			}

			var air = this.grace <= 0 && !this.standing;
			const learn=!ig.game.mixtape&&!ig.game.rush&&ig.game.track?.[0]!=='AfterHours';
			const kick=learn&&air&&ig.game.gameState.has_wall_buster&&this.wallGrace>0&&!this.wallSpent;
			if (this.jumpBuffer > 0 && (kick||!air||((learn||ig.game.mixtape)&&ig.game.gameState.has_double_jump&&this.jumpCount < 2))) {
				if(kick){
					this.flip=this.wallSide>0;
					this.vel.x=-this.wallSide*124;
					this.accel.x=this.friction.x=0;
					this.wallDelay=.11;this.wallSpent=true;this.airDashUsed=false;
					EncoreFeel.impact(this.pos.x+(this.flip?22:0),this.pos.y+18,-this.wallSide,true);
				}
				(air ? this.doubleJumpSFX : this.jumpSFX).play();
				EncoreFeel.jump(this,air);
				this.grace = this.jumpBuffer = 0;
				this.jumpCount = kick?Math.max(1,this.jumpCount):air?2:1;
				this.vel.y = -this.jump;
				this.standing = false;
				this.last_action_jump = this.canCutJump = true;
			} else if (this.canCutJump && !ig.input.state('jump') && this.vel.y < 0) {
				// Cut once, independent of refresh rate.
				this.vel.y *= .49;
				this.canCutJump = false;
			}
			if (!ig.input.state('fire')) this.usingTerminal = false;
			if (this.fireBuffer>0 || ig.input.state('fire')) {
				if (!this.usingTerminal && ig.game.entities.some(function(entity) {
					return entity.activated && (entity instanceof EntityComputerInterface || entity instanceof EntityConstructionInterface);
				})) this.usingTerminal = true;
				if (this.usingTerminal) this.fireBuffer = 0;
				else if (ig.game.allowFire !== false) this.fire();
			}
			if (this.standing && Math.abs(this.vel.x)>80) {
				this.stepTime -= dt;
				if (this.stepTime<=0) {
					EncoreFeel.step(this);
					this.stepTime = .184;
				}
			}
		},
		update: function() {
			var dt = ig.system.tick, active = ig.game.allowInput && !this.warping;
			this.hurtTint-=dt;
			this.parryGuard-=dt;
			this.dropShock-=dt;
			if(!active||this.hurtTime>0)this.dropTime=0;
			if (this.strikePause>0) {
				this.strikePause-=dt;
				return;
			}
			this.landTime = (this.landTime || 0) - dt;
			this.turnTime = (this.turnTime || 0) - dt;
			this.fireDelay -= dt;
			this.firePose -= dt;
			this.fireBuffer = active && ig.input.pressed('fire') ? .115 : this.fireBuffer - dt;
			this.jumpBuffer = active && ig.input.pressed('jump') ? .125 : this.jumpBuffer - dt;
			this.hurtTime -= dt;
			this.dashTime -= dt;
			this.dashCooldown -= dt;
			this.parryTime = (this.parryTime || 0)-dt;
			this.trailDelay -= dt;
			if (!active) this.dashTime=0;
			if (this.dashTime<=0) {
				if (this.maxVel.x>124) {
					this.maxVel.x=124;
					this.vel.x=Math.max(-124,Math.min(124,this.vel.x));
				}
				if (this.dashTrail.length && this.trailDelay<=0) {
					this.dashTrail.pop();
					this.trailDelay=.032;
				}
			}
			if (this.hurtTime > 0) {
				this.friction.x=0;
				this.parent();
				return;
			}
			this.collides = ig.Entity.COLLIDES.ACTIVE;
			if(this.warping == 0) {
				if (active && ig.input.pressed('dash') && this.dashCooldown<=0 && (!this.airDashUsed || this.standing)) {
					if(!this.standing&&ig.input.state('down')&&(!ig.game.mixtape||ig.game.rhyme)&&ig.game.track[0]!=='AfterHours')this.beginDrop();
					else this.startDash();
				}
				if(this.dropTime>0) {
					this.dropTime=Math.max(0,this.dropTime-dt);
					this.vel.y=this.dropTime>.365?0:438;
					this.currentAnim=this.dropTime>.365?this.anims.pose22:this.anims.pose29;
					this.currentAnim.flip.x=this.flip;
					this.offset=this.flip?this.offsetLeft:this.offsetRight;
					this.parent();
					const target=this.vel.y>=0&&this.dropTime<=.365?this.findDropTarget():null;
					if(target||this.standing)this.landDrop(target);
					else if(!this.dropTime)this.gravityFactor=1.46;
					return;
				}
				if (this.dashTime>0) {
					this.stepDash();
					this.parent();
					this.dashContact();
					return;
				}
				if (active) this.control(dt);
				else {
					this.vel.x = this.accel.x = 0;
					this.fireBuffer = this.jumpBuffer = 0;
				}
				this.gravityFactor = this.vel.y > 0 ? 1.46 : 1.18;
				var firing = this.firePose > 0;
				if (!this.standing) {
					const v=this.vel.y;
					const pose=v<-192?20:v<-86?21:v<32?22:v<146?23:24;
					this.currentAnim=this.anims['pose'+(pose+(firing?10:0))];
				}
				else if (this.landTime>0) this.currentAnim=this.anims['pose'+((this.landTime>.058?25:26)+(firing?10:0))];
				else if(this.turnTime>0&&!ig.game.originalArt)this.currentAnim=this.anims['pose'+((this.turnTime>.05?48:49)+(firing?10:0))];
				else if (Math.abs(this.vel.x)>5 && Math.abs(this.pos.x-this.last.x)>.08){
					this.stride=((this.stride||0)+Math.min(5,Math.abs(this.pos.x-this.last.x)))%40;
					this.currentAnim = ig.game.originalArt ? (firing ? this.anims.runfire : this.anims.run)
						: this.anims['pose'+((firing?50:40)+Math.floor(this.stride/5))];
				}
				else this.currentAnim = firing ? this.anims.standfire : this.anims.idle;
				this.currentAnim.flip.x = this.flip;
				this.offset = this.flip ? this.offsetLeft : this.offsetRight;
			} else if(this.warping == 1) {
				if(this.standing)
				{
					if(this.currentAnim == this.anims.warp)
					{
						this.currentAnim = this.anims.warpin.rewind();
					} else if (this.currentAnim == this.anims.warpin && this.currentAnim.loopCount)
					{
						this.warpin_complete();
					}
				}
			} else if(this.warping == 2) {
				if(this.currentAnim == this.anims.warpout && this.currentAnim.loopCount)
				{
					this.currentAnim = this.anims.warp;
					this.vel.y = -800;
				} else if (this.currentAnim == this.anims.warp && this.pos.y < 0) {
					this.warpout_complete();
				}
			}
			if (this.invincibleTimer.delta() >= 0) {
				this.invincible = false;
				this.currentAnim.alpha = 1;
			}
			this.parent();
		},
		// Ankle-high steps shouldn't interrupt a run or the end of a dash.
		// Trace all three segments so low ceilings and taller walls still block.
		tryStep: function(wall) {
			var map=ig.game.collisionMap, w=this.size.x, h=this.size.y;
			var feet=this.pos.y+h, tile=map.tilesize;
			var lift=feet-(Math.ceil(feet/tile)-1)*tile;
			if (!(lift>0 && lift<=16.001)) return wall;
			var raised=map.trace(this.pos.x,this.pos.y,0,-lift,w,h);
			if (raised.collision.y || raised.collision.slope) return wall;
			var across=map.trace(raised.pos.x,raised.pos.y,this.vel.x*ig.system.tick,0,w,h);
			if (across.collision.x || across.collision.slope) return wall;
			var floor=map.trace(across.pos.x,across.pos.y,0,.125,w,h);
			var rise=this.pos.y-floor.pos.y;
			if (!floor.collision.y || rise<=0 || rise>16.001) return wall;
			this.vel.y=1; // Impact marks a landing only with downward velocity.
			EncoreFeel.step(this);
			return floor;
		},
		stopAtWall: function() {
			this.dashTrail.length=0;
			this.dashTime=0;
			this.maxVel.x=124;
			if (this.standing && this.hurtTime<=0 && !this.warping) {
				this.currentAnim=this.firePose>0 ? this.anims.standfire : this.anims.idle;
				this.currentAnim.flip.x=this.flip;
			}
		},
		handleMovementTrace: function(res) {
			if(this.warping == 2 || (this.warping == 1 && this.pos.y < 32)) {
				//We're warping, so we want to skip all of the collision checking
				this.pos.x += this.vel.x * ig.system.tick;
				this.pos.y += this.vel.y * ig.system.tick;
			} else {
				if (res.collision.x && this.hurtTime<=0 && !this.warping &&
					(this.dashTime>0 || (this.standing && this.accel.x))) res=this.tryStep(res);
				if(res.collision.x&&!this.warping&&this.hurtTime<=0&&this.vel.x){
					this.wallGrace=.11;this.wallSide=Math.sign(this.vel.x);
				}
				// Impact treats tiles outside the map as air. Keep jumps and
				// dashes below the top edge, leaving warp transitions alone.
				if(!this.warping && res.pos.y<0){
					res.pos.y=0;
					res.collision.y=true;
					this.vel.y=Math.max(0,this.vel.y);
				}
				this.parent(res);
				var boss=ig.game.boss;
				if (boss && boss.bounds && !boss._killed) {
					// Don't let dash or knockback send the camera out the entrance.
					var bounded=Math.max(boss.bounds.left,Math.min(boss.bounds.right-this.size.x,this.pos.x));
					if (bounded!==this.pos.x) this.vel.x=0;
					this.pos.x=bounded;
				}
				if (!this.vel.x && (res.collision.x || this.dashTime>0)) this.stopAtWall();
			}
		},
		// Practice uses the same hitboxes and parry windows, but each
		// bar can lose its clean mark only once. No knockback or HP loss.
		practiceContact: function(other) {
			var g=ig.game, r=g.practice, s=g.cadence;
			if (!r || !(other instanceof EntityEnemy || other instanceof EntityBossenemy)) return false;
			if (s && r.beat && Cadence.protectedTurn(s)) return true;
			if (s && s.bar>=0 && s.bar<6 && !r.touched[s.bar] && !other._killed &&
				g.allowInput && !this.warping && this.dashTime<=0 && this.parryGuard<=0) {
				r.touched[s.bar]=true;
				r.contactUntil=ig.Timer.time+.36;
			}
			return true;
		},
		ignoreCollisionWith: function(other) {
			if(ig.game.practice && this.practiceContact(other))return true;
			// During recovery the player can slip past a foe, even in a corner.
			return (this.invincible || this.dashTime>0 || this.parryGuard>0) &&
				(other instanceof EntityEnemy || other instanceof EntityBossenemy);
		},
		collideWith: function(other, axis) {
			// Beams and the extended glove call collideWith directly.
			if(ig.game.practice && this.practiceContact(other))return;
			// Doors and timed blocks resolve after the map trace.
			if (this.dashTime>0 && axis==='x' && !this.vel.x && other.collides===ig.Entity.COLLIDES.FIXED) this.stopAtWall();
			if (!this.invincible && this.dashTime<=0 && this.parryGuard<=0 && !this._killed && !this.warping && ig.game.allowInput) {
				var hazard = other instanceof EntityEnemy || other instanceof EntityBossenemy;
				if (other instanceof EntityObject) {
					var dx=this.vel.x-other.vel.x, dy=this.vel.y-other.vel.y;
					if (dx*dx+dy*dy>=150*150) {
						other.kill();
						hazard = true;
					}
				}
				if (hazard) {
					if(Duet.block(ig.game,this))return;
					this.damageSFX.play();
					this.makeInvincible(this.invincibleDelayNormal);
					this.receiveDamage(10, other);
					if (this._killed) return;
					EncoreFeel.hurt(this);
					this.currentAnim = this.anims.damage.rewind();
					this.currentAnim.flip.x = this.flip;
					this.hurtTime = .155;
					this.hurtTint = .1;
					this.firePose = this.fireBuffer = this.jumpBuffer = this.grace = 0;
					this.canCutJump = false;
					this.accel.x = this.accel.y = 0;
					this.vel.y = -65;
					this.vel.x = other.pos.x + other.size.x/2 < this.pos.x + 11 ? 86 : -86;
				}
			}
			this.parent(other,axis);
		},
		draw: function() {
			if(this.dropTime>0||this.dropShock>0)EncoreFeel.drop(this);
			var boss=ig.game.boss;
			var close=boss && !boss.hidden && Math.abs(this.pos.x-boss.pos.x)<54 &&
				Math.abs(this.pos.y-boss.pos.y)<boss.size.y+16;
			var recovering=this.invincible && this.invincibleTimer.target===this.invincibleDelayNormal;
			if (recovering && !this.warping && !EncoreFeel.reduced() && EncoreFeel.knockback(this)) return;
			if (this.hurtTime>0) EncoreFeel.outline(this,'#ff5d54',1);
			else if (this.parryGuard>0) EncoreFeel.outline(this,'#52ffae',1);
			else if (close) EncoreFeel.outline(this,'#8dfffb',1);
			else if (recovering) EncoreFeel.outline(this,'#fff1ad',.8);
			else if (ig.game.encoreZone && !this.warping && !ig.game.originalArt)
				EncoreFeel.outline(this,'#fff6c9',this.standing?.56:.77);
			if (this.dashTime>0 || this.dashTrail.length) EncoreFeel.dashTrail(this);
			var blink=recovering && this.hurtTime<=0 && !EncoreFeel.reduced() && Math.floor(ig.Timer.time*12)%2;
			this.currentAnim.alpha=blink ? .79 : 1;
			this.parent();
			if (this.hurtTint>0 && !EncoreFeel.reduced()) EncoreFeel.coral(this);
		},
		makeInvincible: function(time) {
			this.invincible = true;
			this.invincibleTimer.set(time);
		},
		onDeath: function() {
			_gaq.push(["_trackEvent", "Game Events", "Player Dies", undefined, undefined, true]);
			ig.game.gameState.deaths ++;
			ig.game.gameState.lives --;
			/* Is there a boss out there? */

			bosses = ig.game.getEntitiesByType(EntityBossenemy);
			for(i=0;i<bosses.length;i++)
			{
				bosses[i].dying=true;
				bosses[i].kill();
			}
			/* Check what needs to be reset */
			for (const entity of ig.game.entities) {
				if (!entity.reset) continue;
				ig.merge(entity, entity.orig_settings);
				if (typeof entity.resetfunc === 'function') entity.resetfunc();
			}
			if (ig.game.gameState.lives < 0) {
				ig.game.gameOver();
			} else {
				ig.game.spawnEntity(EntityMegaran, ig.game.respawnPosition.x, ig.game.respawnPosition.y);
			}
		},
		kill: function(){
			if (this._killed) return;
			EncoreFeel.hurt(this);
			this.deathSFX.play();
			this.parent();
			ig.game.spawnEntity(EntityDeathExplosion, this.pos.x, this.pos.y, {callBack:this.onDeath});
			//ig.game.spawnEntity(EntityMegaran,this.startPosition.x, this.startPosition.y);
		},
	});

	EntityDeathExplosion = ig.Entity.extend({
		lifetime: 1,
		callBack: null,
		particles: 25,
		init: function(x,y,settings) {
			this.parent(x,y,settings);
			for(var i=0; i<this.particles;i++)
				ig.game.spawnEntity(EntityDeathExplosionParticle, x, y, {colorOffset: settings.colorOffset ? settings.colorOffset:0});
			this.idleTimer = new ig.Timer();
		},
		update: function() {
			if(this.idleTimer.delta() > this.lifetime) {
				this.kill();
				if(this.callBack)
					this.callBack();
					return;
			}
		}
	});

	EntityDeathExplosionParticle = ig.Entity.extend({
		size: {x:2, y:2},
		maxVel: {x:160, y:200},
		lifetime: 2,
		fadetime: 1,
		bounciness: 0,
		vel: {x:100, y:30},
		collides: ig.Entity.COLLIDES.LITE,
		colorOffset: 0,
		totalColors: 7,
		animSheet: new ig.AnimationSheet('media/explode.png', 2, 2),
		init: function(x, y, settings) {
			this.parent(x, y, settings);
			var frameID = Math.round(Math.random()*this.totalColors) + (this.colorOffset * (this.totalColors+1));
			this.addAnim('idle',0.2,[frameID]);
			this.vel.x = (Math.random() * 2 - 1) * this.vel.x;
			this.vel.y = (Math.random() * 2 - 1) * this.vel.y;
			this.idleTimer = new ig.Timer();
		},
		update: function() {
			if(this.idleTimer.delta() > this.lifetime) {
				this.kill();
				return;
			}
			this.currentAnim.alpha = this.idleTimer.delta().map(
				this.lifetime - this.fadetime, this.lifetime,
				1, 0
			);
			this.parent();
		}
	});
});
