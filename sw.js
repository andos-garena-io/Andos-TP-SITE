/* ANDOS Production Service Worker v3 — Cache Versioning, Legacy PWA Auto-Purge & Fresh HTML Guarantee
 * v43 (2026-12-22): Route-aware runtime caching upgrade
 *  - HTML/navigation: Network-First (3s timeout) + offline cache fallback -> fresh deploy hamesha turant milta hai
 *  - Hashed JS/CSS (<hash> naam wale): Cache-First -> repeat visit par 0ms, stale risk zero (har change = naya hash)
 *  - Photos / icons / fonts: Stale-While-Revalidate + entry-cap (LRU-style trim) -> turant cache se, background me fresh
 *  - Videos: sirf whitelist (home hero video + splash) cache hote hain Range-slice support ke saath.
 *    Baaki saari videos (92 MB trailer samet) network-only — SW kabhi unhe intercept/cache nahi karta.
 *  - API / Auth / Firestore / Workers / payments: hamesha network-only (strict bypass, kabhi cache nahi)
 *  - Install par koi heavy precache nahi — sirf chhote app icons. Baaki sab "cache as you visit".
 */
const CACHE_VERSION = 'v47';
const STATIC_CACHE = 'andos-static-' + CACHE_VERSION; // hashed JS/CSS (cache-first) + baki static (SWR)
const IMG_CACHE = 'andos-img-' + CACHE_VERSION; // photos / icons (SWR)
const FONT_CACHE = 'andos-font-' + CACHE_VERSION; // Google Fonts CSS + woff2 (SWR)
const MEDIA_CACHE = 'andos-media-' + CACHE_VERSION; // whitelist videos, Range support ke saath
const HTML_CACHE = 'andos-html-' + CACHE_VERSION; // navigation offline fallback copies
const CURRENT_CACHES = [STATIC_CACHE, IMG_CACHE, FONT_CACHE, MEDIA_CACHE, HTML_CACHE];
const APP_BUILD_ID = 'andos-v3-20261222a';

// Entry caps — phone storage kabhi overflow nahi hoga (purana FIFO-order trim = LRU-style)
const MAX_STATIC_ENTRIES = 120;
const MAX_IMG_ENTRIES = 150;
const MAX_FONT_ENTRIES = 48;
const MAX_MEDIA_ENTRIES = 4;
const VIDEO_CACHE_MAX_BYTES = 15 * 1024 * 1024; // 15 MB per-file cap — isse badi video SW cache me jayegi hi nahi
const NAV_NETWORK_TIMEOUT_MS = 3000;

// Sirf ye videos cache eligible hain (chhoti + har visit kaam ki). Trailer (92 MB) is list me NAHI hai.
const CACHEABLE_VIDEO_PATHS = new Set([
  '/assets/lv_0_20261110151827.mp4', // home screen hero video (5.7 MB)
  '/assets/videos/splash-loading.mp4' // boot splash (443 KB)
]);

// Cross-origin hosts jinhe runtime cache diya jaa sakta hai. Iske alawa sab cross-origin network-only.
const CACHEABLE_HOSTS = new Set([
  'fonts.googleapis.com',
  'fonts.gstatic.com',
  'cdnjs.cloudflare.com',
  'cdn.jsdelivr.net',
  'www.gstatic.com',
  'cdn.tailwindcss.com'
]);

const PRECACHE_URLS = [
  './assets/app-icon/logo-192.png',
  './assets/app-icon/logo-512.png'
];

self.addEventListener('install', (event) => {
  event.waitUntil((async () => {
    try {
      // Saare current buckets pehle se bana do (status/messages consistent rahein)
      const imgCache = await caches.open(IMG_CACHE);
      await Promise.all([
        caches.open(STATIC_CACHE),
        caches.open(FONT_CACHE),
        caches.open(MEDIA_CACHE),
        caches.open(HTML_CACHE)
      ]);
      // Install-time precache sirf chhote icons — koi video/heavy media nahi (bandwidth + storage safe)
      await Promise.allSettled(
        PRECACHE_URLS.map((url) =>
          fetch(url, { cache: 'reload' }).then((res) => {
            if (res && res.ok) return imgCache.put(url, res.clone());
          })
        )
      );
    } catch (e) {}
    // Activate v3 immediately without waiting for old tabs/PWA shells to close
    await self.skipWaiting();
  })());
});

