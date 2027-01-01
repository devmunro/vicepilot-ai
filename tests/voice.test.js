import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildVoiceLabels,parseVoiceCommand,applyProgress,validateModelAction,allowsModelFallback,bestLayerForPlace,nearbyDiscoveries,modelCandidates,normalizeVoice} from '../public/src/voice.js';
import {createGeminiResolver,validateVoiceRequest,geminiConfigured} from '../gemini.mjs';
const places=[{id:'a',name:'Fishing Shacks',layer:'gang',sourceCategory:'illegal-operations',x:0,y:0,tags:['Kingfishers: Fishing Shacks','swamp north']},{id:'b',name:'Manatee Motel',layer:'gang',sourceCategory:'illegal-operations',x:10,y:10,tags:['Kingfishers: Manatee Motel','swamp south']},{id:'m',name:'Meditation',layer:'meditation',x:1,y:2,tags:[]},{id:'k',name:'Kenton relic 1',layer:'treasure',sourceCategory:'kenton-relics',x:2,y:3,tags:[]}];
const layers=[{id:'help:illegal-operations',name:'Illegal operations'},{id:'meditation',name:'Meditation spots'},{id:'help:kenton-relics',name:'Kenton relics'}];
const context={places,layers,labels:buildVoiceLabels(places),state:{completed:[],current:null},activeLayers:new Set()};
const parse=q=>parseVoiceCommand(q,context);
test('stable voice labels',()=>{assert.equal(context.labels.get('a').display,'Kingfisher A');assert.equal(parse('mark Kingfisher A').add[0],'a');assert.equal(parse('unmark Kingfisher A').remove[0],'a')});
test('correction atomically updates two stable IDs',()=>{const cmd=parse('Kingfisher B not Kingfisher A');assert.deepEqual(applyProgress(['a'],cmd,places),['b']);assert.deepEqual(applyProgress(['a'],parse('Kingfisher B not A'),places),['b'])});
test('ambiguous progress never changes anything',()=>{assert.equal(parse('mark Kingfisher').kind,'ambiguous')});
test('all or no markers and granular layer',()=>{assert.deepEqual(parse('hide all markers').ids,[]);assert.equal(parse('show all markers').ids.length,3);assert.deepEqual(parse('show meditation spots').ids,['meditation'])});
test('next unvisited and confirmed bulk',()=>{assert.deepEqual(parse('next meditation spot').ids,['m']);const c=parse('mark all Kenton relics');assert.equal(c.confirm,true);assert.deepEqual(c.add,['k'])});
test('model cannot invent map ID or mutate progress',()=>{assert.equal(validateModelAction({action:'focus',id:'fake'},places,layers),null);assert.equal(validateModelAction({action:'mark',id:'a'},places,layers),null);assert.equal(validateModelAction({action:'focus',id:'a'},places,layers).kind,'focus')});
test('Gemini requires private host and explicit free-tier flag; request bounded',()=>{assert.equal(geminiConfigured({VP_HOST:'0.0.0.0',VP_GEMINI_FREE_ONLY:'true',GEMINI_API_KEY:'x'.repeat(25)}),false);assert.throws(()=>validateVoiceRequest({question:'test'}))});
test('mocked Gemini fixed host, no credentials in payload, validates returned IDs and caps requests',async()=>{let n=0;const env={VP_GEMINI_FREE_ONLY:'true',GEMINI_API_KEY:'x'.repeat(25)};const mock=async(url,options)=>{n++;assert.equal(new URL(url).hostname,'generativelanguage.googleapis.com');assert.ok(!options.body.includes(env.GEMINI_API_KEY));return {ok:true,json:async()=>({candidates:[{content:{parts:[{text:JSON.stringify({action:'focus',id:n===1?'a':'fake'})}]}}]})}};const resolver=createGeminiResolver(env,mock,()=>100);const input=validateVoiceRequest({consent:true,question:'Kingfisher',candidates:places,layers});assert.equal((await resolver.resolve(input)).body.id,'a');assert.equal((await resolver.resolve(input)).body.action,'unknown');await resolver.resolve(input);await resolver.resolve(input);assert.equal((await resolver.resolve(input)).status,429);assert.equal(n,4)});
test('supplementary source records are attributed and coordinates valid',()=>{const d=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url)));assert.equal(d.places.length,new Set(d.places.map(p=>p.id)).size);assert.ok(d.places.length>1000);assert.ok(d.attribution.includes('GTA6Help'));assert.ok(d.places.every(p=>Math.abs(p.x)<=16384&&Math.abs(p.y)<=16384&&p.sourceUrl.startsWith('https://gta6help.com/')));assert.equal(d.places.filter(p=>p.sourceCategory==='contact-cars').length,17)});

