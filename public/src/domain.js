import {OFFICIAL_CHALLENGES,COMPLETION_GUIDES} from './challenges.js';
/** Independent domain logic. Coordinates are fictional in-game metres, never GPS. */
export const CATEGORIES = ['All','Explore','Transport','Activities','Vehicles','Food & stay','Shops','Landmarks'];
export const COLORS = {'Explore':'#90e4b7','Transport':'#6bb8ff','Activities':'#f8c97c','Vehicles':'#e1a0fc','Food & stay':'#ff9c9e','Shops':'#d9dc91','Landmarks':'#d8e7ec'};
export const MAP_SOURCE = 'https://map.gtadb.org';
export const GUIDE_SOURCE = 'https://www.powerpyx.com/gta-6-all-challenges-guide/';
export const COMPLETION_SOURCE = 'https://www.powerpyx.com/gta-6-100-completion-checklist-guide/';
const CORE_GUIDES = [
 {id:'minigolf-completion',title:'Mini golf — 100% completion',category:'Sports',goal:2,unit:'courses',keywords:['mini golf','minigolf','golf locations'],locations:['O-mini-golf-001','O-mini-golf-002','O-mini-golf-003'],summary:'Play at any two of the three mini golf courses; full-size golf does not count.',steps:['Choose two of the three marked mini golf courses.','King Gator and Frontier are required for Golf Pro; Dino is an alternative for the completion checklist.','Check Progress > Activities > Sports in-game.'],source:COMPLETION_SOURCE,extraSource:'https://www.powerpyx.com/gta-6-all-golf-course-locations/',spoiler:false},
 {id:'golf-rookie',title:'Golf Rookie',category:'Sports',goal:1,unit:'course',keywords:['golf rookie'],locations:['O-mini-golf-002','O-mini-golf-003'],summary:'Finish 18 holes at King Gator or Frontier Adventure Golf at three under par or better within the time limit.',steps:['Practice either marked course first.','Confirm the current timer in the in-game challenge panel.'],source:GUIDE_SOURCE,spoiler:false},
 {id:'golf-pro',title:'Golf Pro',category:'Sports',goal:2,unit:'courses',keywords:['golf pro'],locations:['O-mini-golf-002','O-mini-golf-003'],summary:'Finish 18 holes at both King Gator and Frontier, at par or better, within the same in-game day.',steps:['Start with either marked course, then move to the other.','Dino Golf does not count for this challenge. Verify both results in-game.'],source:GUIDE_SOURCE,spoiler:false},
 {id:'golf-double',title:'Double Hole In One',category:'Sports',goal:1,unit:'challenge',keywords:['double hole in one','hole in one'],locations:['O-mini-golf-002','O-mini-golf-003'],summary:'Score consecutive holes-in-one in a single game at King Gator or Frontier.',steps:['Choose either marked course.','Record completion only after the game confirms the challenge.'],source:GUIDE_SOURCE,spoiler:false},
 {id:'waink-four',title:'WAiNK Locations challenge',category:'Exploration',goal:4,unit:'scans',keywords:['waink locations challenge'],locations:[],summary:'Scan any four qualifying curiosities, sculptures or landmarks; also contributes to the 100% scan requirement.',steps:['Enable WAiNK scans in map layers.','Confirm each scan in the game.'],source:GUIDE_SOURCE,spoiler:false},
 {id:'basketball-pro',title:'Basketball Pro',category:'Sports',goal:100,unit:'hoops',keywords:['basketball pro','basketball hoop'],locations:[],summary:'Score at all 100 hoops; the separate completion checklist requires 90.',steps:['Enable Basketball hoops in map layers.','Mark each confirmed hoop after scoring.'],source:GUIDE_SOURCE,spoiler:false},
 {id:'drone-trials',title:'Drone time trials',category:'Activities',goal:42,unit:'trials',keywords:['drone trial','drone challenge'],locations:[],summary:'Complete 42 drone time trials for the 100% checklist.',steps:['Enable Drone time trials in map layers.','Track results in-game before marking locations.'],source:COMPLETION_SOURCE,spoiler:false},

  {id:'rail-tour',title:'Rail Tour',category:'Exploration',goal:5,unit:'counties',keywords:['train','rail','railway','metro','rail tour'],locations:['L538','L1878','L2104'],summary:'Travel at least 1.6 km by rail in each of the five counties during the same in-game day. Do not skip journeys.',steps:['Use the Amloco loop railway, not a local metro route. Port Gellhorn is a mapped boarding reference.','Stay on the train and play through the journey; guide estimates roughly 30–40 real-world minutes for the full loop.','Check the game’s challenge panel before marking each county or completing the objective.'],source:GUIDE_SOURCE,spoiler:false},
  {id:'skyscrapers',title:'Skyscraper exploration',category:'Exploration',goal:5,unit:'rooftops',keywords:['skyscraper','rooftop','highest','tall building','helipad','tower','blue glass'],locations:['L2858','L6256'],summary:'Reach the highest points of the five required buildings in Vice-Dale County.',steps:['Use the published guide to identify each required building. Two nearby map references are Grand Majestic Gym and Aichi Condominiums Outdoor Gym.','Some rooftops require a helicopter; the selected map pins are reference points, not confirmed landing spots.','Confirm the game registers the rooftop before adding one to your count.'],source:GUIDE_SOURCE,spoiler:false},
  {id:'county-cards',title:'County collectible cards',category:'Collections',goal:15,unit:'cards (3 per county)',keywords:['collectible card','cards','trading cards','card sets','collectable'],locations:[],summary:'Find three cards in each of five counties for the separate exploration challenge.',steps:['Choose a county and use the linked collectible guide to find card locations.','Record three cards per county; totals alone do not establish eligibility.','For 100% completion, the separate guide reports 15 complete sets out of 18. This is not the same as the county challenge.'],source:GUIDE_SOURCE,extraSource:COMPLETION_SOURCE,spoiler:false},
  {id:'waink',title:'WAiNK scans',category:'Collections',goal:100,unit:'scans',keywords:['waink','scan','sculpture','curiosities','landmark'],locations:[],summary:'Scan 100 of the documented 108 WAiNK locations for the 100% checklist.',steps:['Look for the in-game scanning prompt on foot.','Use the game’s Collections menu to verify registered scans.','Search Explore locations here for reference landmarks; not every mapped POI is a WAiNK scan.'],source:COMPLETION_SOURCE,spoiler:false},
  {id:'kenton-sets',title:'Kenton’s treasure sets',category:'Story-linked collection',goal:5,unit:'sets',keywords:['kenton','treasure sets','dive sites'],locations:[],summary:'The 100% checklist asks for five of seven dive sets connected to Kenton’s optional questline.',steps:['This guide includes story progression hints. Kenton becomes available through an early story mission, and more sets unlock as the game progresses.','Follow the in-game marked objectives and return to the quest contact.','Confirm completed sets in the game’s Collections section before tracking.'],source:COMPLETION_SOURCE,spoiler:true},
  {id:'underwater',title:'Underwater discoveries',category:'Exploration',goal:25,unit:'discoveries',keywords:['underwater','dive','wreck','ocean discovery'],locations:[],summary:'The exploration challenge tracks 25 underwater discoveries; the full completion checklist tracks 33.',steps:['Open the linked guide to identify the discovery sites.','Use the in-game progress display to confirm each visit.','Record only actually registered discoveries.'],source:GUIDE_SOURCE,extraSource:COMPLETION_SOURCE,spoiler:false},
];
const coreById=new Map(CORE_GUIDES.map(g=>[g.id,g]));
const checklistCore=CORE_GUIDES.filter(g=>!OFFICIAL_CHALLENGES.some(c=>c.id===g.id)).map(g=>({...g,checklist:true,mapLayers:({'minigolf-completion':['minigolf'],waink:['waink'],'kenton-sets':['treasure'],'drone-trials':['drone']})[g.id]||[]}));
export const GUIDES=[...OFFICIAL_CHALLENGES.map(g=>({...g,...(coreById.get(g.id)||{}),category:g.category,official:true,order:g.order,mapLayers:g.mapLayers,keywords:[...new Set([...g.keywords,...(coreById.get(g.id)?.keywords||[])])]})),...checklistCore,...COMPLETION_GUIDES];
export const DEFAULT_STATE = {version:1, platform:'PS5', spoiler:true, completed:[], counters:{}, tasks:[], current:null, route:[], captures:[]};
const cleanText=(x,n=150)=>typeof x==='string'?x.trim().slice(0,n):'';
const coord=(p)=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=16384&&Math.abs(p.y)<=16384;
export function normalize(s,places=[]){
  const known=new Set(places.map(p=>p.id));
  if (!s || typeof s!=='object' || s.version!==1) return structuredClone(DEFAULT_STATE);
  const tasks=Array.isArray(s.tasks)?s.tasks.filter(x=>typeof x?.id==='string'&&/^custom-[a-zA-Z0-9-]{1,70}$/.test(x.id)&&cleanText(x.title)).slice(0,100).map(x=>({id:x.id,title:cleanText(x.title),done:!!x.done,note:cleanText(x.note,500)})):[];
  const counters={};for(const g of GUIDES){const val=s.counters?.[g.id];if(Number.isFinite(val))counters[g.id]=Math.max(0,Math.min(g.goal,Math.trunc(val)));}
  const ids=(x)=>Array.isArray(x)?[...new Set(x.filter(i=>typeof i==='string'&&known.has(i)))]:[];
  return {version:1,platform:s.platform==='Xbox'?'Xbox':'PS5',spoiler:s.spoiler!==false,completed:ids(s.completed),counters,tasks,current:coord(s.current)?{x:s.current.x,y:s.current.y,label:cleanText(s.current.label,120)}:null,route:ids(s.route).slice(0,30),captures:Array.isArray(s.captures)?s.captures.filter(x=>typeof x?.id==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(x.data||'')&&x.data.length<=2100000).slice(0,3).map(x=>({id:x.id,name:cleanText(x.name||'Screenshot'),data:x.data})):[]};
}
export function gameToWorld(p){return {x:(p.x+16384)/32,y:(16384-p.y)/32}}
export function worldToGame(p){return {x:p.x*32-16384,y:16384-p.y*32}}
export function distance(a,b){return Math.hypot(a.x-b.x,a.y-b.y)}
export function formatDistance(m){return m<1000?Math.round(m)+' m':(m/1000).toFixed(1)+' km'}
function tokens(q){return cleanText(q,240).toLowerCase().match(/[a-z0-9]+/g)||[];}
const STOP=new Set(['where','find','what','how','to','the','a','in','me','near','nearest','is','are','can','i','go','get','around','of','on','please','gta','six','vi','6']);
export function filterPlaces(places,{query='',category='All',hideDone=false,completed=[],current=null,nearest=false}={}){
  const words=tokens(query).filter(t=>!STOP.has(t));
  const done=new Set(completed);
  const result=[];
  for(const p of places){
    if(category!=='All'&&p.category!==category||hideDone&&done.has(p.id))continue;
    const hay=(p.name+' '+p.category+' '+p.tags.join(' ')).toLowerCase();
    if(!words.every(w=>hay.includes(w)))continue;
    let rank=0;
    if(words.length){const prefix=p.name.toLowerCase().startsWith(words.join(' '));rank=(prefix?100:0)+words.reduce((n,w)=>n+(p.name.toLowerCase().includes(w)?5:1),0);}
    result.push({p,rank});
  }
  result.sort((a,b)=>nearest&&current?distance(a.p,current)-distance(b.p,current)||b.rank-a.rank:words.length?b.rank-a.rank||a.p.name.localeCompare(b.p.name):a.p.category==='Explore'&&b.p.category!=='Explore'?-1:a.p.category!=='Explore'&&b.p.category==='Explore'?1:a.p.name.localeCompare(b.p.name));
  return result.map(r=>r.p);
}
export function buildRoute(ids,places,current){
  const map=new Map(places.map(p=>[p.id,p]));const pool=[...new Set(ids)].slice(0,30).map(id=>map.get(id)).filter(Boolean);if(!pool.length)return {stops:[],metres:0};
  let cursor=current||pool.shift();const stops=current?[]:[cursor];let metres=0;
  while(pool.length){pool.sort((a,b)=>distance(a,cursor)-distance(b,cursor));const next=pool.shift();metres+=distance(cursor,next);stops.push(next);cursor=next;}
  return {stops,metres};
}
export function guideAnswer(question,places,state){
  const phrase=cleanText(question,500).toLowerCase();
  const hidden=GUIDES.find(g=>g.spoiler&&g.keywords.some(k=>phrase.includes(k)));
  if(hidden&&state.spoiler)return {kind:'notice',title:'Spoiler filter active',body:'This request matches a story-linked guide. Disable spoiler-safe mode if you want to view it.',steps:[],locations:[],source:MAP_SOURCE};
  const directLocation=/\b(nearest|closest|near me|where is|where are|locate|find me)\b/.test(phrase)&&/\b(station|stations|gym|gyms|garage|garages|restaurant|restaurants|shop|shops|landmark|landmarks|gas)\b/.test(phrase);
  const exact=GUIDES.find(g=>g.title.toLowerCase()===phrase&&(!state.spoiler||!g.spoiler));const matches=directLocation?[]:exact?[exact]:GUIDES.filter(g=>g.keywords.some(k=>phrase.includes(k))&&(!state.spoiler||!g.spoiler)).sort((a,b)=>Math.max(...b.keywords.filter(k=>phrase.includes(k)).map(k=>k.length))-Math.max(...a.keywords.filter(k=>phrase.includes(k)).map(k=>k.length)));
  if(matches.length){
    const guide=matches[0]; const refs=guide.locations.map(id=>places.find(p=>p.id===id)).filter(Boolean);
    return {kind:'guide',title:guide.title,body:guide.summary,steps:[...guide.steps,'Your manually recorded progress: '+(state.counters[guide.id]||0)+'/'+guide.goal+' '+guide.unit+'.'],locations:refs.map(p=>p.id),source:guide.source,extraSource:guide.extraSource||null,guideId:guide.id};
  }
  let lookup=phrase.replace(/\b(where|can|i|find|locate|nearest|closest|next|show|me|the|to|a|an|what|is|are|near|in|gta|vi|6|please|go)\b/g,' ').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
  const nearest=phrase.includes('nearest')||phrase.includes('closest')||phrase.includes('near me')||phrase.includes('next');
  const lookupAliases={'train station':'train','train stations':'train','trains':'train','gyms':'gym','garages':'garage','gas stations':'gas','pay n spray':'paynspray','landmarks':'landmark','restaurants':'restaurant','shops':'shops'};
  lookup=lookupAliases[lookup]||lookup;
  const results=filterPlaces(places,{query:lookup,hideDone:true,completed:state.completed,nearest,current:state.current}).slice(0,5);
  if(nearest&&!state.current)return {kind:'notice',title:'Set your position first',body:'Choose a known place or tap the map in Set position mode. VicePilot has no console GPS connection.',steps:[],locations:[],source:MAP_SOURCE};
  if(lookup&&results.length)return {kind:'places',title:nearest?'Closest unvisited matches':'Mapped location matches',body:'These are community-mapped in-game locations, not official completion requirements. Tap a result to view or add to your route.',steps:[],locations:results.map(p=>p.id),source:MAP_SOURCE};
  return {kind:'notice',title:'No exact source match',body:'I don’t have a sourced answer for this request. Try a landmark name, a known guide (Rail Tour, skyscrapers, cards, WAiNK) or add a custom objective. Check the linked map and in-game progress for confirmation.',steps:[],locations:[],source:MAP_SOURCE};
}
