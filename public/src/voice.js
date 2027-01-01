/** Pure game command parsing, stable labels and explicit bounded local mutations. */
import {matchesLayer, resolveLayerRequest} from './layers.js';
import {distance} from './domain.js';
const norm=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
const STOP=new Set('i ve have already done completed complete marked mark found find show me the a an at near by in on of to for one location where is are can you please want need get go looking am trying this that spot'.split(' '));
const aliases=[
 [/\b(randy(?: s)?|collector cars?|contact cars?|vehicle requests?|spine the demand)\b/,'help:contact-cars'],
 [/\b(kingfishers?|illegal operations?)\b/,'help:illegal-operations'],
 [/\b(meditat(?:e|ion)(?: spots?)?)\b/,'meditation'],
 [/\b(petrol|gas|fuel) stations?\b/,'help:gas-stations'],
 [/\b(electric|ev) charg(?:ers?|ing)(?: points?)?\b/,'help:ev-chargers'],
 [/\b(kenton|relics?)\b/,'help:kenton-relics'],
 [/\b(strangers?|stranger events?)\b/,'event'],
 [/\b(shooting ranges?)\b/,'range'],
 [/\b(arcade(?: games?)?)\b/,'arcade'],
 [/\b(banks?|vaults?)\b/,'bank'],
 [/\b(safes?|safe codes?)\b/,'safe'],
 [/\b(flamingos?)\b/,'flamingo'],
 [/\b(underwater|oceanic discoveries)\b/,'underwater'],
 [/\b(races?|racing)\b/,'race'],
 [/\b(standout|unique|rare) vehicles?\b/,'help:standout-vehicles'],
 [/\b(rare|unique) animals?\b/,'help:rare-animals'],
 [/\b(basketball|hoops?)\b/,'hoop']
];
const letter=i=>{let n=i+1,s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26)}return s};
export function buildVoiceLabels(places){
 const groups=new Map(), labels=new Map();
 for(const p of places){const name=norm(p.name).replace(/\b(?:no|number)\s*\d+$/,'').trim();let key=name;
  if(p.layer==='gang'&&/kingfisher/.test(norm([name,...(p.tags||[])].join(' '))))key='kingfisher';else if(p.layer==='meditation')key='meditation';else if(p.sourceCategory==='contact-cars')key=norm(p.tags?.[0]||p.name);
  if(!key)continue;const row=groups.get(key)||[];row.push(p);groups.set(key,row);
 }
 for(const [key,group] of groups){group.sort((a,b)=>a.id.localeCompare(b.id));if(group.length>1)group.forEach((p,i)=>labels.set(p.id,{key,label:letter(i),display:(key==='kingfisher'?'Kingfisher':key==='meditation'?'Meditation':p.name)+' '+letter(i)}));}
 return labels;
}
export function voiceLayer(text,layers){
 const s=norm(text), match=aliases.find(([re,id])=>re.test(s)&&layers.some(l=>l.id===id));
 if(match)return match[1];
 const exact=layers.find(l=>norm(l.name)===s);if(exact)return exact.id;
 return resolveLayerRequest(s,layers);
}
function candidateScore(place,query,labels){
 const s=norm(query), alias=labels.get(place.id);
 const token=s.split(' ').filter(w=>w&&!STOP.has(w));
 const name=norm(place.name), searchable=norm([place.name,place.type,place.area,...(place.tags||[]),alias?.key,alias?.label,alias?.display].join(' '));
 if(!token.length)return 0;
 if(alias&&s.endsWith(norm(alias.key+' '+alias.label))&&s.includes(alias.key))return 1000;
 if(s===name)return 900;
 if(name&&s.includes(name))return 500+name.length;
 if(name.includes(s))return 300+s.length;
 const terms=token.filter(t=>searchable.split(' ').includes(t));
 if(!terms.length)return 0;
 return terms.length/token.length>=.5?terms.reduce((n,t)=>n+(name.includes(t)?12:5),0)+terms.length/token.length*10:0;
}
export function voiceCandidates(query,places,layers,labels,{completed=[],current=null,unvisited=false,weak=false}={}){
 const layer=voiceLayer(query,layers);let pool=layer?places.filter(p=>matchesLayer(p,layer)):places;
 const done=new Set(completed);if(unvisited)pool=pool.filter(p=>!done.has(p.id));
 const ranks=pool.map(p=>({p,score:candidateScore(p,query,labels)||(weak?norm([p.name,p.type,p.area,...(p.tags||[])].join(' ')).split(' ').filter(w=>w.length>=4&&norm(query).split(' ').includes(w)&&!STOP.has(w)).length:0)})).filter(x=>x.score>0);
 ranks.sort((a,b)=>b.score-a.score||(current?distance(a.p,current)-distance(b.p,current):a.p.id.localeCompare(b.p.id)));
 return ranks.slice(0,12);
}
function exactTarget(s,places,layers,labels){
 const q=norm(s), byLabel=places.filter(p=>{const a=labels.get(p.id);return a&&(q===norm(a.key+' '+a.label)||q===norm(a.display));});
 if(byLabel.length===1)return {place:byLabel[0]};
 const exact=places.filter(p=>norm(p.name)===q||norm(p.tags?.[0])===q);
 if(exact.length===1)return {place:exact[0]};if(exact.length>1)return {choices:exact};
 const ranked=voiceCandidates(s,places,layers,labels);if(ranked.length===1&&ranked[0].score>=300||ranked[0]?.score>=500&&(ranked[1]?.score??0)<ranked[0].score)return {place:ranked[0].p};
 return {choices:ranked.map(r=>r.p)};
}
export function parseVoiceCommand(input,{places,layers,labels,state,activeLayers,lastSelected=null}){
 const s=norm(input);
 if(!s)return {kind:'unknown'};
 if(/\b(?:hide|turn off|disable|clear)\s+(?:all\s+)?(?:map\s+)?(?:markers?|pins?|layers?)\b/.test(s))return {kind:'layers',ids:[]};
 if(/\b(?:show|turn on|enable)\s+all\s+(?:map\s+)?(?:markers?|pins?|layers?)\b/.test(s))return {kind:'layers',ids:layers.map(l=>l.id)};
 if(/\b(?:undo|revert)\b/.test(s))return {kind:'undo'};
 let correction=s.match(/^(?:i (?:incorrectly |wrongly )?marked |change |correct )?(.+?) (?:not|instead of) (.+)$/);
 // “B not A” / “B instead of A” means mark B, unmark A. Require explicit correction or two known labels.
 if(correction&&(/\b(marked|change|correct|instead)\b/.test(s)||correction[1].split(' ').length<6)){
    const lhs=correction[1].replace(/^.*\bit s /,'').replace(/^.*\bactually /,'');const rhs=/^[a-z]$/.test(correction[2])?lhs.replace(/ [a-z]$/,'')+' '+correction[2]:correction[2];const left=exactTarget(lhs,places,layers,labels),right=exactTarget(rhs,places,layers,labels);
    if(left.place&&right.place&&left.place.id!==right.place.id)return {kind:'progress',add:[left.place.id],remove:[right.place.id],description:'Correct tracked location'};
 }
 const mark=s.match(/^(?:i ve |i have |i )?(?:(?:already )?(done|completed|found|marked)|mark|complete|unmark|remove|not done|haven t completed)\s+(.+)$/);
 if(mark){const target=mark[2], unmark=/^(?:unmark|remove|not done|haven t)/.test(s);
   if(/^all\b/.test(target)){const layer=voiceLayer(target,layers);if(layer){const bulkLayers=/\bkenton\b/.test(target)&&!/(?:relic|treasure)s?\b/.test(target)?['help:kenton-relics','help:kenton-treasures']:[layer];const ids=places.filter(p=>bulkLayers.some(id=>matchesLayer(p,id))).map(p=>p.id);return {kind:'progress',add:unmark?[]:ids,remove:unmark?ids:[],description:(unmark?'Unmark ':'Mark ')+ids.length+' locations',confirm:true}}}
   if(/^(?:this|that)(?: one| location| marker)?$/.test(target)&&lastSelected)return {kind:'progress',add:unmark?[]:[lastSelected],remove:unmark?[lastSelected]:[],description:unmark?'Unmark location':'Mark location'};
   const r=exactTarget(target,places,layers,labels);if(r.place)return {kind:'progress',add:unmark?[]:[r.place.id],remove:unmark?[r.place.id]:[],description:unmark?'Unmark location':'Mark location'};
   return {kind:'ambiguous',ids:(r.choices||[]).map(p=>p.id),message:'Which precise location? Use its stable letter or open the pin. No progress changed.'};
 }
 const layer=voiceLayer(s,layers);
 if(/\b(next|another|nearest|closest)\b/.test(s)){
   const ids=layer?[layer]:[...activeLayers];if(!ids.length)return {kind:'unknown'};
   if(/\b(nearest|closest)\b/.test(s)&&!state.current)return {kind:'needs-position',layers:ids,message:'Tap your in-game position on the map to find the nearest location.'};
   const pool=places.filter(p=>ids.some(id=>matchesLayer(p,id))&&!state.completed.includes(p.id));
   pool.sort((a,b)=>state.current?distance(a,state.current)-distance(b,state.current)||a.id.localeCompare(b.id):a.id.localeCompare(b.id));
   return pool.length?{kind:'focus',ids:[pool[0].id],layers:ids,description:state.current?'Closest remaining location by straight-line distance':'Next unvisited location (set your position for nearest)'}:{kind:'ambiguous',ids:[],message:'No unvisited locations remain in that selection.'};
 }
 const generic=/^(?:show|find|where are|turn on|display|map)(?: me)?(?: all)?(?: the)?\s/.test(s);
 const ranked=voiceCandidates(s,places,layers,labels);
 if(layer==='help:gas-stations'&&/\b(gas|petrol|fuel) station\b/.test(s)){
   const qualifiers=s.split(' ').filter(w=>!STOP.has(w)&&!['gas','petrol','fuel','station','stations','turn','display','map'].includes(w));
   if(qualifiers.length&&!qualifiers.some(w=>places.some(p=>matchesLayer(p,layer)&&norm([p.name,...(p.tags||[])].join(' ')).split(' ').includes(w))))return {kind:'ambiguous',ids:[],message:'I could not find that named gas station. Try "show gas stations" or "show nearest gas station".'};
 }
 if(layer&&/^(?:show|turn on|display|map)\b/.test(s)&&/\b(?:all|spots|stations|ranges|markers|pins|locations|cars|vehicles|races|flamingos|banks|safes|hoops|stunts)\b/.test(s)&&!/(?:near|north|south|east|west|swamp)/.test(s))return {kind:'layers',ids:[layer]};
 if(ranked[0]?.score>=500&&(ranked[1]?.score??0)<ranked[0].score)return {kind:'focus',ids:[ranked[0].p.id],layers:layer?[layer]:[],description:'Matching community location'};
 if(layer&&(generic&&s.split(' ').length<=5||!ranked.length||s.split(' ').length<=3)&&!/(?:near|north|south|east|west|swamp)/.test(s))return {kind:'layers',ids:[layer]};
 if(ranked.length&&ranked[0].score>=22)return {kind:'ambiguous',ids:ranked.slice(0,6).map(r=>r.p.id),message:'Possible matches. Choose the correct in-game location.'};
 return {kind:'unknown',candidates:ranked.map(r=>r.p.id)};
}
export function applyProgress(completed,command,places){
 if(command.kind!=='progress')return [...completed];const known=new Set(places.map(p=>p.id)),done=new Set(completed);
 for(const id of command.remove||[])if(known.has(id))done.delete(id);
 for(const id of command.add||[])if(known.has(id))done.add(id);
 return [...done];
}
export function validateModelAction(raw,candidates,layers){
 if(!raw||typeof raw!=='object')return null;
 const ids=new Set(candidates.map(p=>p.id));const allowedLayers=new Set(layers.map(l=>l.id));
 // Model may suggest map navigation only. Mutations are deterministic, never model-generated.
 if(raw.action==='focus'&&typeof raw.id==='string'&&ids.has(raw.id))return {kind:'focus',ids:[raw.id],layers:[],description:'AI selected a community location; verify in-game.'};
 if(raw.action==='layer'&&typeof raw.id==='string'&&allowedLayers.has(raw.id))return {kind:'layers',ids:[raw.id]};
 return null;
}