test('nearest gas station asks for manual in-game position and unknown names are not invented',()=>{
 const stations=[{id:'known',name:'Waning Sands Gas Station',layer:'shop',sourceCategory:'gas-stations',x:20,y:5,tags:['Waning Sands','Arrow Gas']}];
 const ls=[{id:'help:gas-stations',name:'Gas stations'}];
 const c={places:stations,layers:ls,labels:buildVoiceLabels(stations),state:{completed:[],current:null},activeLayers:new Set()};
 assert.equal(parseVoiceCommand('show nearest gas station',c).kind,'needs-position');
 assert.equal(parseVoiceCommand('show the Norfirst gas station',c).kind,'ambiguous');
 assert.deepEqual(parseVoiceCommand('show Waning Sands gas station',c).ids,['known']);
});

test('UK garage synonyms use petrol, named repair and parking remain distinct, and fuel is reusable',()=>{
 const stations=[{id:'fuel-near',name:'Near Gas Station',layer:'shop',sourceCategory:'gas-stations',x:2,y:3,tags:['Near Gas']},{id:'fuel-far',name:'Far Petrol Station',layer:'shop',sourceCategory:'gas-stations',x:50,y:100,tags:['Far Petrol']},{id:'parking',name:'Parking Garage',layer:'transport',type:'Parking Garage',x:1,y:1,tags:[]},{id:'storage',name:'Paradise Garage',layer:'safehouse',type:'Garage',x:3,y:4,tags:[]},{id:'repair',name:'Repair Centre',layer:'shop',type:'Mod shop',x:4,y:4,tags:[]}];
 const ls=[{id:'help:gas-stations',name:'Gas stations'},{id:'parking-garages',name:'Parking garages'},{id:'vehicle-garages',name:'Vehicle garages'},{id:'mod-shops',name:'Vehicle mod shops'}];
 const c={places:stations,layers:ls,labels:buildVoiceLabels(stations),state:{completed:['fuel-near'],current:null},activeLayers:new Set(),mapCentre:{x:0,y:0}};
 assert.deepEqual(parseVoiceCommand('the garage',c).ids,['help:gas-stations']);
 for(const phrase of ['nearest garage','show nearest fuel station','can you take me to the nearest garage please','the closest petrol station','refuel nearby']){const cmd=parseVoiceCommand(phrase,c);assert.equal(cmd.kind,'focus',phrase);assert.deepEqual(cmd.ids,['fuel-near'],phrase);assert.match(cmd.description,/map centre/);}
 const manual={...c,state:{completed:['fuel-near'],current:{x:45,y:95}}};assert.deepEqual(parseVoiceCommand('nearest garage',manual).ids,['fuel-far']);assert.match(parseVoiceCommand('nearest garage',manual).description,/manual game pin/);
 assert.deepEqual(parseVoiceCommand('nearest unvisited garage',c).ids,['fuel-far']);
 assert.deepEqual(parseVoiceCommand('nearest parking garage',c).ids,['parking']);
 assert.deepEqual(parseVoiceCommand('closest vehicle garage',c).ids,['storage']);
 assert.deepEqual(parseVoiceCommand('nearest repair garage',c).ids,['repair']);
 assert.equal(parseVoiceCommand('the highest petrol station',c).kind,'ambiguous');
 assert.deepEqual(parseVoiceCommand('northernmost petrol station',c).ids,['fuel-far']);
});

