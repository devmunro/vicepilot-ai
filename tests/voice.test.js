import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {buildVoiceLabels,parseVoiceCommand,applyProgress,validateModelAction} from '../public/src/voice.js';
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
