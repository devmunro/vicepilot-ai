import test from 'node:test';
import assert from 'node:assert/strict';
import {heading,describeLocation,progressSummary} from '../public/src/location-context.js';
import {GUIDES} from '../public/src/domain.js';
test('location bearings use fictional game coordinates correctly and nearby mapped landmarks only',()=>{
 const p={id:'p',name:'Alpha Gas Station',x:100,y:100};
 const records=[p,{id:'duplicate',name:'Alpha Gas Station, Gellhorn',category:'Landmarks',x:101,y:100},{id:'safehouse',name:'Starlet Motel',layer:'safehouse',x:100,y:0},{id:'unrelated',name:'Unknown item',category:'Activities',x:100,y:95}];
 const c=describeLocation(p,records,{x:0,y:100});
 assert.deepEqual(c.manual,{metres:100,direction:'E'});assert.equal(c.landmark.place.id,'safehouse');assert.equal(c.landmark.direction,'N');
 assert.equal(heading({x:0,y:0},{x:-10,y:-10}),'SW');
 assert.equal(describeLocation(p,records.slice(0,2),null).landmark,null);
});
test('challenge summary and mapped goals have distinct honest totals, remain and percentage',()=>{
 const all=GUIDES.filter(g=>g.official);const one=all[0];
 assert.equal(all.length,80);assert.deepEqual(progressSummary(all,{[one.id]:one.goal}),{total:80,done:1,remaining:79,percent:1});
 const goals=GUIDES.filter(g=>g.checklist);assert.notEqual(goals.length,80);assert.deepEqual(progressSummary(goals,{}),{total:goals.length,done:0,remaining:goals.length,percent:0});
});
