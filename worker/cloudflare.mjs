import {authApi,authenticatedSync,json} from './auth.mjs';
import {syncApi} from './api.mjs';
import {smartApi} from './smart.mjs';
export default {
 async fetch(request,env) {
  const path=new URL(request.url).pathname;
  if(path.startsWith('/api/auth/'))return authApi(request,env);
  if(path==='/api/sync')return authenticatedSync(request,env,syncApi);
  if(path==='/api/smart')return authenticatedSync(request,env,smartApi);
  if(path.startsWith('/api/'))return json({error:'Tidak ditemukan.'},404);
  return env.ASSETS.fetch(request);
 }
};