test('northernmost garage speech variants resolve the actual northernmost mapped petrol station',()=>{
 const actual=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places.filter(p=>p.sourceCategory==='gas-stations');
 const ls=[{id:'help:gas-stations',name:'Gas stations'}];
 const c={places:actual,layers:ls,labels:buildVoiceLabels(actual),state:{completed:[],current:null},activeLayers:new Set()};
 for(const phrase of ['northernmost garage','northernist garage','northmost garage','most northern petrol station','show the northernist garage right','highest petrol station on the map']){
  const cmd=parseVoiceCommand(phrase,c);assert.equal(cmd.kind,'focus',phrase);assert.deepEqual(cmd.ids,['O-gas-station-057'],phrase);assert.match(cmd.description,/Northernmost.*not elevation/);
 }
 const south=parseVoiceCommand('southernmost garage',c);assert.equal(actual.find(p=>p.id===south.ids[0]).y,Math.min(...actual.map(p=>p.y)));
 const east=parseVoiceCommand('most eastern petrol station',c);assert.equal(actual.find(p=>p.id===east.ids[0]).x,Math.max(...actual.map(p=>p.x)));
 const west=parseVoiceCommand('westernmost garage',c);assert.equal(actual.find(p=>p.id===west.ids[0]).x,Math.min(...actual.map(p=>p.x)));
 assert.equal(parseVoiceCommand('the highest petrol station',c).kind,'ambiguous');
});

test('speech disfluencies and directional variations match actual mapped extrema',()=>{
 const actual=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places.filter(p=>p.sourceCategory==='gas-stations');
 const ls=[{id:'help:gas-stations',name:'Gas stations'}];
 const c={places:actual,layers:ls,labels:buildVoiceLabels(actual),state:{completed:[],current:null},activeLayers:new Set()};
 for(const phrase of ['Uh show me the east east petrol station','um show me eastern petrol station please','eastest petrol station','east most garage','most east petrol station','east-most petrol station','east east garage']){
  const result=parseVoiceCommand(phrase,c);assert.equal(result.kind,'focus',phrase);assert.deepEqual(result.ids,['O-gas-station-035'],phrase);assert.match(result.description,/Easternmost/);
 }
 for(const d of ['north','south','west']){
  const r=parseVoiceCommand('uh show me the '+d+' '+d+' petrol station please',c);assert.equal(r.kind,'focus');
  const axis=d==='west'?'x':'y';assert.equal(actual.find(p=>p.id===r.ids[0])[axis],Math[d==='north'?'max':'min'](...actual.map(p=>p[axis])));
 }
 assert.equal(parseVoiceCommand('show eastmost or westmost petrol station',c).kind,'ambiguous');
 const relative={...c,state:{...c.state,current:{x:0,y:0}}};
 const r=parseVoiceCommand('show the nearest petrol station east of me',relative);
 const expected=actual.filter(p=>p.x>0).sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y))[0];
 assert.equal(r.ids[0],expected.id);assert.match(r.description,/east of your manual game pin/);
 assert.equal(parseVoiceCommand('nearest easternmost petrol station',relative).kind,'ambiguous');
 const named=[...actual,{id:'named',name:'Eastern Beach Petrol Station',x:-5000,y:2,sourceCategory:'gas-stations',tags:[]}];
 const cn={...c,places:named,labels:buildVoiceLabels(named)};
 assert.deepEqual(parseVoiceCommand('show Eastern Beach petrol station',cn).ids,['named']);
});
test('only unresolved navigation is eligible for consented Gemini; never a progress mutation or real choice',()=>{
 const unknown={kind:'unknown'},failure={kind:'ambiguous',allowModel:true,ids:[]};
 assert.equal(allowsModelFallback(failure,'show Norfirst gas station'),true);
 assert.equal(allowsModelFallback(unknown,'find unusual arcade'),true);
 for(const q of ['mark unknown','undo','correct one','remove that','complete this','I found it'])assert.equal(allowsModelFallback(unknown,q),false,q);
 assert.equal(allowsModelFallback({...failure,ids:['a','b']},'find garage'),false);
 assert.equal(allowsModelFallback({kind:'ambiguous',ids:[]},'highest petrol station'),false);
 assert.equal(allowsModelFallback({kind:'focus',ids:['a']},'eastmost garage'),false);
});

