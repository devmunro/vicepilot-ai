import {COLORS, CATEGORIES, GUIDES, filterPlaces} from './domain.js';
export const OPEN_SOURCE='https://github.com/fbritoferreira/gta6';
export const QUICK_LAYERS=['help:gas-stations','minigolf','hoop','help:stunt-jumps','waink','bags','card','drone','meditation','help:contact-cars','hunting','safe'];
const glyphs={minigolf:'⚑',waink:'◎',bags:'▣',package:'▣',loot:'□',hunting:'♣',fishing:'≈',bret:'◇',card:'▤',drone:'✛',hoop:'◉',stunt:'↗',race:'⚐',underwater:'≋',magazine:'▥',flamingo:'✿',meditation:'☼',bridge:'∩',arcade:'▦',meteorite:'◇',treasure:'◆',vehicle:'▰',transport:'↔',shop:'▢',food:'●',leisure:'★',watch:'◷',clothing:'♢',bottle:'♧',bookswap:'▥',streetart:'✦',mural:'✦'};
const baseIcons={'Explore':'◆','Transport':'↔','Activities':'★','Vehicles':'▰','Food & stay':'●','Shops':'▢','Landmarks':'⌖'};
export function normalizeImported(data){
 return (data?.places||[]).filter(p=>typeof p.id==='string'&&p.id.startsWith('O-')&&typeof p.name==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=16384&&Math.abs(p.y)<=16384).map(p=>({...p,tags:Array.isArray(p.tags)?p.tags:typeof p.tags==='string'?[p.tags]:[]}));
}
const SUBLAYERS=[["pool","Pool venues","Activities","arcade","Pool","#a788ef"],["gyms","Gyms","Activities","leisure","Gym","#a0dfb0"],["train-stations","Rail stations","Transport","transport","Station","#77c6f4"],["bus-stops","Bus stops","Transport","transport","Bus stop","#77c6f4"],["mod-shops","Vehicle mod shops","Places","shop","Mod shop","#f7b57a"],["paynspray","Pay 'n' Spray","Places","fence","Pay 'n' Spray","#f6ba75"],["hair","Hair salons","Places","shop","Hair salon","#ed98ca"],["clothes","Clothing shops","Places","shop","Clothes shop","#dca6f7"],["ammu","In-game Ammu-Nation","Places","shop","Ammu-Nation","#e6a4a6"],["helipads","Helipads","Transport","transport","Helipad","#8ac6f0"],["parking-garages","Parking garages","Transport","transport","Parking Garage","#a7d7ef"],["vehicle-garages","Vehicle garages","Places","safehouse","Garage","#e4bb91"]].map(([id,name,group,parent,type,colour])=>({id,name,group,parent,type,colour}));
const SPECIAL=[{id:'grocery',name:'Convenience / liquor stores',group:'Places',colour:'#ade39e'},{id:'alligators',name:'Alligators (reported sightings)',group:'Wildlife',colour:'#aace81'},{id:'legendary',name:'Rare / unique wildlife reports',group:'Wildlife',colour:'#e8c572'},{id:'black-hole',name:'Black-hole wreck reports',group:'Collectibles',colour:'#7ba8ff'},{id:'oceanarium',name:'Oceanarium reference',group:'Challenges',colour:'#8cceee'},{id:'rally',name:'Rally Winner race venues',group:'Challenges',colour:'#e9c87d'}];
export function layerCatalogue(data){
 const cardTypes=[...new Set((data?.places||[]).filter(p=>p.layer==='card'&&p.type!=='Collectible card').map(p=>p.type))].map(type=>({id:'card-set:'+type,name:type,group:'Card sets',colour:'#f3d078'}));const wainkTypes=[...new Set((data?.places||[]).filter(p=>p.layer==='waink').map(p=>p.type))].map(type=>({id:'waink-type:'+type,name:type,group:'WAiNK types',colour:'#82e2a7'}));return [...CATEGORIES.filter(c=>c!=='All').map(c=>({id:'base:'+c,name:c,group:'Landmarks',colour:COLORS[c]})),...(data?.layers||[]).filter(l=>typeof l.id==='string'&&typeof l.name==='string').map(l=>({...l,group:['hunting','fishing','bret'].includes(l.id)?'Wildlife':l.id==='transport'?'Transport':l.group})),...SUBLAYERS,...SPECIAL,...cardTypes,...wainkTypes,{id:'bags',name:'Bags / stashes',group:'Collectibles',colour:'#ffc67a'},{id:'golf-pro',name:'Golf Pro courses',group:'Challenges',colour:'#f9ce65'}];
}
export function matchesLayer(p,id){
 const sub=SUBLAYERS.find(l=>l.id===id);if(sub)return p.layer===sub.parent&&p.type===sub.type;
 if(id.startsWith('help:'))return p.sourceCategory===id.slice(5);
 if(id.startsWith('card-set:'))return p.layer==='card'&&p.type===id.slice(9);
 if(id.startsWith('waink-type:'))return p.layer==='waink'&&p.type===id.slice(11);
 if(id==='grocery')return (p.layer==='shop'||p.layer==='food'||p.layer==='store')&&/convenience|liquor/i.test(p.name+' '+p.type);
 if(id==='alligators')return p.layer==='hunting'&&/alligator|gator/i.test(p.name);
 if(id==='legendary')return p.layer==='hunting'&&/legendary|unique/i.test(p.name);
 if(id==='black-hole')return p.layer==='underwater'&&/black.hole/i.test(p.name);
 if(id==='oceanarium')return p.layer==='building'&&p.name==='Vice City Oceanarium';
 if(id==='rally')return p.layer==='race'&&/Thrillbilly Mud Club|Gellhorn|Boone Speedway/i.test(p.name);
 if(id.startsWith('base:'))return !p.layer&&p.category===id.slice(5);
 if(id==='bags')return p.layer==='package'&&/\b(bags?|stash|packets?|duffel)\b/i.test(p.name);
 if(id==='golf-pro')return p.layer==='minigolf'&&['O-mini-golf-002','O-mini-golf-003'].includes(p.id);
 return p.layer===id;
}
export function selectLayers(places,active){const ids=[...active];return places.filter(p=>ids.some(id=>matchesLayer(p,id)));}

