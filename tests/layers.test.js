import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {normalizeImported,layerCatalogue,matchesLayer,selectLayers,nearestUnvisitedLayerStops,relatedChallenges,pinStyle} from '../public/src/layers.js';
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

test('nearby route suggestions respect selected layers, even when other landmarks are closer',()=>{
 const origin={x:0,y:0};
 const fixture=[{id:'landmark',name:'Unrelated landmark',category:'Explore',tags:[],x:1,y:1},...places];
 for(const layer of ['bags','golf-pro','hunting','card','waink']){
  const result=nearestUnvisitedLayerStops(fixture,new Set([layer]),{current:origin});
  const candidates=selectLayers(fixture,new Set([layer]));
  const expected=[...candidates].sort((a,b)=>Math.hypot(a.x,a.y)-Math.hypot(b.x,b.y)).slice(0,5);
  assert.deepEqual(result.map(p=>p.id),expected.map(p=>p.id));
  assert.ok(result.every(p=>matchesLayer(p,layer)));
 }
 assert.equal(nearestUnvisitedLayerStops(fixture,new Set(['golf-pro']),{current:origin}).length,2);
 assert.ok(nearestUnvisitedLayerStops(fixture,new Set(['minigolf','golf-pro']),{current:origin}).every(p=>matchesLayer(p,'minigolf')));
 assert.equal(nearestUnvisitedLayerStops(fixture,new Set(),{current:origin}).length,0);
 assert.equal(nearestUnvisitedLayerStops(fixture,new Set(['bags']),{}).length,0);
});
test('nearby suggestions exclude found and already-saved reports and obey route capacity',()=>{
 const current={x:0,y:0},active=new Set(['bags']);
 const initial=nearestUnvisitedLayerStops(places,active,{current});
 const result=nearestUnvisitedLayerStops(places,active,{current,completed:[initial[0].id],route:[initial[1].id]});
 assert.ok(result.length===5&&!result.some(p=>initial.slice(0,2).some(q=>q.id===p.id)));
 const route=Array.from({length:29},(_,i)=>'saved-'+i);
 assert.equal(nearestUnvisitedLayerStops(places,active,{current,route}).length,1);
 assert.equal(nearestUnvisitedLayerStops(places,active,{current,route:[...route,'last']}).length,0);
});