test('bare and spoken stunt jumps isolate all 130 documented jump reports, not other stunt types',()=>{
 const actual=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places;
 const ls=[{id:'stunt',name:'Stunts and stunt jumps'},{id:'help:stunt-jumps',name:'Stunt jumps'},{id:'basejump',name:'BASE jumps and parachuting'}];
 const c={places:actual,layers:ls,labels:buildVoiceLabels(actual),state:{completed:[],current:null},activeLayers:new Set(ls.map(l=>l.id))};
 for(const q of ['stunt jumps','show stunt jumps','uh show me all the stunt jumps please','find the stunt jump locations']){
   const cmd=parseVoiceCommand(q,c);assert.equal(cmd.kind,'layers',q);assert.deepEqual(cmd.ids,['help:stunt-jumps'],q);
 }
 assert.equal(actual.filter(p=>p.sourceCategory==='stunt-jumps').length,130);
});

test('another one uses the last selected category and excludes that selected pin',()=>{
 const pair=[...places,{id:'m2',name:'Meditation',layer:'meditation',x:4,y:5,tags:[]}];
 const c={...context,places:pair,labels:buildVoiceLabels(pair),activeLayers:new Set(layers.map(l=>l.id)),lastSelected:'m'};
 assert.deepEqual(parseVoiceCommand('show me another one',c).ids,['m2']);
 assert.deepEqual(parseVoiceCommand('another one',{...c,activeLayers:new Set(['meditation'])}).ids,['m2']);
 assert.equal(parseVoiceCommand('another one',{...c,lastSelected:null}).kind,'ambiguous');
});

test('named landmark relative commands use exact known coordinates, not player position or map extrema',()=>{
 const ls=[{id:'help:gas-stations',name:'Gas stations'},{id:'base:Landmarks',name:'Landmarks'}];
 const records=[{id:'landmark',name:'The Azure, Washington Beach, Vice Beach',category:'Landmarks',x:5,y:5,tags:[]},{id:'eastern',name:'East Petrol Station',sourceCategory:'gas-stations',layer:'shop',x:8,y:5,tags:[]},{id:'western',name:'West Petrol Station',sourceCategory:'gas-stations',layer:'shop',x:4,y:5,tags:[]},{id:'far',name:'Far Petrol Station',sourceCategory:'gas-stations',layer:'shop',x:100,y:100,tags:[]}];
 const c={places:records,layers:ls,labels:buildVoiceLabels(records),state:{completed:[],current:{x:100,y:100}},activeLayers:new Set(ls.map(x=>x.id)),mapCentre:{x:100,y:100}};
 assert.deepEqual(parseVoiceCommand('nearest petrol station to The Azure',c).ids,['western']);
 const east=parseVoiceCommand('show petrol station east of the Azure',c);assert.deepEqual(east.ids,['eastern']);assert.match(east.description,/east of The Azure/);
 assert.deepEqual(parseVoiceCommand('show nearest garage to the Azure',c).ids,['western']);
 assert.equal(parseVoiceCommand('nearest petrol station to Washington Beach',c).kind,'ambiguous');
 assert.equal(parseVoiceCommand('nearest petrol station to unknown landmark',c).ids.length,0);
 const dup=[...records,{...records[0],id:'other',x:9}];assert.deepEqual(parseVoiceCommand('petrol station east of The Azure',{...c,places:dup,labels:buildVoiceLabels(dup)}).ids,['landmark','other']);
 assert.deepEqual(parseVoiceCommand('petrol station east of that',{...c,lastSelected:'landmark'}).ids,['eastern']);
 assert.equal(bestLayerForPlace(records[0],ls),'base:Landmarks');assert.equal(bestLayerForPlace(records[1],ls),'help:gas-stations');
});
test('session reference commands use last selected known pin and never invent progress',()=>{
 assert.equal(parseVoiceCommand('show it again',context).kind,'ambiguous');
 assert.deepEqual(parseVoiceCommand('show it again',{...context,lastSelected:'a'}).ids,['a']);
 assert.deepEqual(parseVoiceCommand('mark that',{...context,lastSelected:'a'}).add,['a']);
 assert.deepEqual(parseVoiceCommand('unmark that',{...context,lastSelected:'a'}).remove,['a']);
 assert.equal(parseVoiceCommand('mark that',context).kind,'ambiguous');
});
test('voice category synonyms resolve exact actual layers',()=>{
 const ls=[{id:'minigolf',name:'Mini golf'},{id:'waink',name:'WAiNK scans'},{id:'bridge',name:'Under the bridge'},{id:'train-stations',name:'Rail stations'},{id:'basejump',name:'BASE jumps and parachuting'},{id:'ammu',name:'In-game Ammu-Nation'},{id:'alligators',name:'Alligators (reported sightings)'}];
 const c={...context,layers:ls};
 for(const [q,id] of [['show putt putt','minigolf'],['show wank scans','waink'],['show rail stations','train-stations'],['show parachuting','basejump'],['show gun shops','ammu'],['show all gators','alligators'],['show bridge flights','bridge']]){
  const r=parseVoiceCommand(q,c);assert.equal(r.kind,'layers',q);assert.deepEqual(r.ids,[id],q);
 }
});

