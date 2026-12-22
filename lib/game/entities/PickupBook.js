ig.module(
	'game.entities.PickupBook'
)
.requires(
	'game.entities.Pickup'
)
.defines(function() {
	EntityPickupBook = EntityPickup.extend({
		animSheet: new ig.AnimationSheet("media/Books.png", 16, 16),
		init: function(x,y,settings){
			this.style=0;
			this.bonus='health';
			this.value=10;
			this.parent(x,y,settings);
		}	,
			update: function(){
			if(ig.game.gameState.books.some(b=>b.name===this.name)){this.kill();return}
			this.parent();
		},
		draw: function(){
			const x=Math.round(this.pos.x-ig.game._rscreen.x),y=Math.round(this.pos.y-ig.game._rscreen.y);
			if(x<-22||x>323||y<-18||y>249)return;
			const c=ig.system.context, t=EncoreFeel.reduced()?0:ig.Timer.time;
			c.save();c.scale(ig.system.scale,ig.system.scale);
			c.fillStyle='#181124';c.fillRect(x-2,y-2,20,19);
			c.fillStyle='#ffd444';c.fillRect(x-2,y+16,20,2);
			for(let i=0;i<3;i++){
				const u=x+2+i*6,v=y-7-Math.round(2*Math.sin(t*6+i));
				c.fillStyle=i===1?'#fff7dc':'#ffd444';c.fillRect(u-1,v,3,1);c.fillRect(u,v-1,1,3);
			}
			c.restore();this.parent();
		},
		storage_name: function() {
				return "book:"+this.name;
			}
	});
});