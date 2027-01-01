/** Direction and landmark context only from existing mapped coordinates. */
import {distance} from './domain.js';
const primary=s=>String(s??'').split(',')[0].toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function heading(from,to){
 if(!from||!to||![from.x,from.y,to.x,to.y].every(Number.isFinite))return null;
 if(distance(from,to)<1)return 'at this point';
 // Game X increases east; Y increases north. Not a real-world GPS bearing.
 const angle=(Math.atan2(to.x-from.x,to.y-from.y)*180/Math.PI+360)%360;
 return ['N','NE','E','SE','S','SW','W','NW'][Math.round(angle/45)%8];
}
export function describeLocation(p,places,current,radius=650){
 const manual=current&&[current.x,current.y].every(Number.isFinite)?{metres:distance(current,p),direction:heading(current,p)}:null;
 const name=primary(p.name);
 let landmark=null,best=radius;
 for(const x of places){if(x.id===p.id||x.category!=='Landmarks'&&!['building','safehouse'].includes(x.layer)||!x.name||primary(x.name)===name||primary(x.name)==='landmark')continue;
  // Avoid recommending a second source report for the exact selected structure.
  const metres=distance(x,p);if(metres<18||metres>best)continue;
  landmark={place:x,metres,direction:heading(x,p)};best=metres;
 }
 return {manual,landmark};
}
export function progressSummary(guides,counters){
 const total=guides.length,done=guides.filter(g=>g.goal>0&&(counters[g.id]||0)>=g.goal).length;
 return {total,done,remaining:total-done,percent:total?Math.round(done/total*100):0};
}