test('named challenge completion is exact, bounded, confirmed in bulk and separate from location tracking',()=>{
 for(const q of ['mark Golf Pro complete','I have completed Golf Pro','mark Golf Pro challenge complete']){
  const c=parse(q);assert.equal(c.kind,'challenge-progress',q);assert.deepEqual(c.updates,[{id:'golf-pro',value:2}]);
 }
 assert.deepEqual(parse("I've done Rail Tour").updates,[{id:'rail-tour',value:5}]);
 assert.deepEqual(parse('unmark Rail Tour').updates,[{id:'rail-tour',value:0}]);
 assert.deepEqual(parse('mark 2 Rail Tour').updates,[{id:'rail-tour',value:2}]);
 assert.equal(parse('mark 999 Rail Tour').kind,'ambiguous');
 const bulk=parse('mark Rail Tour and Golf Pro complete');assert.equal(bulk.confirm,true);assert.equal(bulk.updates.length,2);
 assert.equal(parse('mark Rail Tour and unknown challenge complete').kind,'ambiguous');
 const place={id:'golf',name:'Golf Pro',layer:'minigolf',x:0,y:0,tags:[]};
 const c={...context,places:[...places,place],labels:buildVoiceLabels([...places,place])};
 assert.equal(parseVoiceCommand('mark Golf Pro',c).kind,'ambiguous');
 assert.equal(parseVoiceCommand('mark Golf Pro challenge complete',c).kind,'challenge-progress');
});
test('chapter two motel spoken adjacency finds actual Alpha Gas and nearby documented finds',()=>{
 const a=JSON.parse(fs.readFileSync(new URL('../public/data/activities.json',import.meta.url))).places;
 const e=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places;
 const overlay=new Map(e.map(p=>[p.id,p]));const records=[...a.map(p=>({...p,sourceCategory:overlay.get(p.id)?.sourceCategory})),...e.filter(p=>p.id.startsWith('H-'))];
 const c={places:records,layers:[{id:'help:gas-stations',name:'Gas stations'}],labels:buildVoiceLabels(records),state:{completed:[],current:null},activeLayers:new Set()};
 for(const q of ['show me the petrol station next to the chapter 2 motel','find a garage across the road from Jason’s motel','nearest petrol station to chapter two motel']){
   const r=parseVoiceCommand(q,c);assert.equal(r.kind,'focus',q);assert.deepEqual(r.ids,['O-gas-station-001'],q);assert.equal(r.anchorId,'O-safehouse-003');
 }
 const discoveries=nearbyDiscoveries(records.find(p=>p.id==='O-gas-station-001'),records);
 assert.equal(discoveries.length,3);
 assert.ok(discoveries.some(x=>x.p.id==='O-comics-008'));
 assert.ok(discoveries.some(x=>x.p.id==='O-stunt-jump-043'));
 assert.ok(discoveries.every(x=>x.metres<=250));
});

test('global icon reset synonyms are explicit and western descriptive clues use only known candidate pins',()=>{
 assert.equal(parse('show all icons').global,true);assert.equal(parse('show all icons').ids.length,layers.length);
 assert.deepEqual(parse('hide all icons').ids,[]);
 const a=JSON.parse(fs.readFileSync(new URL('../public/data/activities.json',import.meta.url))).places;
 const c={...context,places:a,labels:buildVoiceLabels(a)};
 const r=parseVoiceCommand('show the platform on the left-hand side of the map',c);
 assert.equal(r.kind,'ambiguous');assert.ok(r.ids.length>1);
 assert.ok(r.ids.every(id=>{const p=a.find(p=>p.id===id);return p.x<0&&/platform/i.test(p.name);}));
 assert.equal(parseVoiceCommand('show the qzxnosuchobject on left hand side of the map',c).ids.length,0);
});

