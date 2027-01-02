import {readFileSync,writeFileSync} from 'node:fs';
const source=readFileSync('app/biru-icons.ts','utf8');
const kit=new Map([...source.matchAll(/^export const (\w+)=createLucideIcon\("[^"]+",(\[.*\])\);$/gm)].map(([,name,nodes])=>[name,JSON.parse(nodes)]));
const aliases={'circle-user-round':'UserRound','briefcase-business':'Briefcase'};
const nameFor=s=>aliases[s]||s.split('-').map(s=>s[0].toUpperCase()+s.slice(1)).join('');
const attrName=s=>s==='className'?'class':s.replace(/[A-Z]/g,m=>'-'+m.toLowerCase());
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;');
const htmlPath='public/landing/index.html';
const html=readFileSync(htmlPath,'utf8').replace(/<svg\b([^>]*class="[^"]*lucide-([a-z0-9-]+) landing-icon"[^>]*)>[\s\S]*?<\/svg>/g,(whole,attrs,slug)=>{
 const nodes=kit.get(nameFor(slug));if(!nodes)return whole; // Signal, battery and Wi-Fi are status glyphs, not workspace controls.
 return '<svg'+attrs+'>'+nodes.map(([tag,a])=>'<'+tag+Object.entries(a).filter(([k])=>k!=='key').map(([k,v])=>' '+attrName(k)+'="'+esc(v)+'"').join('')+'></'+tag+'>').join('')+'</svg>';
});
writeFileSync(htmlPath,html);console.log('Synced existing Biru icon kit to landing');
