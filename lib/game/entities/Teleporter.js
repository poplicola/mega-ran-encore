ig.module('game.entities.Teleporter')
.requires(
	'impact.entity'
)
.defines(function() {
		EntityTeleporter = ig.Entity.extend({
			
		warpSFX: new ig.Sound('media/audio/teleporterActivated.*'),
			
		active:false,
		maxVel: {x:0, y:100},	
		accel: {x:0, y:0},
		friction: {x:0, y:0},
		collides: ig.Entity.COLLIDES.FIXED,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 45, y:18},
		offset: {x: 0, y: 46},
		gravityFactor:0,
		zIndex:200,
		delay:1000,
		animSheet: new ig.AnimationSheet('media/Teleporter.png', 45, 64),
		init: function(x, y, settings) {
			this.delay = 1;
			this.addAnim( 'idle', .3, [1,2,3,1,3,2,2,5,3,1,3,2,4,1,2,2,5,4,2,3,1,3,4,3,5,2,1,3,4,4,3,1,3,1,3,2,2,4,5,4,3,2,1,1,3,1,4,3,1,3,5]);
			this.addAnim( 'dead', 1, [0]);
			if(typeof settings.destination === 'undefined')
				this.currentAnim = this.anims.dead;
			else
				this.currentAnim=this.anims.idle;
			this.currentAnim.gotoRandomFrame();
			this.parent(x,y,settings);
		},
		update: function() {
			// A return hold must be continuous, on this pad only.
			if (!this.occupied || !ig.input.state('up')) this.returnSince = null;
			this.occupied = false;
			if(this.currentAnim.loopCount > 0)
				this.currentAnim.gotoRandomFrame();
			if(this.active) {
             	this.currentAnim = this.anims.idle;
			}	
			else
			{
				this.currentAnim = this.anims.dead;
			}
			this.parent();
		},
		collideWith: function(other, axis) {
			var game = ig.game;
			if (other === game.player && axis === 'y' && this.active &&
				game.fader.isFinished && !other.warping && game.allowInput) {
				this.occupied = true;
				var use = ig.input.pressed('up');
				var label = this.actionText;
				if (this.entryPad) {
					// Spawn is directly over the exit. Ignore a held outbound
					// input and require a new press after the fade is complete.
					if (use) this.returnSince = ig.Timer.time;
					var progress = this.returnSince == null ? 0 :
						Math.min(1, (ig.Timer.time - this.returnSince) / 0.65);
					use = progress >= 1;
					label = 'HOLD FOR MEGABASE';
					if (game.introTime > 0 && this.returnSince == null) label = null;
					game.returnProgress = progress;
				}
				game.actionText = label;
				game.actionTextPos = {x: this.pos.x+this.size.x/2, y: this.pos.y};
				if (use && game.levels[this.destination]) {
					this.warpSFX.play();
					ig.music.fadeOut(this.delay);
					game.fader = new ig.ScreenFader({
						fade:'in', callback:game._doneLoading,
						context:{direction:'in', destination:this.destination}
					});
				}
			}
			return this.parent(other, axis);
		},
		triggerActivated: function() {
        	this.active=!this.active;
			for(t in this.target) {
				activator = ig.game.getEntityByName(this.target[t]);
				if(activator && activator.triggerActivated) 
				{
					activator.triggerActivated(this);
				}
			}
		},
		draw: function() {
			this.parent();
		}
	});
});