async function notifyAndUpgradeClients() {
  // Sirf notify — KABHI client ko zabardasti navigate/reload mat karo: standalone PWA ke boot/render ke
  // beech me forced navigation = white flash + erratic reload (old behavior, removed).
  // Upgrade ka decision client ke paas hai (andos3 o(): boot complete + #app content
  // dikh raha ho tabhi reload, session me ek baar).
  try {
    const windows = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    for (const client of windows) {
      try {
        client.postMessage({
          type: 'ANDOS_SW_UPDATED',
          version: CACHE_VERSION,
          cacheName: STATIC_CACHE,
          buildId: APP_BUILD_ID
        });
      } catch (e) {}
    }
  } catch (e) {}
}

self.addEventListener('activate', (event) => {
  event.waitUntil((async () => {
    // 1. Saare purane ANDOS cache buckets delete (orphan hashed assets samet) — dusri apps ke caches ko haath nahi
    try {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key.startsWith('andos-') && !CURRENT_CACHES.includes(key))
          .map((key) => caches.delete(key))
      );
    } catch (e) {}

    // 2. Immediately claim control of all open tabs & installed standalone PWA windows
    try { const hc = await caches.open(HTML_CACHE); const reqs = await hc.keys(); await Promise.all(reqs.map((r) => hc.delete(r))); } catch (e) {}
    await self.clients.claim();
  })().then(() => {
    // 3. Fire AFTER `activate` resolves to `'activated'` so `fetch` event dispatch NEVER deadlocks!
    setTimeout(notifyAndUpgradeClients, 60);
  }));
});

self.addEventListener('message', (event) => {
  const data = event.data || {};
  if (data.type === 'SKIP_WAITING') {
    self.skipWaiting();
    return;
  }
  if (data.type === 'ANDOS_SW_STATUS' && event.source) {
    event.waitUntil((async () => {
      const keys = await caches.keys();
      event.source.postMessage({
        type: 'ANDOS_SW_STATUS_REPLY',
        version: CACHE_VERSION,
        cacheName: STATIC_CACHE,
        buildId: APP_BUILD_ID,
        activeCaches: keys
      });
    })());
  }
});

// ---------- helpers ----------

function isHashedStatic(url) {
  // /assets/js/andos6.cb757d3c.js, /assets/css/p2-overrides.e64fa2fd.css — naam me 8-char hash = immutable content
  return /\/assets\/(js|css)\/[^/]+\.[a-z0-9]{8}\.(js|css)$/i.test(url.pathname);
}

function isVideoRequest(req, url) {
  return req.destination === 'video' || /\.(mp4|webm|mov|m4v|ogv)$/i.test(url.pathname);
}

function isFontRequest(req, url) {
  return (
    url.hostname === 'fonts.googleapis.com' ||
    url.hostname === 'fonts.gstatic.com' ||
    req.destination === 'font' ||
    /\.(woff2|woff|ttf|otf)$/i.test(url.pathname)
  );
}

function isImageRequest(req, url) {
  return req.destination === 'image' || /\.(png|jpe?g|webp|gif|svg|ico|avif)$/i.test(url.pathname);
}

// STRICT BYPASS — in requests ko SW kabhi cache/intercept nahi karega (hamesha seedha network)
function isBypassed(req, url) {
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return true;
  const host = url.hostname;
  const path = url.pathname;
  if (path === '/sw.js' || path === '/killswitch.json') return true;
  if (path === '/api' || path.startsWith('/api/')) return true;
  if (path.startsWith('/__/')) return true; // Firebase auth/firebase proxies (__/auth, /__/firebase)
  if (host.endsWith('.workers.dev') || host === 'workers.dev') return true; // saare Cloudflare Workers
  if (/(^|\.)(andos-tg-proxy|andos-ff|andos-sim|andos-tracker|andos-bot)(\.|$)/.test(host)) return true;
  if (host === 'accounts.google.com') return true; // Google Sign-In
  if (host.endsWith('.googleapis.com') && host !== 'fonts.googleapis.com') return true; // Firestore/Auth/Storage APIs
  if (host.endsWith('firebaseapp.com') || host.endsWith('firebasedatabase.app') || host.endsWith('firebaseio.com')) return true;
  // Cross-origin: sirf allowlist wale hosts cacheable, baaki sab network-only
  if (url.origin !== self.location.origin && !CACHEABLE_HOSTS.has(host)) return true;
  return false;
}

