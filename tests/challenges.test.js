import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {GUIDES,guideAnswer,DEFAULT_STATE} from '../public/src/domain.js';
import {normalizeImported,layerCatalogue,selectLayers,relatedChallenges,resolveLayerRequest} from '../public/src/layers.js';
const data=JSON.parse(readFileSync(new URL('../public/data/activities.json',import.meta.url),'utf8'));
const places=normalizeImported(data),layers=layerCatalogue(data);
test('all 80 game challenges have unique IDs in 8 groups of 10',()=>{
 const official=GUIDES.filter(g=>g.official),groups=new Map();
 assert.equal(official.length,80);assert.equal(new Set(official.map(g=>g.id)).size,80);
 for(const g of official){groups.set(g.category,(groups.get(g.category)||0)+1);assert.ok(g.source.startsWith('https://www.powerpyx.com/'))}
 assert.equal(groups.size,8);assert.ok([...groups.values()].every(n=>n===10));
 assert.equal(new Set(GUIDES.map(g=>g.id)).size,GUIDES.length);
});
test('every linked guide selects actual catalog layers, and broad map requests work',()=>{
 for(const g of GUIDES)for(const l of g.mapLayers||[])assert.ok(layers.some(x=>x.id===l),g.id+':'+l);
 for(const [q,id] of [['show me all bags','bags'],['show all WAiNK locations','waink'],['show all mini golf','minigolf'],['show all card locations','card'],['show animals','hunting'],['map all hoops','hoop']])assert.equal(resolveLayerRequest(q,layers),id);
 assert.equal(resolveLayerRequest('nearest gym',layers),null);
 assert.equal(guideAnswer('Golf Pro',places,DEFAULT_STATE).locations.length,2);
});
test('cards, pay n spray, gyms and sports are targeted sublayers, not generic markers',()=>{
 assert.equal(selectLayers(places,new Set(['paynspray'])).length,19);
 assert.equal(selectLayers(places,new Set(['gyms'])).length,25);
 assert.equal(selectLayers(places,new Set(['pool'])).length,17);
 const sets=layers.filter(l=>l.id.startsWith('card-set:'));assert.equal(sets.length,18);
 const card=places.find(p=>p.layer==='card'),gym=places.find(p=>p.type==='Gym');
 assert.ok(relatedChallenges(card).includes('card-sets'));assert.ok(relatedChallenges(gym).includes('gym-member'));
});
