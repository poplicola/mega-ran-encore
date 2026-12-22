ig.module('game.entities.ComputerInterface')
.requires('impact.entity')
.defines(function() {
		EntityComputerInterface = ig.Entity.extend({
		activated:false,
		collides: ig.Entity.COLLIDES.NEVER,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		options: [],
		selectedItem: 0,
		size: {x: 48, y:48},
		gravityFactor:0,
		blinkCounter: 0,
		_wmScalable: true,
		_wmDrawBox: true,
		_wmBoxColor: 'rgba(128, 128, 140, 0.7)',
		displaySheet: new ig.Image('media/textbox.png'),
		init: function(x, y, settings) {
			this.parent(x,y,settings);
			// The 2012 map lists a fifth auxiliary pad that was never placed.
			if (this.name === 'EP1TeleporterControl' && this.target[4] === 'AuxTeleporter1')this.options.length=4;
			if(this.screenTitle == undefined) {
            	this.screenTitle = "MegaBase Computer System";
			}
		},
		update: function() {
			this.blinkCounter = ((this.blinkCounter+1)%40);
			this.parent();
		},
		up: function() {
        	this.selectedItem = (this.selectedItem + this.options.length-1)%this.options.length;
		},
		down: function() {
        	this.selectedItem = (this.selectedItem + 1)%this.options.length;
		},
		select: function() {
        	if(this.target && this.target[this.selectedItem])
			{
				_target = ig.game.getEntityByName(this.target[this.selectedItem]);
				if(_target && _target.triggerActivated) {
                 	_target.triggerActivated();
				}
			}
		},
		draw: function() {
			// A single screen-space panel is drawn with the HUD.
		}
	});
});