async function trimCache(cacheName, maxEntries) {
  // FIFO order me sabse purane entries delete — Cache.keys() insertion order deta hai (LRU-style asar ke liye kaafi)
  try {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const excess = keys.slice(0, keys.length - maxEntries);
    await Promise.all(excess.map((k) => cache.delete(k).catch(() => {})));
  } catch (e) {}
}

async function cacheFirst(req, cacheName, maxEntries) {
  const cache = await caches.open(cacheName);
  const hit = await cache.match(req.url);
  if (hit) return hit;
  const fresh = await fetch(req);
  if (fresh && fresh.status === 200) {
    cache.put(req.url, fresh.clone()).then(() => trimCache(cacheName, maxEntries)).catch(() => {});
  }
  return fresh;
}

function staleWhileRevalidate(event, req, cacheName, maxEntries, allowOpaque) {
  return (async () => {
    const cache = await caches.open(cacheName);
    const hit = await cache.match(req.url);
    const network = fetch(req).then(async (fresh) => {
      if (fresh && (fresh.status === 200 || (allowOpaque && fresh.type === 'opaque'))) {
        try {
          await cache.put(req.url, fresh.clone());
          await trimCache(cacheName, maxEntries);
        } catch (e) {}
      }
      return fresh;
    });
    if (hit) {
      // Peeche background me refresh — agli visit fresh milega, is visit turant purana (instant feel)
      if (event && event.waitUntil) event.waitUntil(network.catch(() => {}));
      else network.catch(() => {});
      return hit;
    }
    return network;
  })();
}

async function networkFirstNavigation(event, req, url) {
  const cache = await caches.open(HTML_CACHE);
  const indexKey = new URL('/index.html', self.location.origin).href;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), NAV_NETWORK_TIMEOUT_MS);
  try {
    const fresh = await fetch(req, { cache: 'no-store', signal: controller.signal });
    clearTimeout(timer);
    if (fresh && fresh.status === 200) {
      try {
        await cache.put(req.url, fresh.clone());
        if (url.pathname === '/' || url.pathname.endsWith('/index.html')) {
          await cache.put(indexKey, fresh.clone());
          await cache.put(new URL('/', self.location.origin).href, fresh.clone());
        }
      } catch (e) {}
    }
    return fresh;
  } catch (e) {
    clearTimeout(timer);
    // Offline / slow network: pehle is exact URL ki cached copy, phir index fallback
    const hit = (await cache.match(req.url)) || (await cache.match(indexKey)) || (await cache.match('/'));
    if (hit) return hit;
    // Cache bhi nahi hai — ek baar bina timeout ke network try karo (browser apna error dega agar offline hai)
    return fetch(req, { cache: 'no-store' });
  }
}

// ---------- video: whitelist only, Range-slice support ke saath ----------

const videoCacheStarted = new Set(); // ek hi URL ka background full-fetch ek session me ek baar

async function serveVideoFromCache(cached, req) {
  const blob = await cached.clone().blob();
  const total = blob.size;
  const type = cached.headers.get('content-type') || blob.type || 'video/mp4';
  const baseHeaders = {
    'Content-Type': type,
    'Accept-Ranges': 'bytes',
    'Access-Control-Allow-Origin': '*'
  };
  const range = req.headers.get('range');
  if (!range) {
    return new Response(blob, { status: 200, headers: { ...baseHeaders, 'Content-Length': String(total) } });
  }
  const m = /bytes=(\d*)-(\d*)/.exec(range);
  if (!m) {
    return new Response(blob, { status: 200, headers: { ...baseHeaders, 'Content-Length': String(total) } });
  }
  let start, end;
  if (!m[1] && m[2]) {
    // suffix range: bytes=-N (aakhri N bytes)
    start = Math.max(total - parseInt(m[2], 10), 0);
    end = total - 1;
  } else {
    start = parseInt(m[1], 10) || 0;
    end = m[2] ? parseInt(m[2], 10) : total - 1;
  }
  if (start > end || start >= total) {
    return new Response(null, {
      status: 416,
      headers: { ...baseHeaders, 'Content-Range': 'bytes */' + total }
    });
  }
  end = Math.min(end, total - 1);
  const slice = blob.slice(start, end + 1);
  return new Response(slice, {
    status: 206,
    headers: {
      ...baseHeaders,
      'Content-Length': String(slice.size),
      'Content-Range': 'bytes ' + start + '-' + end + '/' + total
    }
  });
}

