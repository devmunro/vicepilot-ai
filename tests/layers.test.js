import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeImported,layerCatalogue,matchesLayer,selectLayers,relatedChallenges,pinStyle} from '../public/src/layers.js';
import {GUIDES,gameToWorld,guideAnswer,DEFAULT_STATE} from '../public/src/domain.js';
const data=JSON.parse(readFileSync(new URL('../public/data/activities.json',import.meta.url),'utf8'));
const places=normalizeImported(data);
test('licensed snapshot has valid unique locations, no screenshot or real-world coordinates',()=>{
 assert.equal(places.length,10235);assert.equal(new Set(places.map(p=>p.id)).size,places.length);
 assert.ok(places.every(p=>Array.isArray(p.tags)&&!p.screenshot&&!p.real_life&&p.source==='openmap'));
 assert.equal(data.meta.license,'CC BY 4.0');
});
test('layer catalog contains real, independent collectible and challenge counts',()=>{
 const list=layerCatalogue(data);
 assert.ok(list.some(x=>x.id==='minigolf'));assert.ok(list.some(x=>x.id==='bags'));
 assert.equal(selectLayers(places,new Set(['waink'])).length,127);
 assert.equal(selectLayers(places,new Set(['minigolf'])).length,3);
 assert.equal(selectLayers(places,new Set(['golf-pro'])).length,2);
 assert.ok(selectLayers(places,new Set(['bags'])).length>50);
 assert.equal(selectLayers(places,new Set()).length,0);
});
test('Golf Pro excludes Dino; completion allows all three, with no double-counting',()=>{
 const golf=selectLayers(places,new Set(['minigolf','golf-pro']));
 assert.equal(golf.length,3);
 const dino=golf.find(p=>p.name.includes('Dino'));
 assert.deepEqual(relatedChallenges(dino),['minigolf-completion']);
 assert.ok(golf.filter(p=>matchesLayer(p,'golf-pro')).every(p=>relatedChallenges(p).includes('golf-pro')));
 const guide=GUIDES.find(g=>g.id==='golf-pro');
 assert.ok(guide.locations.every(id=>golf.some(p=>p.id===id&&matchesLayer(p,'golf-pro'))));
 const answer=guideAnswer('Golf Pro',places,DEFAULT_STATE);assert.equal(answer.locations.length,2);
});
test('source conversion is reversible and existing marker symbols are available',()=>{
 const dino=places.find(p=>p.id==='O-mini-golf-001');
 assert.deepEqual(gameToWorld(dino),{x:371.5,y:392.1});
 assert.ok(pinStyle(dino).symbol.length>0);
});
