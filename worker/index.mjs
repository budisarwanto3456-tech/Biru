import {syncApi} from './api.mjs';
import {authApi,authenticatedSync} from './auth.mjs';
import assets from './assets.generated.mjs';
const mime={html:'text/html; charset=utf-8',js:'application/javascript; charset=utf-8',css:'text/css; charset=utf-8',json:'application/json; charset=utf-8',webmanifest:'application/manifest+json',txt:'text/plain; charset=utf-8',png:'image/png',svg:'image/svg+xml',ico:'image/x-icon',woff2:'font/woff2',webp:'image/webp'};
export default {async fetch(request,env){
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/auth/'))return authApi(request,env);
  if(path==='/api/sync')return authenticatedSync(request,env,syncApi);
  if(path.startsWith('/api/'))return new Response('Not found',{status:404,headers:{'cache-control':'no-store'}});
  if(request.method!=='GET'&&request.method!=='HEAD')return new Response('Method not allowed',{status:405});
  let key=path==='/'?'/index.html':path;
  if(!assets[key]&&key.endsWith('/'))key+='index.html';
  const item=assets[key];
  if(!item)return new Response('Not found',{status:404});
  const ext=key.split('.').at(-1);
  const headers={'content-type':mime[ext]||'application/octet-stream','cache-control':key.startsWith('/_next/static/')?'public,max-age=31536000,immutable':'no-cache','x-content-type-options':'nosniff','referrer-policy':'same-origin'};
  if(key==='/sw.js')headers['service-worker-allowed']='/';
  return new Response(request.method==='HEAD'?null:Uint8Array.from(atob(item),c=>c.charCodeAt(0)),{headers});
}};