// Route suggestions use the same visible layer catalogue as the map.
export function nearestUnvisitedLayerStops(places,active,{current,completed=[],route=[]}={}){
 if(!current||!active.size||route.length>=30)return [];
 const saved=new Set(route);
 return filterPlaces(selectLayers(places,active),{category:'All',nearest:true,current,hideDone:true,completed})
  .filter(place=>!saved.has(place.id)).slice(0,Math.min(5,30-route.length));
}
export function pinStyle(p){return {symbol:glyphs[p.layer]||baseIcons[p.category]||'•',colour:COLORS[p.category]||'#d1e8ed'};}
export function relatedChallenges(p){
 return GUIDES.filter(g=>(g.mapLayers||[]).some(id=>matchesLayer(p,id))||g.locations?.includes(p.id)).map(g=>g.id);
}

export function resolveLayerRequest(query,layers){
 const s=String(query||'').trim().toLowerCase();if(/\b(nearest|closest)\b/.test(s))return null;
 if(!/\b(show|find|where|locations?|map|all|pins?|nearest)\b/.test(s))return null;
 const patterns=[[/\b(stunt jumps?|unique jumps?)\b/,'help:stunt-jumps'],[/\b(golf pro)\b/,'golf-pro'],[/\b(mini[ -]?golf|minigolf)\b/,'minigolf'],[/\b(waink|wank)\b/,'waink'],[/\b(bags?|stashes)\b/,'bags'],[/\b(hidden packages?)\b/,'package'],[/\b(cards?)\b/,'card'],[/\b(legendary|unique animals?)\b/,'legendary'],[/\b(alligators?|gators?)\b/,'alligators'],[/\b(animals?|wildlife|hunting)\b/,'hunting'],[/\b(fishing|fish)\b/,'fishing'],[/\b(hoops?|basketball)\b/,'hoop'],[/\b(drones?)\b/,'drone'],[/\b(stunts?)\b/,'stunt'],[/\b(gyms?)\b/,'gyms'],[/\b(helipads?)\b/,'helipads'],[/\b(pool)\b/,'pool'],[/\b(loot boxes?)\b/,'loot'],[/\b(mod shops?)\b/,'mod-shops'],[/\b(pay n spray|pay.*spray)\b/,'paynspray'],[/\b(underwater discoveries|underwater sites)\b/,'underwater']];
 const match=patterns.find(([regex])=>regex.test(s));return match&&layers.some(l=>l.id===match[1])?match[1]:null;
}
