ig.module('game.entities.ConstructionInterface')
.requires('impact.entity')
.defines(function() {
		EntityConstructionInterface = ig.Entity.extend({
		activated:false,
		selectSFX: new ig.Sound('media/audio/menuSelect.*'),
		collides: ig.Entity.COLLIDES.NEVER,
		type: ig.Entity.TYPE.B,
		checkAgainst: ig.Entity.TYPE.A,
		selectedItem: 0,
		size: {x: 48, y:48},
		zIndex:1001,
		gravityFactor:0,
		buildOpacity:0,
		readyToBuild:0,
		_wmScalable: true,
		_wmDrawBox: true,
		_wmBoxColor: 'rgba(128, 128, 140, 0.7)',
		displaySheet: new ig.Image('media/textbox.png'),
		blueprint: new ig.Image('media/Blueprint.png'),
		crate: new ig.Image('media/Crate.png'),
		init: function(x, y, settings) {
			this.parent(x,y,settings);
			if(this.screenTitle == undefined) {
            	this.screenTitle = "MegaBase\n Construction System";
			}
		},
		update: function() {
			this.readyToBuild=this.canBuild();
			this.parent();
		},
		canBuild: function(){
			return !!this.zone && this.zone.requires.every(k=>ig.game.gameState.collectables[k]);
		},
		select: function() {
			if(this.canBuild()){
				this.selectSFX.play();
				/* nuke the interface */
				this.kill();
				this.zone.construct();
				_gaq.push(["_trackEvent", "Items", "Construction Complete", this.zone.project, undefined, true]);
				for(i=0;i<this.zone.requires.length;i++){
					_gaq.push(["_trackEvent", "Items", "Use", this.zone.requires[i], undefined, true]);				
				}
			}
		},
		draw: function() {
			// A single screen-space panel is drawn with the HUD.
		}
	});
});