test('Southface ASR, repeated direction and most south all select the actual southernmost mapped petrol station',()=>{
 const actual=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places.filter(p=>p.sourceCategory==='gas-stations');
 const c={places:actual,layers:[{id:'help:gas-stations',name:'Gas stations'},{id:'hoop',name:'Basketball hoops'}],labels:buildVoiceLabels(actual),state:{completed:[],current:null},activeLayers:new Set()};
 for(const q of ['go to the Southface petrol station','go to the southmost south petrol station','most south petrol station','south face garage','Okay Um okay find the most Self petrol station for me','find the most sell gas station','most souf garage']){
   const r=parseVoiceCommand(q,c);assert.equal(r.kind,'focus',q);assert.deepEqual(r.ids,['O-gas-station-024'],q);assert.match(r.description,/Southernmost/);
 }
 assert.equal(actual.find(p=>p.id==='O-gas-station-024').y,Math.min(...actual.map(p=>p.y)));
 assert.deepEqual(parseVoiceCommand('Show me all basketball',c).ids,['hoop']);
});

test('manual Pegassi tower recognition requires an explicit choice and nearest reusable bus stop uses that exact manual pin',()=>{
 const a=JSON.parse(fs.readFileSync(new URL('../public/data/activities.json',import.meta.url))).places;
 const ls=[{id:'bus-stops',name:'Bus stops'}];
 const c={places:a,layers:ls,labels:buildVoiceLabels(a),state:{completed:[],current:null},activeLayers:new Set()};
 for(const q of ['set my character near Pegassi Tower','set me at Pagasi Tower','set Jason at near Pegassi Tower']){
   const r=parseVoiceCommand(q,c);assert.equal(r.kind,'position-choice',q);assert.deepEqual(r.ids,['O-landmark-014','O-landmark-015']);
 }
 const r=parseVoiceCommand('set Lucia at Pegassi Residences North Tower',c);assert.equal(r.kind,'position');assert.deepEqual(r.ids,['O-landmark-014']);
 const pin=a.find(p=>p.id===r.ids[0]);
 const next=parseVoiceCommand("what’s the closest bus stop",{...c,state:{completed:['O-bus-stop-213'],current:pin}});assert.deepEqual(next.ids,['O-bus-stop-213']);assert.match(next.description,/Nearest bus stop to your manual game pin/);assert.equal(a.find(p=>p.id===next.ids[0]).name,'Basin Dr');
 assert.equal(parseVoiceCommand('set me at an unknown place',c).kind,'ambiguous');
});

test('contextual another nearby follows the last real pin rather than unrelated map centre or manual pin',()=>{
 const records=[{id:'a',name:'First petrol',x:0,y:0,sourceCategory:'gas-stations',tags:[]},{id:'b',name:'Nearby petrol',x:10,y:0,sourceCategory:'gas-stations',tags:[]},{id:'c',name:'Far petrol',x:500,y:500,sourceCategory:'gas-stations',tags:[]},{id:'d',name:'Basketball',x:15,y:0,layer:'hoop',tags:[]}];
 const ls=[{id:'help:gas-stations',name:'Gas stations'},{id:'hoop',name:'Basketball hoops'}],c={places:records,layers:ls,labels:new Map(),state:{completed:[],current:{x:500,y:500}},activeLayers:new Set(['help:gas-stations']),mapCentre:{x:500,y:500},lastSelected:'a'};
 const r=parseVoiceCommand('show me another nearby',c);assert.deepEqual(r.ids,['b']);assert.match(r.description,/near First petrol/);
 assert.deepEqual(parseVoiceCommand('another near me',c).ids,['c']);
 assert.deepEqual(parseVoiceCommand('another nearby',{...c,state:{...c.state,completed:['b']}}).ids,['c']);
 // Explicit category switch overrides stale context.
 assert.deepEqual(parseVoiceCommand('another nearby',{...c,activeLayers:new Set(['hoop'])}).ids,['d']);
});

