import {SPRITE_URL,SPRITE,referenceSprite,placeSprite,fallbackPath,spriteHtml} from './pins.js?v=5.2.8';
/* Original compact line icons. Single path registry shared by DOM and Canvas. */
const PATHS = {
 flag:'M4 20V4 M4 5h12l-3 4 3 4H4 M2 20h7',
 paw:'M8 15c-3 4 1 6 4 4 3 2 7 0 4-4l-2-2c-1-1-3-1-4 0z M5 9a2 3 0 1 0 0 .1 M10 5a2 3 0 1 0 0 .1 M15 5a2 3 0 1 0 0 .1 M19 9a2 3 0 1 0 0 .1',
 scan:'M4 9V4h5 M15 4h5v5 M20 15v5h-5 M9 20H4v-5 M5 12h14 M12 8v8',
 bag:'M4 8h16l1 12H3z M8 8V6a4 4 0 0 1 8 0v2 M3 12h18',
 box:'M3 7l9-4 9 4v11l-9 3-9-3z M3 7l9 4 9-4 M12 11v10',
 cards:'M3 5h12v15H3z M15 7l5 1-2 13-6-1 M6 12h6 M9 9v6',
 drone:'M12 12L4 4 M12 12l8-8 M12 12l8 8 M12 12l-8 8 M2 2h5v5H2z M17 2h5v5h-5z M17 17h5v5h-5z M2 17h5v5H2z M10 10h4v4h-4z',
 ball:'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20z M2 12h20 M12 2v20 M5 5c6 6 8 8 14 14 M19 5c-6 6-8 8-14 14',
 ramp:'M2 20h20 M2 18l7-6h3 M11 9l2-4 6-3 3 3-1 4-7 4z M15 12l.5-.5 M21 8l.5-.5',
 car:'M3 12l2-6h14l2 6v7H3z M4 12h16 M6 16h2 M16 16h2 M6 19v2 M18 19v2',
 fish:'M4 12c4-6 9-6 13 0-4 6-9 6-13 0z M17 12l5-4v8z M8 11h.2',
 water:'M2 7c3 0 3 3 5 3s3-3 5-3 3 3 5 3 3-3 5-3 M2 14c3 0 3 3 5 3s3-3 5-3 3 3 5 3 3-3 5-3',
 book:'M3 4h8c1 0 1 2 1 2s0-2 1-2h8v15h-8l-1 2-1-2H3z M12 6v15',
 flamingo:'M7 20h8 M11 20v-6 M11 14c-5-1-7-6-3-8 1-1 4 0 4 2l1 4c2-1 5-1 5-4s-1-4-4-4 M8 6l-4 1 3 2',
 sun:'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10z M12 2v3 M12 19v3 M2 12h3 M19 12h3 M4 4l2 2 M18 18l2 2 M20 4l-2 2 M6 18l-2 2',
 bridge:'M2 18h20 M3 18V8h18v10 M5 18c0-8 14-8 14 0 M2 8h20',
 game:'M5 8h14l3 9c0 2-2 3-4 1l-3-3H9l-3 3c-2 2-4 1-4-1z M5 12h6 M8 9v6 M16 11h.1 M19 14h.1',
 meteor:'M3 3l6 4 3 4 M7 2l5 4 3 4 M2 7l5 5 M11 15l2-5 7 1 2 6-4 5-6-2z M15 13l2 2 M18 18l1-1',
 gem:'M3 9l5-5h8l5 5-9 12z M3 9h18 M8 4l4 17 4-17',
 chest:'M3 9h18v11H3z M3 9V7l3-3h12l3 3v2 M3 13h18 M10 12h4v5h-4z',
 watch:'M9 2h6l1 5 M16 17l-1 5H9l-1-5 M12 6a6 6 0 1 0 0 12 6 6 0 0 0 0-12z M12 9v3l2 1',
 shirt:'M8 3l4 3 4-3 6 5-4 4-2-2v11H8V10l-2 2-4-4z',
 bottle:'M9 2h6v5l3 4v10H6V11l3-4z M6 14h12',
 art:'M3 4h18v16H3z M4 18l6-7 4 4 3-3 4 5 M16 8h.1',
 train:'M5 4h14v14H5z M5 9h14 M9 4v5 M15 4v5 M8 15h.1 M16 15h.1 M8 18l-2 4 M16 18l2 4',
 store:'M3 9l2-5h14l2 5v3H3z M5 12v9h14v-9 M10 21v-5h4v5',
 food:'M4 3v7a3 3 0 0 0 6 0V3 M7 3v18 M19 3c-4 2-4 6-4 10h4 M19 3v18',
 building:'M3 21h18 M6 21V4h12v17 M9 8h.1 M15 8h.1 M9 12h.1 M15 12h.1 M11 21v-4h2v4',
 pin:'M12 22s8-8 8-13a8 8 0 0 0-16 0c0 5 8 13 8 13z M12 6a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
 trophy:'M7 3h10v7c0 3-2 5-5 5s-5-2-5-5z M7 5H3v3c0 3 2 4 4 4 M17 5h4v3c0 3-2 4-4 4 M12 15v5 M7 21h10',
 target:'M12 2a10 10 0 1 0 0 20 10 10 0 1 0 0-20z M12 7a5 5 0 1 0 0 10 5 5 0 1 0 0-10z M12 11v2',
 lock:'M5 10h14v11H5z M8 10V6a4 4 0 0 1 8 0v4 M12 14v3',
 money:'M2 6h20v12H2z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z M5 12h.1 M19 12h.1',
 star:'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1z',
 plane:'M12 2v20 M2 12l10-4 10 4 M8 20l4-3 4 3',
 parachute:'M2 10a10 8 0 0 1 20 0z M2 10l10 9 10-9 M12 19v3',
 headphones:'M3 12a9 9 0 0 1 18 0 M3 12h4v8H3z M17 12h4v8h-4z',
 bolt:'M13 2L4 14h7l-1 8L20 9h-8z',
 station:'M5 21V4h10v17 M3 21h14 M7 6h6v6H7z M15 9h3l2 3v6c0 2-3 2-3 0v-3 M18 9v3h2',
 stranger:'M12 21h.1 M7 7a5 5 0 1 1 8 4c-2 1-3 2-3 5',
 cross:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6z',
 };
