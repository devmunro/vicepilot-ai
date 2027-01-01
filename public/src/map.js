import {gameToWorld,worldToGame,COLORS} from './domain.js';
import {pinStyle} from './layers.js';
/** Canvas rendering avoids thousands of DOM markers; only visible native tiles requested. */
function drawCategoryIcon(c,p,x,y){
 const layer=p.layer;c.save();c.translate(x,y);c.lineWidth=1.6;c.strokeStyle='#132630';c.fillStyle='#132630';c.lineCap='round';c.lineJoin='round';
 if(layer==='hunting'||layer==='bret'){c.beginPath();c.ellipse(0,3,3.6,2.8,0,0,Math.PI*2);c.fill();for(const [a,b]of [[-5,-1],[-2,-5],[2,-5],[5,-1]]){c.beginPath();c.ellipse(a,b,1.75,2.1,0,0,Math.PI*2);c.fill()}}
 else if(layer==='minigolf'){c.beginPath();c.moveTo(-3,6);c.lineTo(-3,-6);c.lineTo(5,-3);c.lineTo(-3,0);c.stroke();c.beginPath();c.ellipse(0,6,4,1.4,0,0,Math.PI*2);c.stroke()}
 else if(layer==='waink'){c.strokeRect(-5,-5,10,10);c.beginPath();c.arc(0,0,2.4,0,Math.PI*2);c.stroke()}
 else if(layer==='package'||layer==='loot'){c.strokeRect(-5,-2,10,8);c.beginPath();c.moveTo(-2,-2);c.lineTo(-2,-5);c.lineTo(2,-5);c.lineTo(2,-2);c.stroke()}
 else if(layer==='card'){c.strokeRect(-5,-6,8,11);c.beginPath();c.moveTo(5,-3);c.lineTo(6,6);c.lineTo(-1,7);c.stroke()}
 else{c.restore();return false}c.restore();return true;
}
export class PilotMap{
  constructor(canvas,tiles,{onPick,onPosition}){
    this.canvas=canvas;this.ctx=canvas.getContext('2d');this.tiles=new Set(tiles.map(t=>t.join(':')));this.onPick=onPick;this.onPosition=onPosition;
    this.center={x:404,y:497};this.zoom=.15;this.initialFit=true;this.width=0;this.height=0;this.cache=new Map();this.markers=[];this.route=[];this.done=new Set();this.current=null;this.selected=null;this.positionMode=false;this.frame=0;this.pointers=new Map();this.hit=[];
    new ResizeObserver(()=>this.resize()).observe(canvas);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(e.deltaY<0?.5:-.5,e.offsetX,e.offsetY)},{passive:false});
    canvas.addEventListener('pointerdown',e=>{canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY,startX:e.offsetX,startY:e.offsetY});if(this.pointers.size===2){this.pinch=this.span();this.dragged=true;}else this.dragged=false;});
    canvas.addEventListener('pointermove',e=>{
      const before=this.pointers.get(e.pointerId);if(!before)return;
      const x=e.offsetX,y=e.offsetY,dx=x-before.x,dy=y-before.y;this.pointers.set(e.pointerId,{...before,x,y});
      if(this.pointers.size===2){const span=this.span();if(this.pinch>0&&span>0){const a=[...this.pointers.values()];this.zoomBy(Math.log2(span/this.pinch),(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2);}this.pinch=span;this.dragged=true;}
      else{if(Math.hypot(x-before.startX,y-before.startY)>5)this.dragged=true;if(this.dragged){this.center.x-=dx/this.scale;this.center.y-=dy/this.scale;this.clamp();this.schedule();}}
    });
    const end=(e)=>{if(!this.pointers.has(e.pointerId))return;this.pointers.delete(e.pointerId);if(!this.dragged&&!this.pointers.size&&e.type==='pointerup'){if(this.positionMode){this.onPosition(worldToGame(this.screenToWorld(e.offsetX,e.offsetY)));}else{const hits=this.hit.filter(h=>Math.hypot(h.s.x-e.offsetX,h.s.y-e.offsetY)<16);if(hits.length)this.onPick(hits.sort((a,b)=>Math.hypot(a.s.x-e.offsetX,a.s.y-e.offsetY)-Math.hypot(b.s.x-e.offsetX,b.s.y-e.offsetY))[0].p.id);}}this.pinch=0;};
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('keydown',e=>{const d=80/this.scale;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','Home'].includes(e.key))e.preventDefault();switch(e.key){case'ArrowUp':this.center.y-=d;break;case'ArrowDown':this.center.y+=d;break;case'ArrowLeft':this.center.x-=d;break;case'ArrowRight':this.center.x+=d;break;case'+':case'=':this.zoomBy(.5);return;case'-':this.zoomBy(-.5);return;case'Home':this.reset();return;}this.clamp();this.schedule();});
  }
  get scale(){return 2**this.zoom}
  span(){const a=[...this.pointers.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
  clamp(){this.center.x=Math.max(0,Math.min(1024,this.center.x));this.center.y=Math.max(0,Math.min(1024,this.center.y))}
  resize(){const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.width=r.width;this.height=r.height;if(this.initialFit){this.initialFit=false;this.fitWorld();}const dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);this.schedule()}
  screenToWorld(x,y){return {x:this.center.x+(x-this.width/2)/this.scale,y:this.center.y+(y-this.height/2)/this.scale}}
  worldToScreen(p){return {x:(p.x-this.center.x)*this.scale+this.width/2,y:(p.y-this.center.y)*this.scale+this.height/2}}
  zoomBy(d,x=this.width/2,y=this.height/2){const anchor=this.screenToWorld(x,y);this.zoom=Math.max(-1,Math.min(5,this.zoom+d));const next=this.screenToWorld(x,y);this.center.x+=anchor.x-next.x;this.center.y+=anchor.y-next.y;this.clamp();this.schedule();}
  fitWorld(){this.center={x:404,y:497};this.zoom=Math.max(-1,Math.min(1,Math.log2(Math.min(this.width/530,this.height/650))));} reset(){this.fitWorld();this.schedule()}
  focus(p){this.center=gameToWorld(p);this.zoom=Math.max(this.zoom,3);this.schedule()}
  setState(state){Object.assign(this,state);this.schedule()}
  schedule(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()})}
  tile(z,x,y){const key=[z,x,y].join(':');if(!this.tiles.has(key))return null;if(this.cache.has(key))return this.cache.get(key);if(this.cache.size>300){const oldest=this.cache.keys().next().value;this.cache.delete(oldest);}
    const img=new Image();img.onload=()=>this.schedule();img.onerror=()=>{img.failed=true};img.src=new URL('../tiles/'+z+'/'+x+'-'+y+'.jpg',import.meta.url).href;this.cache.set(key,img);return img;}
  draw(){const c=this.ctx,w=this.width,h=this.height;if(!w||!h)return;c.clearRect(0,0,w,h);c.fillStyle='#152d3a';c.fillRect(0,0,w,h);
    const z=Math.max(0,Math.min(4,Math.floor(this.zoom+.25)));const tileW=256/(2**z);const tl=this.screenToWorld(0,0),br=this.screenToWorld(w,h);const startX=Math.max(0,Math.floor(tl.x/tileW)),endX=Math.min(4*(2**z)-1,Math.floor(br.x/tileW)),startY=Math.max(0,Math.floor(tl.y/tileW)),endY=Math.min(4*(2**z)-1,Math.floor(br.y/tileW));
    c.imageSmoothingEnabled=true;
    // Coarse parent fallback makes movement smooth while new native tiles load.
    for(let y=startY;y<=endY;y++)for(let x=startX;x<=endX;x++){
      const s=this.worldToScreen({x:x*tileW,y:y*tileW}),sw=tileW*this.scale,im=this.tile(z,x,y);
      if(im?.complete&&im.naturalWidth&&!im.failed)c.drawImage(im,s.x,s.y,sw+.35,sw+.35);else if(z>0){const parent=this.tile(z-1,Math.floor(x/2),Math.floor(y/2));if(parent?.complete&&parent.naturalWidth&&!parent.failed){const half=parent.naturalWidth/2;c.drawImage(parent,(x%2)*half,(y%2)*half,half,half,s.x,s.y,sw+.35,sw+.35);}}
    }
    // Route is a schematic straight-line order, not road navigation.
    if(this.route.length){const all=this.current?[this.current,...this.route]:this.route;c.beginPath();all.forEach((p,i)=>{const s=this.worldToScreen(gameToWorld(p));i?c.lineTo(s.x,s.y):c.moveTo(s.x,s.y)});c.lineWidth=3;c.strokeStyle='#f5c25b';c.setLineDash([8,6]);c.stroke();c.setLineDash([]);}
    this.hit=[];const grid=new Map(), cell=this.zoom<2?42:this.zoom<3?30:18;const force=new Set([this.selected,...this.route.map(p=>p.id)]);
    for(const p of this.markers){let s=this.worldToScreen(gameToWorld(p));if(s.x<-20||s.y<-20||s.x>w+20||s.y>h+20)continue;if(force.has(p.id))continue;
      const key=Math.floor(s.x/cell)+':'+Math.floor(s.y/cell);const group=grid.get(key);group?group.count++:grid.set(key,{p,s,count:1});
    }
    const drawPin=(p,s,count=1,forceDraw=false)=>{const selected=p.id===this.selected,done=this.done.has(p.id),r=selected?14:count>1?13:forceDraw?12:10;const style=pinStyle(p);c.beginPath();c.arc(s.x,s.y,r,0,Math.PI*2);c.fillStyle=done?'#304b4b':p.colour||style.colour;c.fill();c.lineWidth=selected?3:2;c.strokeStyle=selected?'#fff':'#12222e';c.stroke();{c.fillStyle=done?'#b8f3df':'#10232d';c.font='bold '+(count>1?10:13)+'px system-ui';c.textAlign='center';c.textBaseline='middle';if(done||count>1||!drawCategoryIcon(c,p,s.x,s.y))c.fillText(done?'✓':count>99?'99+':count>1?String(count):style.symbol,s.x,s.y);}this.hit.push({p,s});};
    for(const {p,s,count}of grid.values())drawPin(p,s,count);
    for(const p of this.markers.filter(p=>force.has(p.id)))drawPin(p,this.worldToScreen(gameToWorld(p)),1,true);
    if(this.current){const s=this.worldToScreen(gameToWorld(this.current));c.beginPath();c.arc(s.x,s.y,12,0,Math.PI*2);c.fillStyle='#4ee4d8';c.fill();c.lineWidth=3;c.strokeStyle='#fff';c.stroke();c.beginPath();c.arc(s.x,s.y,4,0,Math.PI*2);c.fillStyle='#10222d';c.fill();}
  }
}