test('speech correction preserves named locations and supplies geometry for uncertain model navigation',()=>{
 const actual=JSON.parse(fs.readFileSync(new URL('../public/data/voice-locations.json',import.meta.url))).places.filter(p=>p.sourceCategory==='gas-stations');
 const ls=[{id:'help:gas-stations',name:'Gas stations'}], labels=buildVoiceLabels(actual);
 assert.equal(normalizeVoice('Okay Um okay find the most Self petrol station for me'),'find the southmost petrol station');
 assert.equal(normalizeVoice('find Self petrol station'),'find self petrol station');
 assert.equal(normalizeVoice('most Self parking garage'),'most self parking garage');
 const candidates=modelCandidates('Show the Norfirst gas station',actual,ls,labels);
 assert.ok(candidates.length<=12);
 for(const axis of ['x','y'])for(const fn of [Math.min,Math.max])assert.ok(candidates.some(p=>p[axis]===fn(...actual.map(p=>p[axis]))));
 assert.equal(modelCandidates('qzxunknownmisc',actual,ls,labels).length,0);
 const input=validateVoiceRequest({question:'direction',consent:true,candidates:candidates.map(p=>({...p})),layers:ls});
 assert.ok(input.candidates.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});

test('free model fallback uses only provider 429, cooldown and combined request budget',async()=>{
 const env={VP_GEMINI_FREE_ONLY:'true',GEMINI_API_KEY:'x'.repeat(25)};
 const input=validateVoiceRequest({question:'Kingfisher',consent:true,candidates:places,layers});
 let t=0;const calls=[];
 const mock=async(url,options)=>{
   const model=url.split('/').at(-1).split(':')[0];calls.push(model);
   const payload=JSON.parse(options.body);assert.equal(payload.tools,undefined);assert.equal(payload.generationConfig.temperature,undefined);assert.equal(payload.generationConfig.thinkingConfig.thinkingLevel,model==='gemini-3.5-flash-lite'?'MINIMAL':'LOW');
   if(calls.length<=2)return {ok:false,status:429,headers:new Headers({'retry-after':'90'})};
   return {ok:true,json:async()=>({candidates:[{finishReason:'STOP',content:{parts:[{text:'{"action":"focus","id":"a"}'}]}}]})};
 };
 const resolver=createGeminiResolver(env,mock,()=>t);
 assert.equal((await resolver.resolve(input)).status,429);
 assert.deepEqual(calls,['gemini-4-hydrogen','gemini-3.8-flash']);
 let r=await resolver.resolve(input);assert.equal(r.body.model,'gemini-3.5-flash-lite');assert.equal(r.body.fallback,true);
 assert.equal((await resolver.resolve(input)).status,200);
 assert.equal((await resolver.resolve(input)).status,429);assert.equal(calls.length,4);
 t=91000;r=await resolver.resolve(input);assert.equal(r.body.model,'gemini-4-hydrogen');assert.equal(r.body.fallback,false);
 for(const badStatus of [400,401,403,404,500]){
   let count=0;const bad=createGeminiResolver(env,async()=>{count++;return {ok:false,status:badStatus}},()=>0);
   assert.equal((await bad.resolve(input)).status,502);assert.equal(count,1);
 }
 let once=0;const goodFallback=createGeminiResolver(env,async()=>++once===1?{ok:false,status:429}:{ok:true,json:async()=>({candidates:[{content:{parts:[{text:'{"action":"focus","id":"a"}'}]}}]})},()=>0);
 assert.equal((await goodFallback.resolve(input)).body.model,'gemini-3.8-flash');assert.equal(once,2);
});
test('meteorites use source category and preserve stable identifiers for unnamed fragments',()=>{
 const records=JSON.parse(fs.readFileSync(new URL('../public/data/activities.json',import.meta.url))).places.filter(p=>p.layer==='meteorite');
 const ctx={places:records,layers:[{id:'meteorite',name:'Meteorites'}],labels:buildVoiceLabels(records),state:{completed:[],current:null},activeLayers:new Set()};
 assert.deepEqual(parseVoiceCommand('show all meteorite fragments',ctx).ids,['meteorite']);
 assert.ok(records.some(p=>p.name.includes('beached whale')));
 assert.ok(ctx.labels.get('O-meteorite-001').display.startsWith('Meteorite Fragment '));
});
