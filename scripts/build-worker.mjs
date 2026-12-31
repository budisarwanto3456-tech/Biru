import {readdir,readFile,writeFile,mkdir,rm,copyFile} from 'node:fs/promises';
import {resolve,relative,join} from 'node:path';
import {build} from 'esbuild';
const out=resolve('out'),files={};
async function walk(dir){for(const f of await readdir(dir,{withFileTypes:true})){const p=join(dir,f.name);if(f.isDirectory())await walk(p);else files['/'+relative(out,p).replaceAll('\\','/')]=(await readFile(p)).toString('base64')}}
await walk(out);
await writeFile('worker/assets.generated.mjs','export default '+JSON.stringify(files)+';\n');
try{
 await rm('dist',{recursive:true,force:true});await mkdir('dist/server',{recursive:true});await mkdir('dist/.openai',{recursive:true});
 await build({entryPoints:['worker/index.mjs'],bundle:true,format:'esm',platform:'browser',target:'es2022',minify:true,outfile:'dist/server/index.js'});
 await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
 console.log('Worker built with '+Object.keys(files).length+' exported frontend assets');
}finally{await rm('worker/assets.generated.mjs',{force:true})}
