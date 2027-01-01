import {COLORS, CATEGORIES} from './domain.js';
export const OPEN_SOURCE='https://github.com/fbritoferreira/gta6';
export const QUICK_LAYERS=['minigolf','waink','bags','hunting','card','drone','hoop','stunt'];
const glyphs={minigolf:'⚑',waink:'◎',bags:'▣',package:'▣',loot:'□',hunting:'♣',fishing:'≈',bret:'◇',card:'▤',drone:'✛',hoop:'◉',stunt:'↗',race:'⚐',underwater:'≋',magazine:'▥',flamingo:'✿',meditation:'☼',bridge:'∩',arcade:'▦',meteorite:'◇',treasure:'◆',vehicle:'▰',transport:'↔',shop:'▢',food:'●',leisure:'★',watch:'◷',clothing:'♢',bottle:'♧',bookswap:'▥',streetart:'✦',mural:'✦'};
const baseIcons={'Explore':'◆','Transport':'↔','Activities':'★','Vehicles':'▰','Food & stay':'●','Shops':'▢','Landmarks':'⌖'};
export function normalizeImported(data){
 return (data?.places||[]).filter(p=>typeof p.id==='string'&&p.id.startsWith('O-')&&typeof p.name==='string'&&Number.isFinite(p.x)&&Number.isFinite(p.y)&&Math.abs(p.x)<=16384&&Math.abs(p.y)<=16384).map(p=>({...p,tags:Array.isArray(p.tags)?p.tags:typeof p.tags==='string'?[p.tags]:[]}));
}
export function layerCatalogue(data){
 return [...CATEGORIES.filter(c=>c!=='All').map(c=>({id:'base:'+c,name:c,group:'Landmarks',colour:COLORS[c]})),...(data?.layers||[]).filter(l=>typeof l.id==='string'&&typeof l.name==='string'),{id:'bags',name:'Bags / stashes',group:'Collectibles',colour:'#ffc67a'},{id:'golf-pro',name:'Golf Pro courses',group:'Challenges',colour:'#f9ce65'}];
}
export function matchesLayer(p,id){
 if(id.startsWith('base:'))return !p.layer&&p.category===id.slice(5);
 if(id==='bags')return p.layer==='package'&&/\b(bags?|stash|packets?|duffel)\b/i.test(p.name);
 if(id==='golf-pro')return p.layer==='minigolf'&&['O-mini-golf-002','O-mini-golf-003'].includes(p.id);
 return p.layer===id;
}
export function selectLayers(places,active){return places.filter(p=>[...active].some(id=>matchesLayer(p,id)));}
export function pinStyle(p){return {symbol:glyphs[p.layer]||baseIcons[p.category]||'•',colour:COLORS[p.category]||'#d1e8ed'};}
export function relatedChallenges(p){
 if(p.layer==='minigolf')return p.id==='O-mini-golf-001'?['minigolf-completion']:['minigolf-completion','golf-rookie','golf-pro','golf-double'];
 const map={waink:['waink','waink-four'],card:['county-cards'],underwater:['underwater'],hoop:['basketball-pro'],drone:['drone-trials']};
 return map[p.layer]||[];
}
