ig.module(
	'game.main'
)
.requires(
	'impact.game',
	'impact.font',
	'game.entities.projectile',
	'game.levels.MirrorMan',
	'game.levels.LaserMan',
	'game.levels.Base',
	'game.levels.smoke_level2',
	'game.levels.Sandbox',
	'plugins.impact-splash-loader',
	'game.levels.ShadowArena',
	'game.levels.AfterHours',
	'plugins.screen-fader'
)
.defines(function(){

MyGame = ig.Game.extend({

	gameItem: new ig.Sound('media/audio/gameItem.*'),
	powerUp: new ig.Sound('media/audio/powerUp.*'),
	selectSFX: new ig.Sound('media/audio/menuSelect.*'),
	kick: new ig.Sound('media/audio/kick.*'),
	rim: new ig.Sound('media/audio/rim.*'),
	fireballA: new ig.Sound('media/audio/fireballA.*'),
	fireballB: new ig.Sound('media/audio/fireballB.*'),
	fireballC: new ig.Sound('media/audio/fireballC.*'),
	fireballD: new ig.Sound('media/audio/fireballD.*'),

	burstId:0,
	autoSort:false,
	cameraStop:false,
	gravity:400,
	font: new ig.Font( 'media/04b03.font.png' ),
	greenfont: new ig.Font( 'media/04b03.font.green.png' ),
	redfont: new ig.Font( 'media/04b03.font.red.png' ),
	player: undefined,
	boss: undefined,
	lifebar: undefined,
	paused: false,
	fader: undefined,
	levelup: {
		displayed: false,
		selections: ["Attack Power", "Attack Range", "Health", "Beat Heal"],
		selected: 0,
		healthIncrement: 10,
		healIncrement: 3,
		attackIncrement: 2,
		rangeIncrement: 16
	},
	library: {
		currentBook: -1,
		reading_panel_width: 11,
		reading_panel_height: 14
	},
	actionText: undefined,
	actionTextPos: {x:0, y:0},
	hudImage: new ig.Image( 'media/textbox.png'),
	lifeImage: new ig.Image( 'media/Healthbar.png'),
	blastImage: new ig.Image('media/projectile.png'),
	libraryImage: new ig.Image('media/library.png'),
	megaRanAnim: new ig.AnimationSheet('media/Random.png', 32, 40),
	bookImage: new ig.Image('media/Books.png'),
	levels: {},
	allowInput: true,
	allowFire: true,
	state: 0x0,
	xpLevels: [0, 100, 250, 500, 1000, 1500, 2000, 3000, 5000, 8000, 15000, 25000, 50000],
	respawnPosition: {x:0,y:0},
	cameraFlipped: false,
	gameState: undefined,
	saveTimer: undefined,
	store: undefined,
	done_loading: false,
	defaultGameState: {
		key: 'state',
    	lives: 3,
		level: 1,
		maxHealth: 100,
		experience: 0,
		deaths: 0,
		weaponPower: 5,
		weaponRange: 160,
		beatHeal: 5,
		books: [],
		collectables: {},
		constructions: {},
		statPoints: 0,
		has_double_jump: 0,
		has_wall_buster: 0,
		smokeman_defeated: 0,
		mirrorman_defeated: 0,
		laserman_defeated: 0
	},
	hudLayout: [[1,1,3,1,1,1,1,3,1,1,1,1,1,1,1,3,1,1,1,1],
				[5,5,7,5,5,5,5,7,5,5,5,5,5,5,5,7,5,5,5,5]],
	init: function() {
		Encore.restore(this);
		this.megaran_idle = new ig.Animation(this.megaRanAnim, 0.1, [3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,4,4,3,3,3,3,3,3,3,3,4,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3,3]);
		this.megaran_idle.flip.x = true;

		this.fader = new ig.ScreenFader({fade: 'out', callback: this._doneLoading, context: { direction: 'out', music: undefined}});
		// Initialize your game here; bind keys etc.
		ig.input.bind(ig.KEY.SPACE, 'jump');
		ig.input.bind(ig.KEY.CTRL, 'jump');
		ig.input.bind(ig.KEY.ENTER, 'fire');
		ig.input.bind(ig.KEY.ALT, 'fire');
		ig.input.bind(ig.KEY.UP_ARROW, 'up');
		ig.input.bind(ig.KEY.DOWN_ARROW, 'down');
		ig.input.bind(ig.KEY.LEFT_ARROW, 'left');
		ig.input.bind(ig.KEY.RIGHT_ARROW, 'right');
		ig.input.bind(ig.KEY.A, 'left');
		ig.input.bind(ig.KEY.D, 'right');
		ig.input.bind(ig.KEY.W, 'up');
		ig.input.bind(ig.KEY.S, 'down');
		ig.input.bind(ig.KEY.L, 'levelup');
		ig.input.bind(ig.KEY.B, 'books');
		ig.input.bind(ig.KEY.P, "pause");
		ig.input.bind(ig.KEY.SHIFT, 'dash');
		ig.input.bind(ig.KEY.C, 'dash');
		ig.input.bind(ig.KEY.V, 'art');
		this.levels["SmokeMan"] = LevelSmoke_level2;
		this.levels["MegaBase"] = LevelBase;
		this.levels["MirrorMan"] = LevelMirrorMan;
		this.levels["LaserMan"] = LevelLaserMan;
		this.levels["Sandbox"] = LevelSandbox;
		this.levels["ShadowArena"] = LevelShadowArena;
		if(window.LevelAfterHours)this.levels.AfterHours=LevelAfterHours;
		Encore.start(this);
		this.saveTimer = new ig.Timer(5);

	},
	loadLevel: function(level) {
		this.parent(Campaign.prepare(this,level));
		Encore.entered(this, level);
	},
	update: function() {

		// Pause the game
		if(this.done_loading){
			if(ig.input.pressed('reset')) {
				this.gameState = this.defaultGameState;
			}
			if(this.saveTimer.delta() > 0)
			{
				this.store.save(this.gameState);
				this.saveTimer.reset();
				ig.mark('save');
			}


			if(this.gameState.experience >= this.xpLevels[this.gameState.level]){
				this.gameState.experience = this.gameState.experience-this.xpLevels[this.gameState.level];
				this.gameState.statPoints++;
				this.gameState.level++;

			}

			if (Encore.overlayInput(this)) return;
			if (ig.input.pressed('art')) EncoreWorld.switchArt(this);
			if (!this.school && !this.practice && this.player && !this.displayLibrary && !this.rush && this.track[0]!=='AfterHours' && !this.clearAt && ig.input.pressed('levelup')) {
				this.levelup.displayed = !this.levelup.displayed;
				if(!this.levelup.displayed){ig.Timer.timeScale=1;return}
			}
			if (this.displayLibrary || this.levelup.displayed) ig.Timer.timeScale=0;
			if (this.displayLibrary) {
				const total=Shelf.count(this);
				if(ig.input.pressed('up')) {
					this.library.currentBook = (this.library.currentBook+total)%(total+1);
				} else if (ig.input.pressed('down')){
					this.library.currentBook = (this.library.currentBook+1)%(total+1);
				} else if (ig.input.pressed('fire')) {
					this.selectSFX.play();
					if(this.player)this.player.usingTerminal=true;
					if(this.library.currentBook === total) {
						this.displayLibrary = 0;
						ig.Timer.timeScale=1;
						return;
					}

					const book = this.gameState.books[this.library.currentBook];
					if(!book){Shelf.mark(this);return}
					if(!book.read) {
						_gaq.push(["_trackEvent", "Items", "Read Book", book.name, undefined, true]);
						if(book.bonus == "health") {
							this.gameState.maxHealth += book.value;
							if (this.player) this.player.health += book.value;
						} else if (book.bonus == "range") {
							this.gameState.weaponRange=this.gameState.weaponRange + book.value;
						} else if (book.bonus == "attack") {
							this.gameState.weaponPower=this.gameState.weaponPower + book.value;
						} else if (book.bonus == "double-jump") {
							this.gameState.has_double_jump = 1;
						} else if (book.bonus === "wall-kick") {
							this.gameState.has_wall_buster = 1;
						}
						this.gameItem.play();book.read = 1;
						this.store.save(this.gameState);
					}
				}
				this.megaran_idle.update();
				return;
			}

			if (this.levelup.displayed){

				if(ig.input.pressed('up')){
					this.levelup.selected = ((this.levelup.selected+3)%4);
				} else if (ig.input.pressed('down')) {
					this.levelup.selected = ((this.levelup.selected+1)%4);
				} else if (ig.input.pressed('fire')) {
					_gaq.push(["_trackEvent", "Levels", "LevelUp", undefined, undefined, true]);
					if(!this.gameState.statPoints){this.levelup.displayed=false;ig.Timer.timeScale=1;return}
					switch(this.levelup.selected){
						case 3:
							this.gameState.beatHeal += this.levelup.healIncrement;
						break;
						case 0:
							this.gameState.weaponPower = this.gameState.weaponPower + this.levelup.attackIncrement;
							_gaq.push(["_trackEvent", "Levels", "Increase Power", this.gameState.weaponPower, undefined, true]);
						break;
						case 1:
							this.gameState.weaponRange = this.gameState.weaponRange + this.levelup.rangeIncrement;
							_gaq.push(["_trackEvent", "Levels", "Increase Range", this.gameState.weaponRange, undefined, true]);
						break;
						case 2:
							this.gameState.maxHealth = this.gameState.maxHealth + this.levelup.healthIncrement;
							this.player.health = this.player.health + this.levelup.healthIncrement;
							_gaq.push(["_trackEvent", "Levels", "Increase Health", this.gameState.maxHealth, undefined, true]);
						break;
					}
					this.gameItem.play();
					this.gameState.statPoints = this.gameState.statPoints - 1;

					this.store.save(this.gameState);

					if(this.gameState.statPoints == 0){
						this.levelup.selected = 0;
						this.levelup.displayed = false;
						ig.Timer.timeScale=1;
					}
				}

				return;
			}

			if (this.paused) return;

			// Update all entities and backgroundMaps
			this.actionText = undefined;
			this.returnProgress = 0;
			this.liftHint = null;
			if(this.dj)Duet.update(this);
			if(ig.input.pressed('fire'))this.burstId++;
			this.cameraStop = false;

			this.player = this.getEntitiesByType(EntityMegaran)[0];
			if(this.player) {
				if(this.cameraStop == false) {
					this.screen.x = this.player.pos.x - ig.system.width/2;
				}
			}
			this.boss = this.getEntitiesByType(EntityBossenemy).find(e => e.isRealBoss !== false);
			// In fixed-camera arenas, shots must use the same bounds as the
			// rendered frame. The stop trigger fires after projectile updates.
			if(this.boss?.bounds && (this.encoreZone==='SmokeMan'||this.encoreZone==='LaserMan')){
				const {left,right}=this.boss.bounds;
				this.screen.x=(left+right-ig.system.width)/2;
			}

			this.parent();
			// The courtyard is wider than one screen. Track both fighters
			// without swinging the whole camera on every dash and knockback.
			if(this.track[0]==='ShadowArena' && this.boss?.bounds && this.player){
				const a=this.boss.bounds, b=this.boss, p=this.player;
				const center=(p.pos.x+p.size.x/2+b.pos.x+b.size.x/2)/2;
				const aim=Math.max(a.left-46,Math.min(a.right-320+46,center-160));
				const target=EncoreFeel.reduced()?(a.left+a.right-320)/2:aim;
				const delta=target-(this.arenaX??target);
				this.arenaX=(this.arenaX??target)+delta*(1-Math.exp(-ig.system.tick*6));
				this.screen.x=this.arenaX;
			} else if(this.clearAt && this.arenaX!=null && this.track[0]==='ShadowArena'){
				this.screen.x=this.arenaX;
			} else this.arenaX=null;
			if(this.school)Bell.update(this);
			Campaign.update(this);
			RunGhost.record(this);
			Bookmark.record(this);
			this.cameraFlipped=false;
		}
	},

	drawEntities: function(){
		if(this.school)Bell.draw(this);
		RunGhost.draw(this);
		this.parent();
	},
	draw: function() {

		// Draw pause screen
		if(this.done_loading){

			if (this.paused) { Encore.overlay(this); return; }
			if (this.displayLibrary) { Encore.library(this); return; }

			// Draw all entities and backgroundMaps

			if (window.EncoreFeel?.shake) EncoreFeel.shake(this, ig.system.context);
			this.parent();

			if (!this.originalArt && window.EncoreWorld) EncoreWorld.front(this, ig.system.context);
			if (window.EncoreFeel?.draw) EncoreFeel.draw(this, ig.system.context);
			Campaign.draw(this);
			this.drawUI();

			if(this.levelup.displayed){

				this.drawLevelUp();
			} else {
				this.drawNotification();
			}

			this.fader.draw();
			EncoreWorld.wipe(this);
		}


	},
	_doneLoading: function() {
		if(this.direction == 'in') {
			clearInterval(ig.music._fadeInterval);
			ig.game.loadLevelDeferred(ig.game.levels[this.destination] || this.level);
			ig.game.fader = new ig.ScreenFader({fade: 'out', callback: ig.game._doneLoading, context: {direction: 'out', music:undefined}})
		} else {
			/* We just finished fading in, don't need to do anything */
		}
	},
	drawUI: function() {
		if(this.school)Bell.foreground(this);else Encore.hud(this);
	},
	drawNotification: function() {
		Encore.notification(this);
	},
	drawLevelUp: function() {
		Encore.upgrade(this);
	},
	gameOver: function() {
		if(this.rush){Encore.failedRush(this);return}
		ig.lastStage = this.track;
		ig.finalStats = ig.game.gameState;
		this.gameState.lives=3;
		_gaq.push(["_trackEvent", "Game Events", "Game Over", undefined, undefined, true]);
		this.store.save(this.gameState);

		ig.system.setGame(GameOverScreen);
	}
});

Credits = ig.Game.extend({
	instructText: new ig.Font('media/04b03.font.png'),
	credits: [
		'Executive Producers',
		'Raheem \"Mega Ran\" Jarbo',
		'Scott Arnold',
		'',
		'Director of Development / Lead Programmer',
		'Alice Lankenau',
		'',
		'Sound Programmer',
		'Jay Margalus',
		'',
		'Artificial Intelligence Programmer',
		'Adam Eidukas',
		'',
		'Lead Artist',
		'Neil Wickman',
		'',
		'Background Artist',
		'Ashley Lankenau',
		'',
		'Concept Artists / Character Designers',
		'Jason Richardson',
		'Thor Thorvaldson',
		'',
		'Web Design',
		'Jay Margalus',
		'',
		'Level Designers',
		'Neil Wickman',
		'Jay Margalus',
		'Alice Lankenau',
		'',
		'Music',
		'Raheem \"Mega Ran\" Jarbo',
		'Melvin \"DN3\" Raymond',
		'',
		'Sound Designer',
		'George Hufnagl',
		'',
		'Special Thanks',
		'Adam T',
		'Alex Reeves',
		'Alex Riedl',
		'Angel Vazquez',
		'Anthony Bucchioni',
		'BakaLyte',
		'Brian Wyckoff',
		'Bryan Kissel',
		'Carlos Mansilla',
		'Carolina! & Kyron!',
		'Charles Mooney',
		'Chris Hall',
		'Daniel Torres',
		'David Flores',
		'Dino Goldie',
		'DJ Jazzpants',
		'Donovan MacLure',
		'Force Of Will',
		'Forrest Fujio-Gates',
		'HeiligeGeert',
		'James (@thecoffeepunk)',
		'Jareth Arnold',
		'Jason Roop',
		'Jeremy Lentz',
		'Jeriaska',
		'Jimmy Brewster',
		'Jimmy Corvan',
		'Jonathan Richards',
		'Jordan Dodds',
		'Josh Ibrahim',
		'Justin Johnston',
		'Kyre',
		'Larry Fine',
		'Leon',
		'Matthew Stordeur',
		'Michael Cooper',
		'nathan oatmeal francis',
		'nexas777',
		'Paul Bunyan',
		'Paul Thacker',
		'Sean Aaron',
		'Sean Caylor',
		'Seiler Hagan',
		'Seth Dodson',
		'Stanley yip',
		'Steven Rolph',
		'Tanner Garrett',
		'TheEnemy',
		'Trevor Brummitt',
		'Troy D Patterson',
		'Wesley Phillips',
		'William Brylow'
	],
		archive: [
		new ig.Image('media/archive/studio.png'),
		new ig.Image('media/archive/10.png'),
		new ig.Image('media/archive/11.png'),
		new ig.Image('media/archive/7.png'),
		new ig.Image('media/archive/5.png'),
		new ig.Image('media/archive/14.png'),
		new ig.Image('media/archive/15.png'),
		new ig.Image('media/archive/1.png'),
		new ig.Image('media/archive/12.png'),
		new ig.Image('media/archive/3.png')
	],
	selectSFX: new ig.Sound('media/audio/menuSelect.*'),
	init: function(){ Encore.creditsInit(this); },
	update: function(){ Encore.creditsUpdate(this); },
	draw: function(){ Encore.creditsDraw(this); }
});

ListeningRoom = ig.Game.extend({
	sleeves: [
		new ig.Image('media/archive/album_cover.png'),
		new ig.Image('media/archive/language_arts_poster.png'),
		new ig.Image('media/archive/language_arts_comic.png')
	],
	init: function(){SoundRoom.open(this);},
	update: function(){SoundRoom.update(this);},
	draw: function(){SoundRoom.draw(this);}
});

StartScreen = ig.Game.extend({
	covers: [
		new ig.Image('media/preview-MegaBase.png'),
		new ig.Image('media/preview-SmokeMan.png'),
		new ig.Image('media/preview-MirrorMan.png'),
		new ig.Image('media/preview-LaserMan.png'),
		new ig.Image('media/preview-ShadowArena.png'),
		new ig.Image('media/preview-AfterHours.png'),
		new ig.Image('media/preview-RhymeLab.png')
	],
	instructText: new ig.Font('media/04b03.font.png'),

	selectSFX: new ig.Sound('media/audio/menuSelect.*'),
		background: new ig.Image('media/select_screen.jpg'),
		init: function(){
			Encore.titleInit(this);
		},
		update: function(){ Encore.titleUpdate(this); },
		draw: function(){ Encore.title(this); }
});

GameOverScreen = ig.Game.extend({
	selectSFX: new ig.Sound('media/audio/menuSelect.*'),
	init: function() { Encore.continueInit(this); },
	update: function() { Encore.continueInput(this); },
	draw: function() { Encore.overlay(this); }
});

// Start the Game with 60fps, a resolution of 320x240, scaled
// up by a factor of 2
ig.main( '#canvas', StartScreen, 60, 320, 240, 2, ig.Loader);

});
