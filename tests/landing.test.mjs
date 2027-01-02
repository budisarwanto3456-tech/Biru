import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const read=name=>readFileSync(new URL('../'+name,import.meta.url),'utf8');
test('original landing retains its content, sections, visual assets and app links',()=>{
 const html=read('public/landing/index.html'),css=read('public/landing/styles.css'),script=read('public/landing/script.js');
 assert.ok(html.includes('Semua ide, dalam'));
 for(const section of ['fitur','cara-kerja','agenda','privasi','instal'])assert.ok(html.includes('id="'+section+'"'));
 assert.equal((html.match(/data-slot=/g)||[]).length,3);
 assert.ok(html.includes('/landing/assets/biru-icon.png')&&css.includes('hero-glass.webp'));
 assert.ok(css.includes('--font:Arial,Helvetica,sans-serif'));
 assert.ok(html.includes('landing-icon')&&html.includes('gsap.min.js'));
 assert.equal((html.match(/app-link" href="\/"/g)||[]).length,0);
 assert.ok(script.includes('setPointerCapture')&&script.includes('gsap.registerPlugin'));
});
test('PWA retains its identity and launches app instead of marketing landing',()=>{
 const manifest=JSON.parse(read('public/manifest.webmanifest'));assert.equal(manifest.id,'/');assert.equal(manifest.start_url,'/app/');assert.equal(manifest.scope,'/');
 const worker=read('public/sw.js');assert.ok(worker.includes("'/app/'"));assert.ok(worker.includes("url.pathname.startsWith('/api/')"));assert.ok(worker.includes("if(path==='/app/'){"));
});