async function handleWhitelistedVideo(event, req, url) {
  const cache = await caches.open(MEDIA_CACHE);
  const hit = await cache.match(url.href);
  if (hit) return serveVideoFromCache(hit, req);

  // Pehli baar: network se native streaming (Range intact) — playback bilkul affect nahi hota
  const fresh = await fetch(req);

  // Peeche background me puri 200 copy cache karo taaki agli baar Range slices SW de sake.
  // Size cap check: 15 MB se badi file kabhi cache nahi hogi (storage safety).
  if (fresh && (fresh.status === 200 || fresh.status === 206) && !videoCacheStarted.has(url.href)) {
    videoCacheStarted.add(url.href);
    const bg = (async () => {
      try {
        const full = await fetch(new Request(url.href, { method: 'GET' }));
        if (full && full.status === 200) {
          const len = parseInt(full.headers.get('content-length') || '', 10);
          if (!len || len <= VIDEO_CACHE_MAX_BYTES) {
            await cache.put(url.href, full.clone());
            await trimCache(MEDIA_CACHE, MAX_MEDIA_ENTRIES);
          }
        }
      } catch (e) {}
    })();
    if (event && event.waitUntil) event.waitUntil(bg);
    else bg.catch(() => {});
  }
  return fresh;
}

// ---------- fetch router ----------

self.addEventListener('fetch', (event) => {
  const req = event.request;
  if (req.method !== 'GET') return; // non-GET hamesha network-only (bypass)
  let url;
  try {
    url = new URL(req.url);
  } catch (e) {
    return;
  }

  // 1. Strict bypass — API/Auth/Firestore/Workers/payments kabhi SW cache me nahi
  if (isBypassed(req, url)) return;

  // 2. Navigation / HTML — Network-First (deploy turant dikhega) + offline fallback
  if (
    req.mode === 'navigate' ||
    req.destination === 'document' ||
    url.pathname === '/' ||
    url.pathname.endsWith('.html')
  ) {
    event.respondWith(networkFirstNavigation(event, req, url).catch(() => fetch(req)));
    return;
  }

  // 2b. manifest.json — hamesha fresh try, cache sirf offline fallback
  if (url.pathname.endsWith('/manifest.json')) {
    event.respondWith(
      fetch(req, { cache: 'no-store' }).catch(async () => {
        const hit = await caches.match(req.url);
        if (hit) return hit;
        throw new Error('manifest unavailable');
      })
    );
    return;
  }

  // 3. Videos — whitelist wali hi SW handle karega (Range-safe), baaki sab network-only pass-through
  if (isVideoRequest(req, url)) {
    if (!CACHEABLE_VIDEO_PATHS.has(url.pathname)) return; // trailer samet sab network se stream honge
    event.respondWith(handleWhitelistedVideo(event, req, url).catch(() => fetch(req)));
    return;
  }

  // 4. Hashed JS/CSS + versioned Firebase SDK (gstatic) — Cache-First (instant repeat, stale impossible)
  if (
    isHashedStatic(url) ||
    (url.hostname === 'www.gstatic.com' && url.pathname.startsWith('/firebasejs/'))
  ) {
    event.respondWith(cacheFirst(req, STATIC_CACHE, MAX_STATIC_ENTRIES).catch(() => fetch(req)));
    return;
  }

  // 5. Fonts — Stale-While-Revalidate
  if (isFontRequest(req, url)) {
    event.respondWith(staleWhileRevalidate(event, req, FONT_CACHE, MAX_FONT_ENTRIES, false).catch(() => fetch(req)));
    return;
  }

  // 6. Photos / icons / images — Stale-While-Revalidate + LRU cap (photos sab cache honge, storage bounded)
  if (isImageRequest(req, url)) {
    event.respondWith(staleWhileRevalidate(event, req, IMG_CACHE, MAX_IMG_ENTRIES, true).catch(() => fetch(req)));
    return;
  }

  // 7. Baaki same-origin static (unhashed JS/CSS, JSON, cdnjs/tailwind/jsdelivr assets) — SWR
  event.respondWith(staleWhileRevalidate(event, req, STATIC_CACHE, MAX_STATIC_ENTRIES, false).catch(() => fetch(req)));
});
