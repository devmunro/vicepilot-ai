import {countyWorldRings,countyContains,countyLabelPoint} from './counties.js?v=5.2.8';
import {gameToWorld,worldToGame,COLORS} from './domain.js';
import {pinStyle} from './layers.js?v=5.2.8';
import {drawIcon,drawReferencePin,onIconAtlasReady} from './icons.js?v=5.2.8';
/** Exact native-tile ancestor crop: correct orientation and pixel boundaries at every level. */
export function fallbackTileRect(z,x,y,parentZ,size){
 const ratio=2**(z-parentZ),width=size/ratio;
 return [(x%ratio)*width,(y%ratio)*width,width,width];
}
/** Visible spatial buckets only; counts and IDs are retained for accurate cluster selection. */
export function collectMarkerClusters(markerBuckets,camera,force,tl,br){
 const {width:w,height:h,zoom,center}=camera,scale=2**zoom,cell=zoom<2?42:zoom<3?30:18,margin=20/scale,grid=new Map();
 const gx0=Math.max(0,Math.floor((tl.x-margin)/32)),gx1=Math.min(32,Math.floor((br.x+margin)/32)),gy0=Math.max(0,Math.floor((tl.y-margin)/32)),gy1=Math.min(32,Math.floor((br.y+margin)/32));
 for(let gy=gy0;gy<=gy1;gy++)for(let gx=gx0;gx<=gx1;gx++)for(const {p,w:world} of markerBuckets.get(gx+':'+gy)||[]){
  const s={x:(world.x-center.x)*scale+w/2,y:(world.y-center.y)*scale+h/2};
  if(s.x<-20||s.y<-20||s.x>w+20||s.y>h+20||force.has(p.id))continue;
  const key=Math.floor(s.x/cell)+':'+Math.floor(s.y/cell),group=grid.get(key);
  if(group){group.count++;group.ids.push(p.id);group.s.x+=(s.x-group.s.x)/group.count;group.s.y+=(s.y-group.s.y)/group.count;if(group.p.layer!==p.layer||group.p.sourceCategory!==p.sourceCategory)group.mixed=true;}
  else grid.set(key,{p,s,count:1,ids:[p.id],mixed:false});
 }
 return grid;
}
/** Canvas rendering avoids thousands of DOM markers; only visible native tiles requested. */
export class PilotMap{
  constructor(canvas,tiles,{onPick,onPosition,onCluster}){
    this.canvas=canvas;onIconAtlasReady(()=>this.schedule());this.ctx=canvas.getContext('2d');this.tiles=new Set(tiles.map(t=>t.join(':')));this.onPick=onPick;this.onPosition=onPosition;this.onCluster=onCluster;this.clusterMemo=null;
    this.center={x:404,y:497};this.zoom=.15;this.initialFit=true;this.width=0;this.height=0;this.cache=new Map();this.markers=[];this.markerBuckets=new Map();this.markerById=new Map();this.route=[];this.done=new Set();this.current=null;this.selected=null;this.positionMode=false;this.positionDrag=null;this.positionPreview=null;this.county=null;this.countyLabels=[];this.cameraAnimation=0;this.countyPath=null;this.countyOutline=null;this.frame=0;this.pointers=new Map();this.hit=[];
    new ResizeObserver(()=>this.resize()).observe(canvas);
    canvas.addEventListener('wheel',e=>{e.preventDefault();this.zoomBy(e.deltaY<0?.5:-.5,e.offsetX,e.offsetY)},{passive:false});
    canvas.addEventListener('pointerdown',e=>{this.cancelCamera();canvas.setPointerCapture(e.pointerId);this.pointers.set(e.pointerId,{x:e.offsetX,y:e.offsetY,startX:e.offsetX,startY:e.offsetY});if(this.pointers.size===2){this.positionDrag=null;this.positionPreview=null;this.pinch=this.span();this.dragged=true;this.schedule();}
      else {this.dragged=false;if(this.current&&!this.positionMode){const pin=this.worldToScreen(gameToWorld(this.current));if(Math.hypot(pin.x-e.offsetX,pin.y-e.offsetY)<=16)this.positionDrag=e.pointerId;}}});
    canvas.addEventListener('pointermove',e=>{
      const before=this.pointers.get(e.pointerId);if(!before)return;
      const x=e.offsetX,y=e.offsetY,dx=x-before.x,dy=y-before.y;this.pointers.set(e.pointerId,{...before,x,y});
      if(this.positionDrag===e.pointerId&&this.pointers.size===1){if(Math.hypot(x-before.startX,y-before.startY)>5)this.dragged=true;const p=worldToGame(this.screenToWorld(x,y));if(this.dragged&&(!this.county||countyContains(this.county,p.x,p.y)))this.positionPreview=p;this.schedule();return;}
      if(this.pointers.size===2){const span=this.span();if(this.pinch>0&&span>0){const a=[...this.pointers.values()];this.zoomBy(Math.log2(span/this.pinch),(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2);}this.pinch=span;this.dragged=true;}
      else{if(Math.hypot(x-before.startX,y-before.startY)>5)this.dragged=true;if(this.dragged){this.center.x-=dx/this.scale;this.center.y-=dy/this.scale;this.clamp();this.schedule();}}
    });
    const end=(e)=>{if(!this.pointers.has(e.pointerId))return;this.pointers.delete(e.pointerId);if(this.positionDrag===e.pointerId){const p=this.positionPreview;this.positionDrag=null;this.positionPreview=null;if(e.type==='pointerup'&&this.dragged&&p)this.onPosition(p);this.schedule();return;}if(!this.dragged&&!this.pointers.size&&e.type==='pointerup'){if(this.positionMode){const point=worldToGame(this.screenToWorld(e.offsetX,e.offsetY));if(!this.county||countyContains(this.county,point.x,point.y))this.onPosition(point);}else{const hits=this.hit.filter(h=>Math.hypot(h.s.x-e.offsetX,h.s.y-e.offsetY)<16);if(hits.length){const hit=hits.sort((a,b)=>Math.hypot(a.s.x-e.offsetX,a.s.y-e.offsetY)-Math.hypot(b.s.x-e.offsetX,b.s.y-e.offsetY))[0];if(hit.count>1&&this.zoom<5)this.zoomBy(Math.min(1.5,5-this.zoom),hit.s.x,hit.s.y);else if(hit.count>1&&hit.ids?.length&&this.onCluster)this.onCluster(hit.ids);else this.onPick(hit.p.id);}}}this.pinch=0;};
    canvas.addEventListener('pointerup',end);canvas.addEventListener('pointercancel',end);
    canvas.addEventListener('keydown',e=>{const d=80/this.scale;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','+','-','=','Home'].includes(e.key)){e.preventDefault();this.cancelCamera();}switch(e.key){case'ArrowUp':this.center.y-=d;break;case'ArrowDown':this.center.y+=d;break;case'ArrowLeft':this.center.x-=d;break;case'ArrowRight':this.center.x+=d;break;case'+':case'=':this.zoomBy(.5);return;case'-':this.zoomBy(-.5);return;case'Home':this.reset();return;}this.clamp();this.schedule();});
  }
  get scale(){return 2**this.zoom}
  span(){const a=[...this.pointers.values()];return Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y)}
  clamp(){const b=this.countyBounds||[0,0,1024,1024];this.center.x=Math.max(b[0],Math.min(b[2],this.center.x));this.center.y=Math.max(b[1],Math.min(b[3],this.center.y))}
  setCountyLabels(counties){this.countyLabels=counties.map(c=>({name:c.name,w:gameToWorld(countyLabelPoint(c))}));this.schedule();}
  cancelCamera(){if(this.cameraAnimation){cancelAnimationFrame(this.cameraAnimation);this.cameraAnimation=0;}}
  animateCamera(center,zoom){
    this.cancelCamera();const start={...this.center},startZoom=this.zoom;const duration=window.matchMedia?.('(prefers-reduced-motion: reduce)').matches?0:260;
    if(!duration){this.center=center;this.zoom=zoom;this.clamp();this.schedule();return;}
    let t0;const tick=now=>{t0??=now;const t=Math.min(1,(now-t0)/duration),ease=1-(1-t)**3;this.center={x:start.x+(center.x-start.x)*ease,y:start.y+(center.y-start.y)*ease};this.zoom=startZoom+(zoom-startZoom)*ease;this.clamp();this.schedule();this.cameraAnimation=t<1?requestAnimationFrame(tick):0;};
    this.cameraAnimation=requestAnimationFrame(tick);
  }
  setCounty(county){
    this.cancelCamera();const previous=this.camera();this.county=county;this.countyPath=null;this.countyOutline=null;this.countyBounds=null;
    if(county){const rings=countyWorldRings(county),points=rings.flat();this.countyBounds=[Math.min(...points.map(p=>p.x)),Math.min(...points.map(p=>p.y)),Math.max(...points.map(p=>p.x)),Math.max(...points.map(p=>p.y))];const outline=new Path2D();for(const r of rings){r.forEach((p,i)=>i?outline.lineTo(p.x,p.y):outline.moveTo(p.x,p.y));outline.closePath()}this.countyOutline=outline;const mask=new Path2D();mask.rect(-5000,-5000,11024,11024);mask.addPath(outline);this.countyPath=mask;this.fitWorld();const target=this.camera();this.center=previous.center;this.zoom=previous.zoom;this.clamp();this.animateCamera(target.center,target.zoom);}
    this.schedule();
  }
  camera(){return {center:{...this.center},zoom:this.zoom}}
  restoreCamera(camera){if(camera)this.animateCamera({...camera.center},camera.zoom);}
  resize(){const r=this.canvas.getBoundingClientRect();if(!r.width||!r.height)return;this.width=r.width;this.height=r.height;if(this.initialFit){this.initialFit=false;this.fitWorld();}const dpr=Math.min(window.devicePixelRatio||1,2);this.canvas.width=Math.round(r.width*dpr);this.canvas.height=Math.round(r.height*dpr);this.ctx.setTransform(dpr,0,0,dpr,0,0);this.schedule()}
  screenToWorld(x,y){return {x:this.center.x+(x-this.width/2)/this.scale,y:this.center.y+(y-this.height/2)/this.scale}}
  worldToScreen(p){return {x:(p.x-this.center.x)*this.scale+this.width/2,y:(p.y-this.center.y)*this.scale+this.height/2}}
  zoomBy(d,x=this.width/2,y=this.height/2){this.cancelCamera();const anchor=this.screenToWorld(x,y);this.zoom=Math.max(-1,Math.min(5,this.zoom+d));const next=this.screenToWorld(x,y);this.center.x+=anchor.x-next.x;this.center.y+=anchor.y-next.y;this.clamp();this.schedule();}
  fitWorld(){if(this.countyBounds){const [a,b,c,d]=this.countyBounds;this.center={x:(a+c)/2,y:(b+d)/2};this.zoom=Math.max(-1,Math.min(4,Math.log2(Math.min(this.width*.76/Math.max(1,c-a),this.height*.72/Math.max(1,d-b)))));return;}this.center={x:404,y:497};this.zoom=Math.max(-1,Math.min(1,Math.log2(Math.min(this.width/530,this.height/650))));} reset(){const old=this.camera();this.fitWorld();const target=this.camera();this.center=old.center;this.zoom=old.zoom;this.animateCamera(target.center,target.zoom)}
  focus(p,{upper=false,overview=false,screenX=null,screenY=null}={}){const center=gameToWorld(p),zoom=overview?Math.max(1,Math.min(this.zoom,1.6)):Math.max(this.zoom,3),scale=2**zoom;if(Number.isFinite(screenX))center.x+=(this.width/2-screenX)/scale;if(Number.isFinite(screenY))center.y+=(this.height/2-screenY)/scale;else if(upper)center.y+=this.height*.23/scale;this.animateCamera(center,zoom)}
  fitAreaBounds(bounds){
    if(!bounds?.length)return;
    const [minX,minY,maxX,maxY]=bounds,a=gameToWorld({x:minX,y:maxY}),b=gameToWorld({x:maxX,y:minY});
    const center={x:(a.x+b.x)/2,y:(a.y+b.y)/2},zoom=Math.max(-1,Math.min(4,Math.log2(Math.min(this.width*.76/Math.max(1,b.x-a.x),this.height*.72/Math.max(1,b.y-a.y)))));
    this.animateCamera(center,zoom);
  }
  fitPoints(points){
    if(!points?.length)return;
    if(points.length===1){this.focus(points[0],{upper:window.innerWidth<=760,overview:true});return;}
    const world=points.map(gameToWorld);const minX=Math.min(...world.map(p=>p.x)),maxX=Math.max(...world.map(p=>p.x)),minY=Math.min(...world.map(p=>p.y)),maxY=Math.max(...world.map(p=>p.y));
    const center={x:(minX+maxX)/2,y:(minY+maxY)/2},zoom=Math.max(-1,Math.min(3,Math.log2(Math.min(this.width*.72/Math.max(20,maxX-minX),this.height*.62/Math.max(20,maxY-minY)))));
    if(window.innerWidth<=760)center.y+=this.height*.16/(2**zoom);this.animateCamera(center,zoom);
  }
  setState(state){
    if(state.markers&&state.markers!==this.markers){this.clusterMemo=null;this.markerBuckets=new Map();this.markerById=new Map();for(const p of state.markers){const w=gameToWorld(p);const gx=Math.floor(w.x/32),gy=Math.floor(w.y/32),key=gx+':'+gy;const entry={p,w};if(!this.markerBuckets.has(key))this.markerBuckets.set(key,[]);this.markerBuckets.get(key).push(entry);this.markerById.set(p.id,entry);}}
    Object.assign(this,state);this.schedule()
  }
  schedule(){if(!this.frame)this.frame=requestAnimationFrame(()=>{this.frame=0;this.draw()})}
  tile(z,x,y){const key=[z,x,y].join(':');if(!this.tiles.has(key))return null;if(this.cache.has(key)){const cached=this.cache.get(key);this.cache.delete(key);this.cache.set(key,cached);return cached;}if(this.cache.size>=300){const oldest=this.cache.keys().next().value;this.cache.delete(oldest);}
    const img=new Image();img.onload=()=>this.schedule();img.onerror=()=>{img.failed=true};img.src=new URL('../tiles/'+z+'/'+x+'-'+y+'.jpg',import.meta.url).href;this.cache.set(key,img);return img;}
  draw(){const c=this.ctx,w=this.width,h=this.height;if(!w||!h)return;c.clearRect(0,0,w,h);c.fillStyle='#2d8ba5';c.fillRect(0,0,w,h);
    const z=Math.max(0,Math.min(4,Math.floor(this.zoom+.25)));const tileW=256/(2**z);const tl=this.screenToWorld(0,0),br=this.screenToWorld(w,h);const startX=Math.max(0,Math.floor(tl.x/tileW)),endX=Math.min(4*(2**z)-1,Math.floor(br.x/tileW)),startY=Math.max(0,Math.floor(tl.y/tileW)),endY=Math.min(4*(2**z)-1,Math.floor(br.y/tileW));
    c.imageSmoothingEnabled=true;
    // Coarse parent fallback makes movement smooth while new native tiles load.
    for(let y=startY;y<=endY;y++)for(let x=startX;x<=endX;x++){
      const s=this.worldToScreen({x:x*tileW,y:y*tileW}),sw=tileW*this.scale,im=this.tile(z,x,y);
      if(im?.complete&&im.naturalWidth&&!im.failed)c.drawImage(im,s.x,s.y,sw+.35,sw+.35);
      else if(z>0){
        // Reuse the nearest loaded ancestor immediately, even during a multi-level zoom.
        const parentZ=z-1,ratio=2,parent=this.tile(parentZ,Math.floor(x/ratio),Math.floor(y/ratio));
        let ready=parent?.complete&&parent.naturalWidth&&!parent.failed?parent:null,readyZ=parentZ;
        if(!ready)for(let a=z-2;a>=0;a--){const r=2**(z-a),cached=this.cache.get([a,Math.floor(x/r),Math.floor(y/r)].join(':'));if(cached?.complete&&cached.naturalWidth&&!cached.failed){ready=cached;readyZ=a;break;}}
        if(!ready&&z>1){const root=this.tile(0,Math.floor(x/(2**z)),Math.floor(y/(2**z)));if(root?.complete&&root.naturalWidth&&!root.failed){ready=root;readyZ=0;}}
        if(ready){const crop=fallbackTileRect(z,x,y,readyZ,ready.naturalWidth);c.drawImage(ready,...crop,s.x,s.y,sw+.35,sw+.35);}
      }
    }
    // One cached world-space Path2D mask: no per-frame point-in-polygon checks or blur.
    if(this.countyPath){c.save();c.translate(w/2,h/2);c.scale(this.scale,this.scale);c.translate(-this.center.x,-this.center.y);c.fillStyle='rgba(16,21,22,.64)';c.fill(this.countyPath,'evenodd');c.strokeStyle='rgba(244,231,190,.95)';c.lineWidth=2/this.scale;c.stroke(this.countyOutline);c.restore();}
    if(this.zoom<2.25||this.county){
      const boxes=[];c.font='600 '+(this.width<=500?10:12)+'px system-ui';c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;c.strokeStyle='rgba(23,31,29,.82)';c.fillStyle='rgba(244,231,190,.86)';
      for(const item of this.countyLabels){if(this.county&&item.name!==this.county.name)continue;const s=this.worldToScreen(item.w),text=item.name.toUpperCase(),half=c.measureText(text).width/2;if(s.x<half||s.x>w-half||s.y<30||s.y>h-20||boxes.some(b=>Math.abs(s.x-b.x)<half+b.half+4&&Math.abs(s.y-b.y)<15))continue;boxes.push({x:s.x,y:s.y,half});c.strokeText(text,s.x,s.y);c.fillText(text,s.x,s.y);}
    }
    // Route is a schematic straight-line order, not road navigation.
    if(this.route.length){const all=this.current?[this.current,...this.route]:this.route;c.beginPath();all.forEach((p,i)=>{const s=this.worldToScreen(gameToWorld(p));i?c.lineTo(s.x,s.y):c.moveTo(s.x,s.y)});c.lineWidth=3;c.strokeStyle='#f5c25b';c.setLineDash([8,6]);c.stroke();c.setLineDash([]);}
    this.hit=[];const force=new Set([this.selected,...this.route.map(p=>p.id)]),forceKey=[...force].join('|');
    const key=[this.center.x,this.center.y,this.zoom,w,h,forceKey].join(':');
    // Tile image completion redraws reuse clusters at the unchanged camera; panning,
    // zooming, layer or marker changes invalidate them and retain precise coordinates.
    let grid=this.clusterMemo?.key===key?this.clusterMemo.grid:null;
    if(!grid){grid=collectMarkerClusters(this.markerBuckets,{width:w,height:h,zoom:this.zoom,center:this.center},force,tl,br);this.clusterMemo={key,grid};}
    const drawPin=(p,s,count=1,forceDraw=false,mixed=false,ids=null)=>{const selected=p.id===this.selected,done=count===1&&this.done.has(p.id),r=selected?14:count>1?13:forceDraw?12:10;const style=pinStyle(p);if(count===1&&!done&&drawReferencePin(c,p,s.x,s.y,selected?34:28)){
 if(selected){c.beginPath();c.arc(s.x,s.y,5,0,Math.PI*2);c.strokeStyle='#fff';c.lineWidth=2;c.stroke();}
 this.hit.push({p,s:{x:s.x,y:s.y-(selected?17:14)},count});return;
 }c.beginPath();c.arc(s.x,s.y,r,0,Math.PI*2);c.fillStyle=mixed?'#f0e5c9':done?'#304b4b':p.colour||style.colour;c.fill();c.lineWidth=selected?3:2;c.strokeStyle=selected?'#fff':'#12222e';c.stroke();{c.fillStyle=done?'#b8f3df':'#10232d';c.font='bold '+(count>1?10:13)+'px system-ui';c.textAlign='center';c.textBaseline='middle';if(done||count>1)c.fillText(done?'✓':count>99?'99+':String(count),s.x,s.y);else drawIcon(c,p,s.x,s.y,r*1.5);}this.hit.push({p,s,count,ids});};
    for(const {p,s,count,mixed,ids}of grid.values())drawPin(p,s,count,false,mixed,ids);
    for(const id of force){const entry=this.markerById.get(id);if(entry)drawPin(entry.p,this.worldToScreen(entry.w),1,true);}
    const player=this.positionPreview||this.current;
    if(player&&(!this.county||countyContains(this.county,player.x,player.y))){const s=this.worldToScreen(gameToWorld(player));c.beginPath();c.arc(s.x,s.y,13,0,Math.PI*2);c.fillStyle='#4ee4d8';c.fill();c.lineWidth=2;c.strokeStyle='#fff';c.stroke();c.fillStyle='#10222d';c.beginPath();c.arc(s.x,s.y-5,3,0,Math.PI*2);c.fill();c.strokeStyle='#10222d';c.lineWidth=2;c.lineCap='round';c.beginPath();c.moveTo(s.x,s.y-1);c.lineTo(s.x,s.y+5);c.moveTo(s.x-4,s.y+1);c.lineTo(s.x+4,s.y+1);c.moveTo(s.x,s.y+5);c.lineTo(s.x-3,s.y+9);c.moveTo(s.x,s.y+5);c.lineTo(s.x+3,s.y+9);c.stroke();}
  }
}
