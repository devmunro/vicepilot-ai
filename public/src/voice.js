/** Pure game command parsing, stable labels and explicit bounded local mutations. */
import {matchesLayer, resolveLayerRequest} from './layers.js';
import {distance,GUIDES} from './domain.js';
const norm=s=>String(s??'').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,' ').trim();
// Speech recognition often emits repeated cardinals and splits compound words.
// Normalize only command fillers and clearly directional superlatives, not place names.
export function normalizeVoice(input){
 let s=norm(input).replace(/\b(?:uh|um|erm|hmm|ah|er|please)\b/g,' ').replace(/\s+/g,' ').trim();
 // Remove conversational lead-ins only; preserve e.g. a named business that includes 'Okay'.
 s=s.replace(/^(?:(?:okay|ok|yeah|right|well|so)\s+)+/,'').replace(/\s+(?:for me|for us|thank you|thanks)$/,'');
 // ASR can mistake 'south' for self/sell/souf. Correct only a directional
 // superlative tied directly to a generic fuel-service noun, not a proper name.
 const fuel='(?:petrol|gas|fuel) (?:stations?|pumps?|stops?)|garages?';
 s=s.replace(new RegExp('\\b(?:most (?:self|sell|souf|southf|sowth)|(?:self|sell|souf|southf|sowth) ?most)(?= (?:'+fuel+')\\b)','g'),'southmost');
 for(const d of ['north','south','east','west']){
   // Recognizer occasionally merges "southmost" into "Southface". Only reinterpret
   // this disfluency before generic map categories, not an unrelated named place.
   s=s.replace(new RegExp('\\b'+d+'\\s*face(?=\\s+(?:petrol|gas|fuel)\\s+(?:stations?|pumps?)|\\s+garages?)','g'),d+'most');
   s=s.replace(new RegExp('\\b(?:'+d+'\\s+'+d+'|'+d+'(?:ern)?\\s+most|most\\s+'+d+'(?:ern)?|'+d+'(?:ern)?(?:est|ist|most))\\b','g'),d+'most');
   s=s.replace(new RegExp('\\b'+d+'most\\s+'+d+'(?:ern)?\\b','g'),d+'most');
 }
 return s;
}
const STOP=new Set('i ve have already done completed complete marked mark found find show me the a an at near by in on of from to for one location where is are can you please want need get go looking am trying this that spot'.split(' '));
const aliases=[
 [/\b(?:meteorites?|meteor fragments?|meteorite fragments?|space rocks?)\b/,'meteorite'],
 [/\b(?:stunt jumps?|unique jumps?)\b/,'help:stunt-jumps'],
 [/\b(?:base jumps?|parachut(?:e|ing))\b/,'basejump'],
 [/\b(?:knife flights?|knife edge flights?)\b/,'knife'],
 [/\b(?:under (?:the )?bridges?|bridge flights?)\b/,'bridge'],
 [/\b(?:waink|wank)(?: scans?)?\b/,'waink'],
 [/\b(?:mini golf|minigolf|putt putt)\b/,'minigolf'],
 [/\b(?:golf pro)\b/,'golf-pro'],
 [/\b(?:bags?|stashes|duffels?)\b/,'bags'],
 [/\b(?:hidden packages?|collectible packages?)\b/,'package'],
 [/\b(?:collectible cards?|trading cards?)\b/,'card'],
 [/\b(?:drone time trials?|drone races?)\b/,'drone'],
 [/\b(?:bus stops?|bus stations?|bus shelters?)\b/,'bus-stops'],
 [/\b(?:train|rail|railway) stations?\b/,'train-stations'],
 [/\b(?:gyms?|fitness centres?)\b/,'gyms'],
 [/\b(?:alligators?|gators?)\b/,'alligators'],
 [/\b(?:fishing spots?|fishing locations?|fish)\b/,'fishing'],
 [/\b(?:amm[u]? nation|gun shops?|weapon shops?)\b/,'ammu'],
 [/\b(?:petrol|gas|fuel) stops?\b/,'help:gas-stations'],
 [/\b(randy(?: s)?|collector cars?|contact cars?|vehicle requests?|spine the demand)\b/,'help:contact-cars'],
 [/\b(kingfishers?|illegal operations?)\b/,'help:illegal-operations'],
 [/\b(meditat(?:e|ion)(?: spots?)?)\b/,'meditation'],
 [/\b(?:petrol|gas|fuel) (?:stations?|pumps?)\b|\b(?:fill up|fuel up|refuel|petrol station|gas station)\b/,'help:gas-stations'],
 [/\b(?:parking|multi storey|car park) garages?\b/,'parking-garages'],
 [/\b(?:vehicle|storage|personal|player|safehouse|car storage) garages?\b/,'vehicle-garages'],
 [/\b(?:auto care|auto repair|repair garages?|mechanics?|mod shops?|vehicle repair|car repair)\b/,'mod-shops'],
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
 const s=normalizeVoice(text), match=aliases.find(([re,id])=>re.test(s)&&layers.some(l=>l.id===id));
 if(match)return match[1];
 // UK conversational use: a bare garage / nearest garage means a petrol station.
 // Specific named, storage, parking and repair garages are not silently relabelled.
 const garageWords=s.split(' ').filter(w=>!STOP.has(w)&&!['garage','garages','nearest','closest','next','another','nearest','closest','turn','display','map','locate','give','us','tell','about','take','drive','navigate','direct','lead','help','point','all','some','nearby','near','around','not','unvisited','remaining','northernmost','northernist','northmost','north','northern','southernmost','southernist','southmost','south','southern','easternmost','easternist','eastmost','east','eastern','westernmost','westernist','westmost','west','western','most','farthest','furthest','northerly','southerly','easterly','westerly','highest','top','bottom','leftmost','rightmost','one','there','here','right','okay','yeah'].includes(w));
 if(/\bgarages?\b/.test(s)&&garageWords.length===0&&layers.some(l=>l.id==='help:gas-stations'))return 'help:gas-stations';
 const categoryText=s.replace(/^(?:(?:show|find|display|map|where are|turn on)(?: me)?\s+)?(?:(?:all|the)\s+)*/,'').replace(/\s+(?:locations?|markers?|pins?|on the map)$/,'').trim();
 const exact=layers.filter(l=>norm(l.name)===categoryText);if(exact.length===1)return exact[0].id;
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
/** A bounded shortlist gives Gemini coordinate evidence, even for misheard
 * direction words that produced weak lexical matches or no direct name. */
export function modelCandidates(query,places,layers,labels){
 const layer=voiceLayer(query,layers),pool=layer?places.filter(p=>matchesLayer(p,layer)):places;
 const ranked=voiceCandidates(normalizeVoice(query),places,layers,labels,{weak:true}).map(r=>r.p);
 const output=[],seen=new Set();const add=p=>{if(p&&!seen.has(p.id)&&output.length<12){output.push(p);seen.add(p.id);}};
 if(layer&&pool.length){
   // Preserve strongest name hits, while guaranteeing top/bottom/left/right
   // exemplars for uncertain directional requests. Never fabricate coordinates.
   ranked.slice(0,4).forEach(add);
   for(const [axis,sign] of [['x',1],['x',-1],['y',1],['y',-1]]){
     let best=null;for(const p of pool)if(Number.isFinite(p[axis])&&(!best||sign*p[axis]<sign*best[axis]||p[axis]===best[axis]&&p.id.localeCompare(best.id)<0))best=p;
     add(best);
   }
 }
 ranked.forEach(add);return output;
}
export function bestLayerForPlace(p,layers){
 if(!p)return null;
 return ['help:'+p.sourceCategory,p.layer,'base:'+p.category].find(id=>id&&layers.some(l=>l.id===id))||null;
}
function knownAnchor(name,places,labels){
 let q=norm(name).replace(/^the /,'');
 if(/^(?:(?:chapter (?:2|two) )motel|jason(?: s)? motel|motel (?:in|from) chapter (?:2|two)|jason(?: s)? motel in chapter (?:2|two))$/.test(q))q='starlet motel';
 const exact=places.filter(p=>[norm(p.name),norm(String(p.name).split(',')[0]),norm(labels.get(p.id)?.display)].some(n=>n&&n.replace(/^the /,'')===q));
 if(exact.length===1)return {place:exact[0]};
 // A vague region has no exact fictional coordinate. Do not infer one from arbitrary POIs.
 if(exact.length>1)return {choices:exact.slice(0,6)};
 return {choices:[]};
}
export function parseManualPosition(input,places,labels){
 const s=normalizeVoice(input),m=s.match(/^(?:set|place|position|put) (?:my (?:character|player|position|location|game pin)|me|jason|lucia|player|character|myself)(?: (?:at|near|by|in|on|to))+(.*)$/);
 if(!m)return null;
 const name=m[1].replace(/^(?:the|at|near|by)\s+/,'').trim();
 if(!name)return {kind:'ambiguous',ids:[],message:'Name a mapped landmark for your manual game position.'};
 const pegassi=/\b(?:pegassi|pegasi|pagassi|pagasi)\b/.test(name)&&/\b(?:towers?|residences?)\b/.test(name);
 let result;
 if(pegassi){
   const card=/\bnorth\b/.test(name)?'north':/\bsouth\b/.test(name)?'south':null;
   const candidates=places.filter(p=>/^pegassi residences (north|south) tower$/i.test(p.name)&&(!card||norm(p.name).includes(card)));
   result=candidates.length===1?{place:candidates[0]}:{choices:candidates};
 }else result=knownAnchor(name,places,labels);
 if(result.place)return {kind:'position',ids:[result.place.id],description:'Manual game position'};
 if(result.choices?.length)return {kind:'position-choice',ids:result.choices.map(p=>p.id),message:'Choose the exact landmark to set your manual game position. No position changed yet.'};
 return {kind:'ambiguous',ids:[],message:'No exact mapped landmark in this view. Try its full name or use Set position.'};
}
function resolveRelative(s,context){
 const {places,layers,labels,state,lastSelected,mapCentre}=context;
 const m=s.match(/^(.+?)\s+(?:(north|south|east|west)(?:ern)? of|next to|across (?:the )?(?:road|street) from|beside|(?:nearest|closest) to|near|close to|to|from)\s+(.+)$/);
 if(!m)return null;
 const [_,target,direction,ref]=m;
 if(!direction&&!/\b(?:nearest|closest|near|nearby|close|next to|beside|across)\b/.test(s))return null;
 // Prevent generic movement verbs from being treated as a landmark reference.
 if(/^(?:show|find|take|lead|navigate|go)(?: me| us)?$/.test(target))return null;
 const layer=voiceLayer(target,layers);if(!layer)return null;
 const dir=direction&&({north:['y',1],south:['y',-1],east:['x',1],west:['x',-1]}[direction]);
 const relativeSelf=/^(?:me|here|my (?:position|pin))$/.test(ref);
 const relativePrevious=/^(?:that|there|it|that (?:place|location|station|pin|one))$/.test(ref);
 const anchor=relativeSelf?{place:state.current||mapCentre}:relativePrevious?{place:places.find(p=>p.id===lastSelected)}:knownAnchor(ref,places,labels);
 if(!anchor.place)return {kind:'ambiguous',ids:anchor.choices?.map(p=>p.id)||[],message:relativePrevious?'Choose a location first, then ask what is near it.':relativeSelf?'Set your in-game position first.':'Which mapped landmark do you mean? Say its exact name.'};
 const origin=anchor.place,done=new Set(state.completed);
 const pool=places.filter(p=>matchesLayer(p,layer)&&p.id!==origin.id&&(!dir||dir[1]*(p[dir[0]]-origin[dir[0]])>0)&&(!/\b(?:unvisited|not found|remaining)\b/.test(target)||!done.has(p.id))).sort((a,b)=>distance(a,origin)-distance(b,origin)||a.id.localeCompare(b.id));
 if(!pool.length)return {kind:'ambiguous',ids:[],message:'No mapped matches in that direction.'};
 const originName=relativeSelf?(state.current?'your manual game pin':'map centre (not PS5 position)'):origin.name;
 return {kind:'focus',ids:[pool[0].id],layers:[layer],description:'Nearest '+(layer==='help:gas-stations'?'petrol station':layer==='bus-stops'?'bus stop':'location')+(direction?' '+direction+' of ':' to ')+originName,anchorId:origin.id||null};
}
export function nearbyDiscoveries(origin,places,completed=[],radius=250){
 if(!origin)return [];
 const allowed=new Set(['stunt','magazine','card','package','treasure','safe','loot','waink','flamingo','meteorite','underwater','bridge','knife','basejump']);
 const done=new Set(completed);const ranked=places.filter(p=>p.id!==origin.id&&!done.has(p.id)&&allowed.has(p.layer)).map(p=>({p,metres:distance(p,origin)})).filter(r=>r.metres<=radius).sort((a,b)=>a.metres-b.metres||a.p.id.localeCompare(b.p.id));
 // Prioritise a named challenge and nearby magazine/collectible when present; never claim an exact game requirement.
 const chosen=[],seen=new Set(),kind=p=>p.layer==='magazine'&&/comic/i.test(p.type||'')?'comic':p.layer;
 for(const layer of ['comic','stunt','magazine']){const row=layer==='stunt'?(ranked.find(r=>kind(r.p)===layer&&norm(r.p.name)!=='stunt jump')||ranked.find(r=>kind(r.p)===layer)):ranked.find(r=>kind(r.p)===layer);if(row){chosen.push(row);seen.add(layer)}}
 for(const row of ranked){if(chosen.length>=3)break;const key=kind(row.p);if(!seen.has(key)){chosen.push(row);seen.add(key)}}
 return chosen.sort((a,b)=>a.metres-b.metres);
}
export function parseChallengeProgress(s,places,guides=GUIDES){
 const m=s.match(/^(?:i ve |i have |i )?(?:(already )?(done|completed|found|marked)|mark|complete|unmark|remove)\s+(.+)$/);
 if(!m)return null;
 const raw=m[3],unmark=/^(?:unmark|remove)/.test(s),explicit=/\b(?:challenge|challenges|as complete|complete|completed)\b/.test(raw);
 let target=raw.replace(/^(?:the )?(?:challenge|challenges) /,'').replace(/ (?:as )?(?:complete|completed)$/,'').replace(/ (?:challenge|challenges)$/,'').trim();
 const exact=t=>guides.filter(g=>g.official&&norm(g.title)===t);
 const number=target.match(/^(\d+) (?:of )?(.+)$/);if(number)target=number[2];
 const terms=target.split(/ (?:and|plus) /);
 const whole=exact(target);const matches=whole.length?[whole]:terms.map(t=>{const hit=exact(t);return hit.length||!explicit?hit:guides.filter(g=>g.official&&g.keywords?.some(k=>norm(k)===t))});
 if(!matches.some(x=>x.length))return explicit&&/\bchallenges?\b/.test(raw)?{kind:'ambiguous',ids:[],message:'Use an exact challenge name. No progress changed.'}:null;
 if(matches.some(x=>x.length!==1)||number&&matches.length!==1)return {kind:'ambiguous',ids:[],message:'Name each challenge exactly. No progress changed.'};
 const entries=matches.map(x=>x[0]);
 if(!explicit&&places.some(p=>entries.some(g=>norm(p.name)===norm(g.title))))return {kind:'ambiguous',ids:[],message:'Say “mark '+entries[0].title+' challenge complete” or choose the location pin.'};
 const n=number?Number(number[1]):null;if(n!==null&&(!Number.isSafeInteger(n)||n<0||n>entries[0].goal||unmark))return {kind:'ambiguous',ids:[],message:'Enter a challenge count between 0 and '+entries[0].goal+'. No progress changed.'};
 return {kind:'challenge-progress',updates:entries.map(g=>({id:g.id,value:unmark?0:n??g.goal})),description:(unmark?'Unmarked ':number?'Set challenge progress: ':'Completed ')+entries.map(g=>g.title+(number?' '+n+'/'+g.goal:'')).join(', '),confirm:entries.length>1};
}
function broadDirectionalClue(s,{places,layers,labels}){
 const directions=[[/\b(?:left(?: hand)? side|west(?:ern)? (?:side|part|half))\b/,'west','x',-1],[/\b(?:right(?: hand)? side|east(?:ern)? (?:side|part|half))\b/,'east','x',1],[/\b(?:top(?: side)?|north(?:ern)? (?:side|part|half)) (?:of|on) (?:the )?map\b/,'north','y',1],[/\b(?:bottom(?: side)?|south(?:ern)? (?:side|part|half)) (?:of|on) (?:the )?map\b/,'south','y',-1]];
 const match=directions.find(([re])=>re.test(s));if(!match)return null;
 const [re,label,axis,sign]=match;
 const target=s.replace(re,' ').replace(/\b(?:map|side|of|on|in|the|hand|show|find|me|a|an|there|is|are|where|can|you|please|located|at|to)\b/g,' ').replace(/\s+/g,' ').trim();
 if(!target)return {kind:'ambiguous',ids:[],message:'What are you looking for on the '+label+' side?'};
 const ranked=voiceCandidates(target,places,layers,labels).filter(r=>sign*r.p[axis]>0);
 if(!ranked.length)return {kind:'ambiguous',ids:[],message:'No sourced “'+target+'” match on the '+label+' side.'};
 const unique=[];for(const r of ranked){if(!unique.some(p=>norm(p.name)===norm(r.p.name)&&distance(p,r.p)<30))unique.push(r.p);if(unique.length===6)break;}
 return {kind:'ambiguous',ids:unique.map(p=>p.id),message:'Possible '+target+' matches on the '+label+' side. Choose the correct pin.'};
}
export function parseVoiceCommand(input,{places,layers,labels,state,activeLayers,lastSelected=null,mapCentre=null}){
 const s=normalizeVoice(input);
 if(!s)return {kind:'unknown'};
 const manual=parseManualPosition(input,places,labels);if(manual)return manual;
 if(/^(?:how (?:do|can|should) (?:i|we)|how to|give me a guide|explain the challenge)\b/.test(s))return {kind:'guide'};
 if(/\b(?:hide|turn off|disable|clear)\s+(?:all\s+)?(?:map\s+)?(?:markers?|pins?|layers?|icons?|flags?)\b/.test(s)||/^(?:hide|clear) all$/.test(s))return {kind:'layers',ids:[],global:true};
 if(/\b(?:show|turn on|enable)\s+all\s+(?:map\s+)?(?:markers?|pins?|layers?|icons?|flags?)\b/.test(s)||/^show all$/.test(s))return {kind:'layers',ids:layers.map(l=>l.id),global:true};
 if(/\b(?:undo|revert)\b/.test(s))return {kind:'undo'};
 if(/^(?:show (?:me )?(?:it|that|that (?:place|location|one|pin)|the same (?:place|location|one|pin)) again|where was (?:it|that)|show again)$/.test(s)){
  const p=places.find(p=>p.id===lastSelected);if(!p)return {kind:'ambiguous',ids:[],message:'Choose a location first, then say “show it again”.'};
  const layer=bestLayerForPlace(p,layers);return {kind:'focus',ids:[p.id],layers:layer?[layer]:[],description:'Showing previous location'};
 }

 let correction=s.match(/^(?:i (?:incorrectly |wrongly )?marked |change |correct )?(.+?) (?:not|instead of) (.+)$/);
 // “B not A” / “B instead of A” means mark B, unmark A. Require explicit correction or two known labels.
 if(correction&&(/\b(marked|change|correct|instead)\b/.test(s)||correction[1].split(' ').length<6)){
    const lhs=correction[1].replace(/^.*\bit s /,'').replace(/^.*\bactually /,'');const rhs=/^[a-z]$/.test(correction[2])?lhs.replace(/ [a-z]$/,'')+' '+correction[2]:correction[2];const left=exactTarget(lhs,places,layers,labels),right=exactTarget(rhs,places,layers,labels);
    if(left.place&&right.place&&left.place.id!==right.place.id)return {kind:'progress',add:[left.place.id],remove:[right.place.id],description:'Correct tracked location'};
 }
 const challenge=parseChallengeProgress(s,places);if(challenge)return challenge;
 const mark=s.match(/^(?:i ve |i have |i )?(?:(?:already )?(done|completed|found|marked)|mark|complete|unmark|remove|not done|haven t completed)\s+(.+)$/);
 if(mark){const target=mark[2], unmark=/^(?:unmark|remove|not done|haven t)/.test(s);
   if(/^all\b/.test(target)){const layer=voiceLayer(target,layers);if(layer){const bulkLayers=/\bkenton\b/.test(target)&&!/(?:relic|treasure)s?\b/.test(target)?['help:kenton-relics','help:kenton-treasures']:[layer];const ids=places.filter(p=>bulkLayers.some(id=>matchesLayer(p,id))).map(p=>p.id);return {kind:'progress',add:unmark?[]:ids,remove:unmark?ids:[],description:(unmark?'Unmark ':'Mark ')+ids.length+' locations',confirm:true}}}
   if(/^(?:this|that)(?: one| location| marker)?$/.test(target)&&lastSelected)return {kind:'progress',add:unmark?[]:[lastSelected],remove:unmark?[lastSelected]:[],description:unmark?'Unmark location':'Mark location'};
   const r=exactTarget(target,places,layers,labels);if(r.place)return {kind:'progress',add:unmark?[]:[r.place.id],remove:unmark?[r.place.id]:[],description:unmark?'Unmark location':'Mark location'};
   return {kind:'ambiguous',ids:(r.choices||[]).map(p=>p.id),message:'Which precise location? Use its stable letter or open the pin. No progress changed.'};
 }
 const clue=broadDirectionalClue(s,{places,layers,labels});if(clue)return clue;
 const landmarkRelative=resolveRelative(s,{places,layers,labels,state,lastSelected,mapCentre});if(landmarkRelative)return landmarkRelative;
 const layer=voiceLayer(s,layers);
 if(layer==='meteorite'&&/^(?:(?:show|find|display|map|turn on|where are)(?: me)?\s+)?(?:(?:all|the)\s+)*(?:meteorites?|meteor fragments?|meteorite fragments?|space rocks?)(?:\s+(?:locations?|markers?|pins?|on the map))?$/.test(s))return {kind:'layers',ids:[layer]};
 if(layer==='help:stunt-jumps'&&/^(?:(?:show|find|display|map|turn on|where are)(?: me)?\s+)?(?:(?:all|the)\s+)*(?:stunt|unique) jumps?(?:\s+(?:locations?|markers?|pins?|on the map))?$/.test(s))return {kind:'layers',ids:[layer]};
 const directions=[['north','Northernmost','y',-1],['south','Southernmost','y',1],['east','Easternmost','x',-1],['west','Westernmost','x',1]];
 const explicit=directions.filter(([d])=>new RegExp('\\b(?:'+d+'most|(?:farthest|furthest) '+d+'|most '+d+'erly)\\b').test(s));
 if(/\b(?:highest|top)\b.*\b(?:on|of|in) (?:the )?map\b|\btopmost\b/.test(s))explicit.push(directions[0]);
 if(/\brightmost\b/.test(s))explicit.push(directions[2]);
 if(/\bleftmost\b/.test(s))explicit.push(directions[3]);
 // A single cardinal adjective before a category is a conversational extremum.
 // Never reinterpret a qualifier such as "Eastern Beach" or a relative "east of me".
 const relative=directions.find(([d])=>new RegExp('\\b'+d+'(?:ern)? (?:of (?:me|my (?:position|pin)|here)|from (?:me|here))\\b').test(s));
 const directional=directions.filter(([d])=>new RegExp('\\b'+d+'(?:ern)?\\b').test(s));
 const bareDirectional=layer&&!relative&&directional.length===1&&!/\b(?:all|stations|garages|pumps|spots|locations|markers|pins)\b/.test(s)&&(()=>{
   const [d]=directional[0],a=aliases.find(([re,id])=>id===layer&&re.test(s));
   let rest=s.replace(new RegExp('\\b'+d+'(?:ern)?\\b'),' ');
   if(a)rest=rest.replace(a[0],' ');
   else rest=rest.replace(/\bgarages?\b/,' ');
   return rest.split(' ').filter(w=>w&&!STOP.has(w)&&!['garage','garages','map','display','locate','give','us','tell','about','take','navigate','direct','point','right','okay','yeah','turn'].includes(w)).length===0;
 })();
 const direction=explicit.length===1?explicit[0]:!explicit.length&&bareDirectional?directional[0]:null;
 if(explicit.length>1||explicit.length&&(/\b(?:nearest|closest|nearby|near me)\b/.test(s)||relative))return {kind:'ambiguous',ids:[],message:'Choose one direction or ask for the nearest location.'};
 if(layer&&direction&&!relative){
   const [_,label,axis,sign]=direction;
   const pool=places.filter(p=>matchesLayer(p,layer)&&Number.isFinite(p[axis])).sort((a,b)=>sign*(a[axis]-b[axis])||a.id.localeCompare(b.id));
   return pool.length?{kind:'focus',ids:[pool[0].id],layers:[layer],description:label+' mapped '+(layer==='help:gas-stations'?'petrol station':'location')+' (not elevation)'}:{kind:'ambiguous',ids:[],message:'No mapped locations found.'};
 }
 if(layer==='help:gas-stations'&&/\b(?:highest|elevation|altitude|tallest)\b/.test(s))return {kind:'ambiguous',ids:[],message:'Petrol station elevation is not mapped. Say northernmost for the top of the map, or nearest for distance.'};
 if(relative||/\b(next|another|nearest|closest|nearby)\b/.test(s)||/\bnear me\b/.test(s)){
   const previous=lastSelected&&places.find(p=>p.id===lastSelected);
   const previousLayer=previous&&(layers.some(l=>l.id==='help:'+previous.sourceCategory)?'help:'+previous.sourceCategory:previous.layer);
   const contextual=/\b(?:next|another)\b/.test(s);
   const ids=layer?[layer]:activeLayers.size===1?[...activeLayers]:contextual&&previousLayer&&layers.some(l=>l.id===previousLayer)?[previousLayer]:[];
   if(!ids.length)return {kind:'ambiguous',ids:[],message:'Which kind of location? Say, for example, next meditation spot.'};
   const nearest=!!relative||/\b(nearest|closest|nearby|near me)\b/.test(s);
   const unvisited=/\b(next|another|unvisited|remaining|not found|not completed)\b/.test(s);
   const nearMe=/\b(?:near me|to me|my (?:position|pin)|from me)\b/.test(s);
   // Conversational 'another nearby' follows the last grounded pin rather than
   // an unrelated map centre. Explicit 'near me' still uses the manual position.
   const followOrigin=contextual&&nearest&&!nearMe&&!relative&&previous&&ids.some(id=>matchesLayer(previous,id))?previous:null;
   const origin=followOrigin||state.current||(nearest?mapCentre:null);
   if(nearest&&!origin)return {kind:'needs-position',layers:ids,message:'Tap your in-game position on the map to find the nearest location.'};
   const done=new Set(state.completed),pool=places.filter(p=>ids.some(id=>matchesLayer(p,id))&&(!unvisited||!done.has(p.id))&&(!/\banother\b/.test(s)||p.id!==lastSelected)&&(!relative||relative[3]*(p[relative[2]]-origin[relative[2]])<0));
   pool.sort((a,b)=>origin?distance(a,origin)-distance(b,origin)||a.id.localeCompare(b.id):a.id.localeCompare(b.id));
   if(!pool.length)return {kind:'ambiguous',ids:[],message:unvisited?'No unvisited locations remain in that selection.':'No mapped locations found.'};
   const name=layer==='help:gas-stations'?'petrol station':layer==='bus-stops'?'bus stop':'location';
   const description=relative?('Nearest '+name+' '+relative[0]+' of '+(state.current?'your manual game pin':'map centre (not PS5 position)')):nearest?(followOrigin?'Another unvisited '+name+' near '+followOrigin.name:state.current?'Nearest '+name+' to your manual game pin':'Nearest '+name+' to map centre (not PS5 position)'):origin?'Closest unvisited location by straight-line distance':'Next unvisited location (set your position for nearest)';
   return {kind:'focus',ids:[pool[0].id],layers:ids,description};
 }
 if(layer==='help:gas-stations'&&/\bgarages?\b/.test(s)&&!/(?:parking|storage|repair|mod|mechanic)/.test(s)&&!(/\b(?:gas|petrol|fuel) station\b/.test(s)))return {kind:'layers',ids:[layer]};
 const generic=/^(?:show|find|where are|turn on|display|map)(?: me)?(?: all)?(?: the)?\s/.test(s);
 const ranked=voiceCandidates(s,places,layers,labels);
 if(layer==='help:gas-stations'&&/\b(gas|petrol|fuel) station\b/.test(s)){
   const qualifiers=s.split(' ').filter(w=>!STOP.has(w)&&!['gas','petrol','fuel','station','stations','turn','display','map','pump','pumps','give','us','tell','about','some','garage','garages','should','that','so'].includes(w));
   if(qualifiers.length&&!qualifiers.some(w=>places.some(p=>matchesLayer(p,layer)&&norm([p.name,...(p.tags||[])].join(' ')).split(' ').includes(w))))return {kind:'ambiguous',ids:[],allowModel:true,message:'I could not find that named gas station. Try "show gas stations" or "show nearest gas station".'};
 }
 if(layer&&/^(?:show|turn on|display|map)\b/.test(s)&&/\b(?:all|spots|stations|ranges|markers|pins|locations|cars|vehicles|races|flamingos|banks|safes|hoops|stunts)\b/.test(s)&&!/(?:near|north|south|east|west|swamp)/.test(s))return {kind:'layers',ids:[layer]};
 if(ranked[0]?.score>=500&&(ranked[1]?.score??0)<ranked[0].score)return {kind:'focus',ids:[ranked[0].p.id],layers:[layer||bestLayerForPlace(ranked[0].p,layers)].filter(Boolean),description:'Matching community location'};
 if(layer&&(generic&&s.split(' ').length<=5||!ranked.length||s.split(' ').length<=3)&&!/(?:near|north|south|east|west|swamp)/.test(s))return {kind:'layers',ids:[layer]};
 if(ranked.length&&ranked[0].score>=22)return {kind:'ambiguous',ids:ranked.slice(0,6).map(r=>r.p.id),message:'Possible matches. Choose the correct in-game location.'};
 return {kind:'unknown',candidates:ranked.map(r=>r.p.id)};
}
export function allowsModelFallback(command,input){
 return (command.kind==='unknown'||command.kind==='ambiguous'&&command.allowModel===true&&!command.ids?.length)&&
 !/\b(?:mark|unmark|complete|completed|remove|undo|revert|delete|correct|change|done|found)\b/.test(normalizeVoice(input));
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
