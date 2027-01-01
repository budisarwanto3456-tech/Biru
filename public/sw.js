const CACHE='biru-notes-p15-landing';
const shell=['/','/manifest.webmanifest','/icon-192.png','/icon-512.png'];
const isStatic=path=>path.startsWith('/_next/static/')||shell.includes(path);
const safeResponse=response=>response.ok&&!response.redirected&&response.type!=='opaqueredirect'&&new URL(response.url,self.location.origin).origin===self.location.origin;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(shell.map(async path=>{
      const response=await fetch(path,{cache:'reload'});
      if(!safeResponse(response))throw Error('Biru shell unavailable');
      if(path==='/'){
        const html=await response.clone().text();
        if(!html.includes('/_next/static/'))throw Error('Biru shell unavailable');
      }
      await cache.put(path,response);
    }));
    const page=await cache.match('/');
    const html=await page.text();
    const paths=[...new Set([...html.matchAll(/(?:src|href)="(\/\_next\/static\/[^"]+)"/g)].map(m=>m[1]))];
    await Promise.allSettled(paths.map(async path=>{const response=await fetch(path);if(safeResponse(response))await cache.put(path,response)}));
    await self.skipWaiting();
  })());
});
self.addEventListener('activate',event=>event.waitUntil((async()=>{
  await Promise.all((await caches.keys()).filter(key=>key.startsWith('biru-notes-')&&key!==CACHE).map(key=>caches.delete(key)));
  await self.clients.claim();
})()));
self.addEventListener('fetch',event=>{
  const url=new URL(event.request.url);
  // Landing page stays outside the app-shell offline navigation fallback.\n  if(url.pathname==='/landing'||url.pathname.startsWith('/landing/'))return;\n  if(event.request.method!=='GET'||url.origin!==self.location.origin||(!isStatic(url.pathname)&&event.request.mode!=='navigate')||url.pathname.startsWith('/api/')||url.pathname.startsWith('/cdn-cgi/')||['/signin-with-chatgpt','/signout-with-chatgpt','/callback'].includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(url.pathname.startsWith('/_next/static/')){const hit=await cache.match(event.request);if(hit)return hit}
    try{
      const response=await fetch(event.request);
      if(safeResponse(response)&&isStatic(url.pathname)){try{await cache.put(event.request,response.clone())}catch{/* offline cache is best-effort */}}
      return response;
    }catch{
      return await cache.match(event.request)||(event.request.mode==='navigate'?await cache.match('/'):undefined)||Response.error();
    }
  })());
});
self.addEventListener('notificationclick',event=>{event.notification.close();const id=event.notification.data?.noteId;event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});if(windows.length){const client=windows[0];await client.focus();if(id)client.postMessage({type:'OPEN_NOTE',noteId:id,accountId:event.notification.data?.accountId})}else await self.clients.openWindow('/')})())});
