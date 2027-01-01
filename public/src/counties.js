/** County boundaries adapted from GTADB.ORG gtageolib geocoding.json, CC BY 4.0. */
import {gameToWorld} from './domain.js';
const normal=s=>String(s??'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
export function countyContains(county,x,y){
 if(!county||!Number.isFinite(x)||!Number.isFinite(y))return false;
 const [minX,minY,maxX,maxY]=county.bounds;if(x<minX||x>maxX||y<minY||y>maxY)return false;
 let inside=false;
 for(const ring of county.rings)for(let i=0,j=ring.length-1;i<ring.length;j=i++){
  const [a,b]=ring[j],[c,d]=ring[i],cross=(x-a)*(d-b)-(y-b)*(c-a);
  if(Math.abs(cross)<.00001&&x>=Math.min(a,c)&&x<=Math.max(a,c)&&y>=Math.min(b,d)&&y<=Math.max(b,d))return true;
  if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
 }
 return inside;
}
export function indexCounties(counties,places){
 return new Map(counties.map(c=>[c.name,{county:c,ids:new Set(places.filter(p=>countyContains(c,p.x,p.y)).map(p=>p.id))}]));
}
export const countyWorldRings=county=>county.rings.map(r=>r.map(([x,y])=>gameToWorld({x,y})));
export function parseCountyCommand(input,counties,current,layers,voiceLayer){
 const s=normal(input).replace(/\b(?:uh|um|please)\b/g,' ').replace(/\s+/g,' ').trim();
 if(/^(?:clear|cancel|exit|remove|leave|turn off) (?:the )?(?:county|region)(?: focus)?$|^show all counties$/.test(s))return {clear:true};
 const matched=counties.filter(c=>{const name=normal(c.name),short=name.replace(/ county$/,'');return new RegExp('\\b'+short+'(?: county)?\\b').test(s)});
 const thisCounty=/\b(?:this|current|selected) county\b/.test(s);
 if(!matched.length&&!thisCounty)return null;
 if(matched.length>1)return {message:'Choose one county at a time.'};
 const name=matched[0]?.name||current;
 if(!name)return {message:'Choose a county first.'};
 const locationPart=s.replace(new RegExp('\\b(?:in|within|around|of)?\\s*(?:'+normal(name).replace(/ county$/,'')+'(?: county)?|(?:this|current|selected) county)\\b','g'),' ').replace(/\s+/g,' ').trim();
 if(!locationPart||/^(?:focus(?: on)?|zoom(?: in)?(?: to)?|show|select|choose|open|find|map)(?: me)?(?: the)?$/.test(locationPart))return {name};
 if(/\b(?:collectibles?|collections?)\b/.test(locationPart)&&!/\b(?:cards?|packages?|vehicles?)\b/.test(locationPart)){
  const idSet=new Set(layers.filter(l=>l.group==='Collectibles').map(l=>l.id));
  return {name,layers:[...idSet],description:'Collectibles'};
 }
 const layer=voiceLayer(locationPart,layers);if(layer)return {name,layers:[layer],description:layers.find(l=>l.id===layer)?.name};
 if(/\b(?:all|markers|locations|places|pins)\b/.test(locationPart))return {name,layers:layers.map(l=>l.id),description:'All mapped places'};
 return {message:'Name a county and category, for example “show cards in Kelly County”.'};
}

export function countyLabelPoint(county){
 const largest=county.rings.reduce((max,r)=>r.length>max.length?r:max,[]);
 let area=0,x=0,y=0;
 for(let i=0,j=largest.length-1;i<largest.length;j=i++){const a=largest[j],b=largest[i],n=a[0]*b[1]-b[0]*a[1];area+=n;x+=(a[0]+b[0])*n;y+=(a[1]+b[1])*n}
 if(Math.abs(area)>0){const p={x:x/(3*area),y:y/(3*area)};if(countyContains(county,p.x,p.y))return p;}
 const [a,b,c,d]=county.bounds;const centre={x:(a+c)/2,y:(b+d)/2};if(countyContains(county,centre.x,centre.y))return centre;
 // Use a real interior point from the given polygon, not an inferred boundary.
 for(let i=1;i<largest.length-1;i++){const p={x:(largest[0][0]+largest[i][0]+largest[i+1][0])/3,y:(largest[0][1]+largest[i][1]+largest[i+1][1])/3};if(countyContains(county,p.x,p.y))return p;}
 return {x:largest[0][0],y:largest[0][1]};
}
