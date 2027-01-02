import test from 'node:test';
import assert from 'node:assert/strict';
import {screens,wrapSlide,slideOffset,horizontalDistance} from '../app/landing-model.ts';
import {readFileSync} from 'node:fs';
test('infinite carousel wraps in both directions and keeps only nearest slide neighbors',()=>{
 assert.equal(wrapSlide(-1),4);assert.equal(wrapSlide(5),0);
 for(let current=0;current<screens.length;current++){assert.deepEqual(screens.map((_,i)=>slideOffset(i,current)).sort((a,b)=>a-b),[-2,-1,0,1,2]);assert.equal(slideOffset(current,current),0)}
 assert.equal(horizontalDistance(1750,1000),750);assert.equal(horizontalDistance(400,600),0);
});
test('PWA retains its identity and launches app instead of marketing landing',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../public/manifest.webmanifest',import.meta.url),'utf8'));assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/app/');assert.equal(manifest.scope,'/');
 const worker=readFileSync(new URL('../public/sw.js',import.meta.url),'utf8');assert.ok(worker.includes("'/app/'"));assert.ok(worker.includes("url.pathname.startsWith('/api/')"));
});
