import test from 'node:test';
import assert from 'node:assert/strict';
import {fallbackTileRect,collectMarkerClusters} from '../public/src/map.js';
test('progressive tile fallback crops exact source quadrants at one and multiple zoom levels',()=>{
 assert.deepEqual(fallbackTileRect(4,7,10,3,256),[128,0,128,128]);
 assert.deepEqual(fallbackTileRect(4,7,10,1,256),[224,64,32,32]);
 assert.deepEqual(fallbackTileRect(4,7,10,4,256),[0,0,256,256]);
});
test('clusters retain every exact marker ID, accurate counts and centroid; selected pins remain separate',()=>{
 const mk=(id,x,y,layer)=>({p:{id,layer},w:{x,y}});
 const buckets=new Map([['16:16',[mk('a',515,515,'hoop'),mk('b',516,516,'stunt'),mk('c',518,518,'hoop')]],['0:0',[mk('outside',1,1,'hoop')]]]);
 const camera={width:392,height:392,zoom:1,center:{x:512,y:512}};
 const result=collectMarkerClusters(buckets,camera,new Set(['c']),{x:414,y:414},{x:610,y:610});
 const groups=[...result.values()];assert.equal(groups.length,1);assert.deepEqual(groups[0].ids,['a','b']);assert.equal(groups[0].count,2);assert.equal(groups[0].mixed,true);assert.deepEqual(groups[0].s,{x:203,y:203});
});