const KEYS={minigolf:'flag','golf-pro':'trophy',waink:'scan',bags:'bag',package:'bag',loot:'box',scoop:'box',hunting:'paw',bret:'paw',fishing:'fish',card:'cards',drone:'drone',hoop:'ball',stunt:'ramp',race:'flag',underwater:'water',magazine:'book',flamingo:'flamingo',meditation:'sun',bridge:'bridge',arcade:'game',meteorite:'meteor',treasure:'chest',doubloon:'money',vehicle:'car',transport:'train',shop:'store',food:'food',leisure:'trophy',watch:'watch',clothing:'shirt',bottle:'bottle',bookswap:'book',streetart:'art',mural:'art',range:'target',knife:'plane',basejump:'parachute',playlist:'headphones',safe:'lock',towatm:'money',bank:'money',store:'store',payday:'money',fence:'car',smash:'gem',gang:'target',weapon:'target',kittylab:'bolt',safehouse:'building',civic:'cross',building:'building',hotel:'building',nature:'paw',easteregg:'star',event:'star','base:Explore':'pin','base:Transport':'train','base:Activities':'trophy','base:Vehicles':'car','base:Food & stay':'food','base:Shops':'store','base:Landmarks':'building'};
const HELP_KEYS={'help:gas-stations':'station','help:ev-chargers':'bolt','help:contacts':'stranger','help:contact-cars':'car','help:standout-vehicles':'car','help:illegal-operations':'target','help:criminal-compounds':'target','help:meditations':'sun','help:kenton-relics':'chest','help:kenton-treasures':'water','help:rare-animals':'paw','help:arcade':'game','help:shooting-ranges':'target','help:banks':'money','help:underwater':'water','help:safes':'lock','help:race-challenges':'flag','help:races':'flag','help:fishing':'fish','help:basketball':'ball','help:stunt-jumps':'ramp','help:hidden-packages':'bag'};
export const iconPath=id=>PATHS[HELP_KEYS[id]||KEYS[id]||(id.startsWith('card-set:')?'cards':id.startsWith('waink-type:')?'scan':({pool:'ball','parking-garages':'car','vehicle-garages':'car',gyms:'trophy','train-stations':'train','mod-shops':'car',paynspray:'car',hair:'store',clothes:'shirt',ammu:'target',helipads:'plane',grocery:'store',alligators:'paw',legendary:'paw','black-hole':'water',oceanarium:'water',rally:'flag'})[id])||'pin'];
export const iconForPlace=p=>p.sourceCategory&&HELP_KEYS['help:'+p.sourceCategory]?'help:'+p.sourceCategory:p.layer||'base:'+p.category;
export const iconSvg=id=>spriteHtml(id)||'<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false"><path d="'+fallbackPath(id)+'" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const ICON_CACHE=new Map();
const atlas=typeof Image==='undefined'?null:new Image();if(atlas)atlas.src=SPRITE_URL;
export function onIconAtlasReady(fn){if(atlas&&!atlas.complete)atlas.addEventListener('load',fn,{once:true});}
export function drawReferencePin(c,p,x,y,width=28){
 const key=placeSprite(p),region=key&&SPRITE[key];if(!region||!atlas?.complete||!atlas.naturalWidth)return false;
 const h=width*region.height/region.width;c.drawImage(atlas,region.x,region.y,region.width,region.height,x-width/2,y-h,width,h);return true;
}
export function drawIcon(c,p,x,y,size){
 const key=iconForPlace(p);let path=ICON_CACHE.get(key);if(!path){path=new Path2D(fallbackPath(key));ICON_CACHE.set(key,path)}
 c.save();c.translate(x-size/2,y-size/2);c.scale(size/24,size/24);c.strokeStyle='#10222e';c.lineWidth=2.1;c.lineCap='round';c.lineJoin='round';c.stroke(path);c.restore();
}

