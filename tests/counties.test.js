import {parseAreaZoom} from '../public/src/areas.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {countyContains,indexCounties,parseCountyCommand,countyWorldRings,countyLabelPoint} from '../public/src/counties.js';
import {voiceLayer} from '../public/src/voice.js';
import {layerCatalogue} from '../public/src/layers.js';
const d=JSON.parse(fs.readFileSync(new URL('../public/data/counties.json',import.meta.url)));
const activities=JSON.parse(fs.readFileSync(new URL('../public/data/activities.json',import.meta.url)));
const places=activities.places;
const layers=layerCatalogue(activities);
const counts=indexCounties(d.counties,places);
test('five genuine GTADB county polygon groups are compact and include source attribution',()=>{
 assert.deepEqual(d.counties.map(c=>c.name),['Kelly County','Leonard County','Lummox County','Mariana County','Vice-Dale County']);
 assert.equal(d.counties.reduce((n,c)=>n+c.pieces,0),857);
 assert.equal(d.counties.flatMap(c=>c.rings).reduce((n,r)=>n+r.length,0),561);
 assert.match(d.attribution,/CC BY 4.0/);
 assert.equal(counts.get('Kelly County').ids.has('O-gas-station-001'),true);
 assert.equal(counts.get('Vice-Dale County').ids.has('O-gas-station-001'),false);
 assert.ok(d.counties.every(c=>countyWorldRings(c).length>0));assert.ok(d.counties.every(c=>{const p=countyLabelPoint(c);return countyContains(c,p.x,p.y)}));
});
test('point in polygons honors holes, edges and multiple disjoint components',()=>{
 const c={bounds:[0,0,30,30],rings:[[[0,0],[10,0],[10,10],[0,10]],[[2,2],[2,8],[8,8],[8,2]],[[20,20],[30,20],[30,30],[20,30]]]};
 assert.ok(countyContains(c,1,1));assert.ok(!countyContains(c,5,5));assert.ok(countyContains(c,25,25));assert.ok(!countyContains(c,15,15));assert.ok(countyContains(c,10,3));
});
test('county voice focuses specific named county, scoped collectibles and clear',()=>{
 const parse=(q,current=null)=>parseCountyCommand(q,d.counties,current,layers,voiceLayer);
 assert.equal(parse('Focus Kelly County').name,'Kelly County');
 const c=parse('show collectibles in Kelly County');
 assert.equal(c.name,'Kelly County');assert.ok(c.layers.includes('card'));assert.ok(!c.layers.includes('shop'));
 assert.equal(parse('find all collections in this county','Lummox County').name,'Lummox County');
 assert.equal(parse('clear county focus').clear,true);
 assert.equal(parse('find all collections in this county').message,'Choose a county first.');
 assert.equal(parse('show Kelly County and Lummox County').message,'Choose one county at a time.');
});

test('named area zoom uses authentic licensed source extents, not guessed centre coordinates',()=>{
 const {areas,attribution}=JSON.parse(fs.readFileSync(new URL('../public/data/areas.json',import.meta.url)));
 assert.equal(areas.length,111);assert.match(attribution,/CC BY 4.0/);
 const vice=parseAreaZoom('zoom into Vice City',areas).area;
 assert.deepEqual(vice.bounds,[-3117.41,-2976.25,1753.52,2439.95]);assert.deepEqual(vice.counties,['Vice-Dale County']);
 const port=parseAreaZoom('zoom in to Port Gellhorn',areas).area;
 assert.deepEqual(port.bounds,[-7312.03,2680.51,-5658.17,5057.66]);assert.deepEqual(port.counties,['Kelly County']);
 assert.equal(parseAreaZoom('zoom into nonexistent place',areas).message.includes('could not find'),true);
 assert.equal(parseAreaZoom('go to the Southface petrol station',areas),null);
 assert.equal(parseAreaZoom('zoom out',areas).delta,-.5);
});
