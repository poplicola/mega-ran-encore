ig.module('game.levels.AfterHours')
.requires('game.entities.megaran','game.entities.AfterHoursRoute')
.defines(function(){
    'use strict';

    // At full running speed a pair of beats spans just under 149 pixels.
    // The short cars sit two beats apart. Longer landings leave space for
    // an extra breath, a pickup or a change of height.
    const cars=[], parts=[];
    let cursor=0,section=1;
    function car(width,y,gap=0) {
        const x=cursor+gap;
        cars.push({x,y,width,section});
        cursor=x+width;
        return x;
    }
    car(296,184);
    car(104,168,48);
    car(88,152,64);
    car(168,184,56);
    car(112,160,72);
    car(96,144,56);
    car(144,168,72);
    car(96,136,56);
    car(88,160,64);
    car(160,184,72);
    car(128,168,72);
    section=2;
    car(264,184,48);
    car(96,152,56);
    car(112,136,72);
    car(136,176,72);
    car(104,112,80);
    car(88,136,56);
    car(152,168,72);
    car(112,144,72);
    car(96,112,56);
    car(152,160,136);
    car(144,184,32);
    section=3;
    car(272,184,56);
    car(96,160,64);
    car(96,128,64);
    car(144,152,80);
    car(112,144,120);
    car(104,112,64);
    car(80,192,184);
    car(104,120,104);
    car(88,184,64);
    car(96,152,104);
    car(120,136,120);
    const finishX=car(344,168,64)+168;

    // Once the line has been cleared, hold up on a turquoise strip to
    // launch. The upper rails are one-way. Missing a rail drops the rider
    // back onto the same cars and checkpoints as the record route.
    function express(carIndex,end,pads) {
        const c=cars[carIndex];
        return {start:c.x+c.width-56,end,y:c.y,
            pads:pads.map(([x,y,width,dash])=>({x,y,width,dash}))};
    }
    const expressLines=[
        // Two beats per jump on the first line at 186 px/s. Later lines
        // shorten the approach, then introduce a gap for the air dash.
        express(0,1250,[[350,120,88],[573,120,88],[796,120,88],[1019,120,88]]),
        express(11,3048,[[2486,120,84],[2668,112,72,true],[2918,120,72]]),
        express(22,5488,[[4708,120,84],[4902,112,58],[5094,120,54,true],[5330,112,48]])
    ];

    // Rails share the same profile for collision and pixel drawing. Both
    // ends sit flat on a car. The last up-ramp also kicks off a sky jump.
    function grind(index,beats) {
        const from=cars[index],to=cars[index+1];
        const begin=from.x+from.width,end=to.x;
        return {index,start:begin-16,end:end+(index===30?32:16),from:begin+12,to:end-12,
            y:from.y,landing:to.y,beats};
    }
    const rails=[grind(19,1.5),grind(27,2),grind(30,1)];

    function part(kind,x,y,w,h,extra={}) {
        parts.push({type:'EntityAfterHoursPart',x,y,settings:{kind,size:{x:w,y:h},...extra}});
    }
    for(const index of [6,11,17,22,27]) {
        const c=cars[index];
        part('station',c.x+46,0,18,c.y+1,{section:c.section,main:index===11||index===22});
    }
    for(const index of [1,3,7,10,12,15,18,21,24,26,30,32]) {
        const c=cars[index],prev=cars[index-1];
        const y=index===15?c.y-37:index===30?70:index===32?74:prev.y-58;
        const center=index===30?cars[28].x+146:index===32?cars[31].x+166:
            Math.round((prev.x+prev.width+c.x)/2);
        part('record',center-9-(index===1?16:0),y-10,20,20);
    }
    for(const index of [14,28]) {
        const c=cars[index];
        // The lake spring meets the end of the two-beat descent.
        const start=index===28?c.x+16:c.x+c.width-30;
        part('spring',start,c.y-6,30,7,{boost:index===28});
    }
    for(const [index,dx] of [[0,188],[9,94],[11,164],[17,87],[22,178]]) {
        const c=cars[index];
        part('speaker',c.x+dx,c.y-34,26,34);
    }
    for(const rail of rails) {
        const x=(rail.from+rail.to)/2, y=(rail.y+rail.landing)/2;
        part('woofer',x-11,y-24,22,24);
    }
    for(const [index,dx,delay] of [[3,86,0],[6,93,0],[13,59,1],[20,84,0],[25,58,2],[31,68,2]]) {
        const c=cars[index];
        part('pulse',c.x+dx,c.y-21,26,21,{delay});
    }
    part('finish',finishX,0,30,169);
    const tiles=Array.from({length:30},()=>Array(cursor/8).fill(0));
    for(const {x,y,width} of cars)
        for(let j=y/8;j<tiles.length;j++) tiles[j].fill(1,x/8,(x+width)/8);
    window.LevelAfterHours={
        entities:[
            {type:'EntityMegaran',x:56,y:48},
            {type:'EntityAfterHoursRoute',x:0,y:0,settings:{cars,expressLines,rails,length:cursor,finishX}},
            ...parts
        ],
        layer:[{name:'collision',tilesize:8,data:tiles}]
    };
    window.LevelAfterHoursResources=[];
});
