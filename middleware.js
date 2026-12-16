// ANDOS Routing Middleware — server-side meta overrides for referral links.
//
// Scope (strict, whitelist):
//   - Host: sirf https://andos.space. Alias (andostosites.vercel.app) aur
//     www.andos.space ko PASS-THROUGH kiya jata hai taaki vercel.json ka 308
//     host-redirect aur domain redirect apne aap chalte rahein (guardrail).
//   - Path: sirf /ref/CODE aur root / with ?ref= | ?referral= query. Matcher
//     whitelist se /__/auth/*, /__/firebase/*, /assets/*, /sw.js etc. KABHI
//     is middleware me nahi aate (auth proxy + cache headers untouched).
//
// Behavior: static /index.html fetch karke (path middleware ke bahar → loop
//   nahi) do cheezein inject/override hoti hain:
//     1. <meta name="andos:ref" content="CODE">   (server-side ref signal)
//     2. og:url + twitter:url → ref-carrying absolute URL
//        (https://andos.space/?ref=CODE — share form me referral preserve)
//   Frontend referral capture (code|ref| referral → location.search se) ko
//   koi chhooth nahi: /ref/CODE ko index.html ka pehla head script
//   /?ref=CODE me history.replaceState se normalize karta hai (static, pehle
//   se index.html me maujood).
//
// Fail-open: kisi bhi error par undefined return = static chain aage.

const HTML_ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export default async function middleware(request) {
  try {
    if (request.method !== 'GET') return;

    const url = new URL(request.url);
    // Guardrail: sirf apex host — baaki sab pass-through (existing redirects chalein).
    if (url.hostname !== 'andos.space') return;

    const path = url.pathname;
    let ref = null;
    const m = path.match(/^\/ref\/([A-Za-z0-9_-]{1,64})\/?$/);
    if (m) {
      ref = m[1];
    } else if (path === '/' || path === '/index.html') {
      const q = url.searchParams;
      ref = q.get('ref') || q.get('referral');
      if (!ref) return; // plain root → bilkul untouched static response
    } else {
      return; // safety pass-through (normally matcher se bahar)
    }
    ref = String(ref).slice(0, 64);

    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => HTML_ESC[c]);
    const canon = 'https://andos.space/?ref=' + encodeURIComponent(ref);

    const res = await fetch(new URL('/index.html', url).toString(), {
      headers: { accept: 'text/html' },
    });
    if (!res.ok) return; // fail-open

    let html = await res.text();
    html = html.replace(/(<meta property="og:url" content=")[^"]*(")/, '$1' + canon + '$2');
    html = html.replace(/(<meta name="twitter:url" content=")[^"]*(")/, '$1' + canon + '$2');
    const inject = '<meta name="andos:ref" content="' + esc(ref) + '">';
    html = html.includes('<head>') ? html.replace('<head>', '<head>' + inject) : inject + html;

    const headers = new Headers();
    headers.set('content-type', 'text/html; charset=utf-8');
    headers.set('cache-control', 'no-store'); // ref-varied HTML kabhi cache na ho
    return new Response(html, { status: 200, headers });
  } catch (e) {
    return undefined; // fail-open: static chain aage
  }
}

export const config = { matcher: ['/ref/:path*', '/'] };
