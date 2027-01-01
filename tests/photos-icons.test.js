import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {iconPath,iconSvg,challengeIcon,uiIcon} from '../public/src/icons.js';
import {referenceSprite,placeSprite,SPRITE} from '../public/src/pins.js';
import {photoUrl} from '../public/src/photos.js';
const photos=JSON.parse(readFileSync(new URL('../public/data/photo-references.json',import.meta.url),'utf8')).images;
const data=JSON.parse(readFileSync(new URL('../public/data/activities.json',import.meta.url),'utf8'));
test('every referenced picture is a safe, attributed remote path for a known location',()=>{
 const ids=new Set(data.places.map(p=>p.id));
 assert.equal(Object.keys(photos).length,8759);
 assert.ok(Object.entries(photos).every(([id])=>ids.has(id)&&photoUrl(id,photos)?.startsWith('https://gta6.fbritoferreira.com/screenshots/')));
 assert.equal(photoUrl('O-mini-golf-001',photos),null);
 assert.match(photoUrl('O-mini-golf-002',photos),/gta6-mini-golf-002\.webp$/);
 assert.equal(photoUrl('bad',{bad:'https://malicious.example/image.png'}),null);
 assert.equal(photoUrl('bad',{bad:'screenshots/../../image.png'}),null);
});
test('representative category icons are semantically distinct and decorative in accessibility tree',()=>{
 const keys=['minigolf','waink','bags','hunting','card','drone','hoop','stunt'];
 assert.equal(new Set(keys.map(iconPath)).size,keys.length);
 assert.ok(keys.every(id=>iconSvg(id).includes('aria-hidden="true"')));
});

test('licensed source atlas covers 76 distinct sprites and representative source categories',()=>{
 assert.equal(Object.keys(SPRITE).length,76);
 assert.ok(Object.values(SPRITE).every(r=>r.width===56&&r.height===64&&r.x+r.width<=560&&r.y+r.height<=512));
 assert.equal(referenceSprite('help:stunt-jumps'),'stunt-jump');
 assert.equal(referenceSprite('help:gas-stations'),'gas-station');
 assert.equal(referenceSprite('minigolf'),'mini-golf');
 assert.equal(placeSprite({layer:'shop',type:'Gas station'}),'gas-station');
 assert.equal(placeSprite({layer:'transport',type:'Bus stop'}),'bus-stop');
 assert.equal(placeSprite({layer:'vehicle',sourceCategory:'contact-cars'}),'vehicle-request');
 assert.equal(referenceSprite('flamingo'),null);
 assert.ok(iconSvg('flamingo').startsWith('<svg'));
 const bytes=readFileSync(new URL('../public/assets/pins/sprite.webp',import.meta.url));
 assert.equal(bytes.toString('ascii',0,4),'RIFF');assert.equal(bytes.toString('ascii',8,12),'WEBP');
 assert.ok(bytes.length<300000);
});

test('basketball challenge and guide icon use the same actual licensed hoop sprite',()=>{
 assert.equal(challengeIcon({category:'Sports',mapLayers:['hoop']}),'hoop');
 assert.match(iconSvg(challengeIcon({category:'Sports',mapLayers:['hoop']})),/data-pin="basketball"/);
 assert.notEqual(uiIcon('eye'),uiIcon('eye-off'));
 assert.notEqual(uiIcon('show-all'),uiIcon('hide-all'));
});
