ig.module('game.entities.Elevator')
.requires('impact.entity')
.defines(function() {
		EntityElevator = ig.Entity.extend({
		
		elevatorA_SFX: new ig.Sound('media/audio/elevatorA.*'),
		elevatorB_SFX: new ig.Sound('media/audio/elevatorB.*'),
			
		maxVel: {x:0, y:100},	
		accel: {x:0, y:0},
		friction: {x:0, y:300},
		collides: ig.Entity.COLLIDES.FIXED,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		size: {x: 64, y:8},
		offset: {x: 0, y: 15},
		powered: 0,
		occupied: 0,
		gravityFactor:0,
		zIndex: 200,
		lastDir: 0,
		animSheet: new ig.AnimationSheet('media/Elevator.png', 64, 22),
		init: function(x, y, settings) {
			this.addAnim( 'idle', .15, [0]);
			this.currentAnim=this.anims.idle;
			this.parent(x,y,settings);
		},
		update: function() {         
			this.parent();
			var player=ig.game.player;
			if (ig.game.track?.[0]==='MegaBase' && player) {
				var dx=Math.abs(player.pos.x+player.size.x/2-this.pos.x-32);
				var feet=player.pos.y+player.size.y;
				if (dx>45) {this.ride=false;this.atWarp=false;this.requestUntil=0}
				if (dx<44 && ig.input.pressed('up')) this.requestUntil=ig.Timer.time+.28;
				// Park at the landing. If the player returns on a different floor,
				// recall the empty car before they walk into the shaft.
				if (!this.occupied && player.standing && dx>44 && dx<180) {
					var floor=[1328,1568,1808,2048,2272].find(y=>Math.abs(y-feet)<22);
					if(floor)this.pos.y=floor;
				}
				this.occupied=0;
				this.powered=0;
				return;
			}
			// Continue can start below the shaft extension trigger. Put the
			// car on the saved landing so its normal door switch is pressed.
			if(this.name==='BacktrackElevator2' && this.maxY<1632 &&
				ig.game.splits?.['816,1552'] && player?.pos.y>=1550) {
				this.pos.y=this.preferredY=this.maxY=1632;
			}
			// After respawning, the rider can update after the lift. Exact
			// foot contact fails touches(), but the car is still occupied.
			const aboard=player && this.occupied &&
				player.pos.x+player.size.x>this.pos.x && player.pos.x<this.pos.x+this.size.x &&
				Math.abs(player.pos.y+player.size.y-this.pos.y)<3;
			if(aboard)this.showDirections();
			this.occupied = 0;
			this.powered=0;
			if(player && !aboard && !this.touches(player) && this.preferredY) {
            	if(this.pos.y < this.preferredY) {
					this.pos.y +=1;
				} else if (this.pos.y > this.preferredY) {
                 	this.pos.y = this.preferredY;
				}
			}
		},
		showDirections: function() {
			const smoke=this.name==='BacktrackElevator2';
			const left=this.name==='BacktrackElevator1';
			ig.game.liftHint=this.pos.y>=this.maxY-2 ?
				(smoke?'←   CONTINUE     /     HOLD ↑ TO GO BACK':'HOLD ↑ TO RIDE UP') :
				this.pos.y<=this.minY+2 ?
				(left?'←   EXIT     /     HOLD ↓ TO RETURN':'HOLD ↓ TO RETURN     /     EXIT   →') :
				'HOLD ↑ OR ↓ TO RIDE';
		},
		collideWith: function(other, axis) {
        	if(other == ig.game.player && axis == 'y' && other.pos.y<this.pos.y) {
				this.occupied = 1;
				if(ig.input.pressed('up') || ig.input.pressed('down')) {
					this.elevatorA_SFX.play();
				}
				var hub=ig.game.track?.[0]==='MegaBase';
				var up=ig.input.state('up'),down=ig.input.state('down');
				if (hub) {
					if(this.requestUntil>ig.Timer.time)up=true;
					this.requestUntil=0;
					if (down) {this.ride=false;up=false}
					if (!up) this.atWarp=false;
					if (up && this.pos.y>1568 && !down && !this.atWarp) this.ride=true;
					if (this.ride && this.pos.y<=1568) {
						this.ride=false;
						this.atWarp=up;
					}
					up=(up||this.ride)&&!this.atWarp;
					const y=this.pos.y;
					ig.game.liftHint=
						y>2220?'↑   RIDE TO WARP':
						y>=2034?'←   HOLD FOR BOOKS     /     ↑   WARP':
						y>=1794?'↑   WARP     /     HOLD FOR BUILD   →':
						y>1570?'↑   WARP     /     ↓   DESCEND':
						y>1550?'←   EXIT FOR WARP':
						'↓   HOLD TO DESCEND';
				} else this.showDirections();
				if (up||down) {
					if (!this.nextSound || ig.Timer.time>=this.nextSound) {
						this.elevatorB_SFX.volume=.45;
						this.elevatorB_SFX.play();
						this.nextSound=ig.Timer.time+1.43;
					}
				}
				if(up) {
					if (this.pos.y <= this.minY) {
						this.pos.y = this.minY;
						return this.parent(other, axis);
					}
					this.pos.y -=2;
					ig.game.player.pos.y-=2;
					this.powered = 1;
					this.lastDir = -1;
				} else if(down) {
					if(this.pos.y >= this.maxY) {
						this.pos.y = this.maxY;
						return this.parent(other, axis);
					}
					this.pos.y +=2;
					ig.game.player.pos.y+=2;
					this.powered = 1;
					this.lastDir = 1;
				} else {
					this.elevatorB_SFX.stop();
					this.nextSound=0;
					localstop = Math.floor(this.pos.y/16)*16;
					localdistance = (this.pos.y) - localstop;
					ig.show("stop", localstop);
					ig.show("dist", localdistance);
					if(localdistance > 4) {
                    	this.pos.y += this.lastDir*2;
						ig.game.player.pos.y += this.lastDir*2;
						this.powered = 1;
					} else {
                 	  	this.pos.y = localstop;
					  	ig.game.player.pos.y = localstop - ig.game.player.size.y;
					  	this.lastDir = 0;
					}
				}
			}
			return this.parent(other, axis);
		},
		triggerActivated: function(trigger) {
        	/* This function is called when the player enters a trigger zone linked to this elevator. */
			if(!this.powered) {
				/*distance = this.pos.y - (trigger.pos.y + trigger.size.y);

				if(distance < 5 && distance > 2) {
					this.pos.y -= 2;
					ig.game.player.pos.y -= 2;
				} else if (distance > -5 && distance < -2) {
					this.pos.y += 2;
					ig.game.player.pos.y += 2;
				} else if(Math.abs(distance) <= 2) {
				   this.pos.y = trigger.pos.y + trigger.size.y;	
				   ig.game.player.pos.y = this.pos.y - ig.game.player.size.y;
				}*/
			   //ig.player.pos.y = Math.floor(this.pos.y-ig.player.size.y);
			}
		}
	});
});
