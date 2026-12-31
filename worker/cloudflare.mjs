// Standalone Cloudflare Worker entry. The original Sites deployment is unchanged.
import site from '../dist/server/index.js';

const json = (body, status) => new Response(JSON.stringify(body), {
  status, headers: {'content-type':'application/json; charset=utf-8', 'cache-control':'private, no-store'}
});

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    // ctx.access is supplied by Cloudflare after successful Access authentication.
    // Never trust identity headers supplied by a visitor to the standalone Worker.
    if (!ctx.access) {
      if (url.pathname.startsWith('/api/')) return json({error:'Akses Cloudflare diperlukan.'}, 401);
      return new Response('Biru Notes — aktifkan Cloudflare Access untuk masuk.', {
        status: 403, headers: {'content-type':'text/plain; charset=utf-8','cache-control':'no-store'}
      });
    }
    let identity;
    try { identity = await ctx.access.getIdentity(); } catch {}
    const email = typeof identity?.email === 'string' ? identity.email.trim().toLowerCase() : '';
    if (!email || email.length > 320 || !email.includes('@')) return json({error:'Identitas Cloudflare tidak tersedia.'}, 403);
    if (url.pathname === '/signout-with-chatgpt') return Response.redirect(new URL('/cdn-cgi/access/logout',url), 302);
    const headers = new Headers(request.headers);
    for (const name of [...headers.keys()]) {
      if (name.toLowerCase().startsWith('oai-authenticated-user-')) headers.delete(name);
    }
    // A separate identity namespace prevents accidental mixing with ChatGPT Sites data.
    headers.set('oai-authenticated-user-id', 'cloudflare:' + email);
    headers.set('oai-authenticated-user-email', email);
    headers.set('oai-authenticated-user-full-name', email);
    return site.fetch(new Request(request, {headers}), env);
  }
};
