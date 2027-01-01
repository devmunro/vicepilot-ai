import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {iconPath,iconSvg} from '../public/src/icons.js';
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
