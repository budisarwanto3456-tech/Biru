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
test('the three carousel cards have persistent phone frames and no menu toggle',()=>{
 const html=read('public/landing/index.html'),css=read('public/landing/styles.css'),script=read('public/landing/script.js');
 assert.ok(!html.includes('id="menu-button"')&&!script.includes('toggleMenu'));
 assert.match(css,/\.hero-scene>\.device-card,\.hero-scene>\.device-card\[data-slot="0"\]\{border:5px/);
 assert.match(css,/\.hero-scene>\.device-card::before/);
 assert.ok(css.includes('biru-ocean-drift 9s')&&css.includes('prefers-reduced-motion'));
 assert.ok(html.includes('biru-icon-fill')&&html.includes('biru-icon-soft'));
 assert.ok(script.includes("has('landing')"));
});
test('auth logo opens landing even in installed PWA and success medal is in mascot rig',()=>{
 const gate=read('app/auth-gate.tsx'),mascot=read('app/auth-mascot.tsx');
 assert.ok(gate.includes('href="/?landing=1"'));
 assert.ok(mascot.includes('biru-mascot-front')&&mascot.includes('biru-mascot-medal')&&mascot.includes('success-tick'));
 assert.ok(!gate.includes('biru-auth-success-icon'));
 assert.ok(mascot.includes("addEventListener('pointermove'")&&mascot.includes("addEventListener('pointerdown'")&&mascot.includes("e.pointerType!=='mouse'"));
});

test('demo never pins over hero and mobile header hides links',()=>{
 const css=read('public/landing/styles.css'),script=read('public/landing/script.js'),mascot=read('app/auth-mascot.tsx'),motion=read('app/auth-motion.css');
 assert.ok(!script.includes("pin:'.editor-showcase'"));
 assert.match(css,/\.hero-nav\{grid-template-columns:1fr;gap:9px\}\s*\.desktop-nav\{display:none\}/);
 assert.ok(mascot.includes('biru-rig-fingers')&&motion.includes('scaleY(.78)'));
});

test('card is layered above mascot body and below animated hands',()=>{
 const motion=read('app/auth-motion.css'),mascot=read('app/auth-mascot.tsx');
 assert.ok(!mascot.includes("peek-body"));
 assert.match(motion,/\.biru-mascot-character\{z-index:1;/);
 assert.match(motion,/\.biru-auth-card\{z-index:2;/);
 assert.match(motion,/\.biru-mascot-front\{z-index:3;pointer-events:none\}/);
 assert.ok(mascot.indexOf('className="biru-mascot-front"')>mascot.indexOf('className="biru-rig-mouth"'));
});
