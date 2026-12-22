ig.module('game.entities.smokemanboss')
.requires('game.entities.bossenemy', 'game.entities.smokemanbosscog', 'game.entities.smokemanbosscloud')
.defines(function() {
	var art=EntityBossBurst.art;

	EntitySmokemanboss = EntityBossenemy.extend({
		name: "smokemanboss",
		displayName: "SMOKE MAN",
		rim:'#f19e50',
		size: {x: 22, y:30},
		offset: {x:13, y:18},
		animSheet: new ig.AnimationSheet('media/smokemanboss.png', 48,48),
		portrait: new ig.Image("media/Portrait_Smoke.png"),
		init:function(x,y,settings) {
			this.addAnim('idle', 0.15, [5,5,4,5,5,5,5,4,4]);
			this.addAnim('walk', 0.15, [3,2,1,2]);
			this.addAnim('ninjajump', .09, [7,7,8,10,10,8,8,10,10,8,7,3,2,5],true);
			this.addAnim('quickshot', .09, [5,4,4,0,0,11,0,11,0,4,5],true);
			this.addAnim('runshot', .09, [3,2,1,2,0,11,0,2,3,2,1,2],true);
			this.addAnim('jumpshot', .086, [7,8,10,10,9,9,10,10,10,9,9,10,10,10,9,9,8,8,7,7],true);
			this.addAnim('summonsmoke', .091, [5,5,7,7,7,7,8,8,8,8,7,7,5],true);
			this.addAnim('dropfromcieling', .25, [8,8,8,8,8,8,8,8,9,9,9,9,10,10,10,10,10,8], true);
			this.addAnim('powerup', 0.15, [5,5,5,4,0,4,4,0,4,0,7,7,7,7,8,7,8,8,8,5], true);
			this.parent(x,y,settings);
		},
		setNextAction:function() {
			this.facePlayer();
			this.gravityFactor=1;
			this.enterSecondPhase();
			var enraged=this.phase===2;
			var order=enraged ? ['summonsmoke','ninjajump','quickshot','runshot','jumpshot','walk'] :
				['quickshot','walk','runshot','idle','jumpshot','summonsmoke','ninjajump'];
			var move=order[this.turn++%order.length];
			if (move==='summonsmoke' && this.lastMove==='summonsmoke') move=order[this.turn++%order.length];
			this.lastMove=move;
			var travel=this.velocityScale;
			if (move==='walk') {
				this.begin('walk',.62);
				this.vel.x=travel*84;
			} else if (move==='quickshot') {
				this.begin(move,enraged ? .93 : .82);
			} else if (move==='runshot') {
				this.begin(move,1.08);
				this.vel.x=travel*87;
			} else if (move==='jumpshot') {
				this.begin(move,1.72);
				this.gravityFactor=.8;
				this.vel.y=-212;
				this.vel.x=this.bounds && this.pos.x>this.bounds.left+150 ? -57 : 57;
			} else if (move==='ninjajump') {
				this.begin(move,1.22);
				this.vel.x=travel*123;
				this.vel.y=-198;
				this.tracing=true;
				EntityBossBurst.emit('wake',this.pos.x+11,this.pos.y+28,'warm',travel);
			} else this.begin(move,move==='idle' ? .44 : 1.18);
		},
		cog:function(vy) {
			var muzzle=this.muzzle(12);
			ig.game.spawnEntity(EntitySmokemanbosscog,muzzle.x-4,muzzle.y-4,{
				flip:this.flip,shiftX:0,shiftY:0,velocityX:this.velocityScale*191,velocityY:vy
			});
			this.fireEffect(muzzle);
		},
		attack:function() {
			var state=this.actionState, t=this.stateTime;
			if (state==='summonsmoke') {
				if (t>=.54 && !this.shots) {
					var speed=this.phase===2 ? 138 : 82;
					EntityBossBurst.emit('landing',this.pos.x+11,this.pos.y+29,'warm',1,78);
					this.heavySFX.play();
					for (var i=0;i<8;i++) {
						var a=i*Math.PI/7;
						ig.game.spawnEntity(EntitySmokemanbosscloud,this.pos.x+5,this.pos.y+9,{
							flip:this.flip,lifespan:'shortlife',velocityX:Math.cos(a)*speed,velocityY:-Math.sin(a)*speed
						});
					}
					this.shots++;
				}
				return;
			}
			var times=state==='jumpshot' ? [.46,.89,1.28] : state==='runshot' ? [.45] :
				state==='quickshot' ? (this.phase===2 ? [.37,.66] : [.39]) : [];
			var next=times[this.shots];
			if (next===undefined) return;
			this.warn(next,this.flip?-4:this.size.x+4,12);
			if (t>=next) {
				this.cog(state==='jumpshot' ? [136,92,14][this.shots] : 0);
				this.shots++;
			}
		},
		draw:function() {
			// The teeth of the pressure wheel point along the smoke jets.
			// Leave the center clear so hits on the boss stay legible.
			if (this.actionState==='summonsmoke' && this.stateTime<.54) {
				var c=ig.system.context,s=ig.system.scale,screen=ig.game._rscreen;
				var t=this.stateTime/.54,r=21+Math.round(t*11);
				c.save();
				c.translate(ig.system.getDrawPos(this.pos.x+11-screen.x),ig.system.getDrawPos(this.pos.y+14-screen.y));
				c.scale(s,s);
				art.glow(c,0,0,r*2,'#ff812e',.46*t);
				art.arc(c,0,0,r,r,Math.PI,Math.PI*2,3,'#621d34');
				art.arc(c,0,0,r,r,Math.PI,Math.PI*2,1,'#ffae32');
				for (var i=0;i<8;i++) {
					var angle=i*Math.PI/7,x=Math.cos(angle),y=-Math.sin(angle);
					art.line(c,x*(r-3)-2,y*(r-3)-2,x*(r+7)-2,y*(r+7)-2,5,'#8e2730');
					art.line(c,x*(r-3)-1,y*(r-3)-1,x*(r+7)-1,y*(r+7)-1,3,i<=7*t?'#fff890':'#ff7e36');
				}
				c.restore();
			}
			this.parent();
		}
	});
});