/** The same licence-backed icon used on the map identifies each guide and challenge. */
const challengeIcons={Combat:'weapon',Criminal:'gang',Exploration:'building',Fitness:'gyms',Shopping:'shop',Sports:'hoop',Survival:'hunting',Vehicle:'vehicle','100% checklist':'treasure'};
export const challengeIcon=g=>g?.mapLayers?.find(id=>referenceSprite(id))||challengeIcons[g?.category]||'building';
export const categoryIcon=name=>challengeIcons[name]||'building';
const UI_PATHS={
 map:'M3 5l6-2 6 3 6-2v15l-6 2-6-3-6 2z M9 3v15 M15 6v15',
 progress:'M9 6h12 M9 12h12 M9 18h12 M3 6l1 1 2-2 M3 12l1 1 2-2 M3 18l1 1 2-2',
 route:'M6 4a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M18 16a2 2 0 1 0 0 4a2 2 0 1 0 0-4 M6 8v3q0 3 3 3h6q3 0 3 2',
 captures:'M3 6h4l2-3h6l2 3h4v15H3z M12 10a4 4 0 1 0 0 8a4 4 0 1 0 0-8',
 eye:'M2 12S6 5 12 5s10 7 10 7-4 7-10 7S2 12 2 12z M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6',
 'eye-off':'M3 3l18 18 M10 5q7-2 12 7-1 2-3 4 M14 19q-7 2-12-7 1-2 4-5 M9 9a4 4 0 0 0 6 6',
 'show-all':'M3 4h6v6H3z M15 4h6v6h-6z M3 14h6v6H3z M15 14h6v6h-6z',
 'hide-all':'M3 4h6v6H3z M15 4h6v6h-6z M3 14h6v6H3z M15 14h6v6h-6z M3 3l18 18'
};
export const uiIcon=id=>'<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false"><path d="'+(UI_PATHS[id]||UI_PATHS.map)+'" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
