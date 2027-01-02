const CACHE='biru-notes-p21-identity';
const shell=['/','/landing/styles.css','/landing/script.js','/landing/assets/biru-icon.png','/landing/assets/hero-glass.webp','/landing/assets/gsap.min.js','/landing/assets/ScrollTrigger.min.js','/app/','/manifest.webmanifest','/icon-192.png','/icon-512.png','/brand/biru-app-192.png','/brand/biru-app-512.png','/brand/favicon.png','/brand/biru-mark.webp','/brand/biru-wordmark.webp','/mascot/idle.webp','/mascot/wave.webp','/mascot/write.webp','/mascot/happy.webp','/mascot/privacy.webp','/mascot/curious.webp'];
const isStatic=path=>path.startsWith('/_next/static/')||shell.includes(path);
const safeResponse=response=>response.ok&&!response.redirected&&response.type!=='opaqueredirect'&&new URL(response.url,self.location.origin).origin===self.location.origin;

self.addEventListener('install',event=>{
  event.waitUntil((async()=>{
    const cache=await caches.open(CACHE);
    await Promise.all(shell.map(async path=>{
      const response=await fetch(path,{cache:'reload'});
      if(!safeResponse(response))throw Error('Biru shell unavailable');
      if(path==='/app/'){
        const html=await response.clone().text();
        if(!html.includes('/_next/static/'))throw Error('Biru shell unavailable');
      }
      await cache.put(path,response);
    }));
    const pages=await Promise.all(['/','/app/'].map(path=>cache.match(path)));
    const html=(await Promise.all(pages.map(page=>page.text()))).join('');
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
  if(event.request.method!=='GET'||url.origin!==self.location.origin||(!isStatic(url.pathname)&&event.request.mode!=='navigate')||url.pathname.startsWith('/api/')||url.pathname.startsWith('/cdn-cgi/')||['/signin-with-chatgpt','/signout-with-chatgpt','/callback'].includes(url.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    if(url.pathname.startsWith('/_next/static/')){const hit=await cache.match(event.request);if(hit)return hit}
    try{
      const response=await fetch(event.request);
      if(safeResponse(response)&&isStatic(url.pathname)){try{await cache.put(event.request,response.clone())}catch{/* offline cache is best-effort */}}
      return response;
    }catch{
      return await cache.match(event.request)||(event.request.mode==='navigate'?await cache.match(url.pathname.startsWith('/app')?'/app/':'/'):undefined)||Response.error();
    }
  })());
});
self.addEventListener('notificationclick',event=>{event.notification.close();const id=event.notification.data?.noteId;event.waitUntil((async()=>{const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});const appWindow=windows.find(w=>new URL(w.url).pathname.startsWith('/app'));if(appWindow){const client=appWindow;await client.focus();if(id)client.postMessage({type:'OPEN_NOTE',noteId:id,accountId:event.notification.data?.accountId})}else await self.clients.openWindow(id?'/app/?note='+encodeURIComponent(id):'/app/')})())});
