# ANDOS repository architecture and audit

**Audit date:** 2026-12-26 (UTC)  
**Production baseline inspected:** GitHub `main` commit `43e4a4c35c29d41af3c1cef4e2cc605be6f975b8`; Vercel production deployment `dpl_DDJsA9pKkmLZYwYmrr1Lh2REGkE4` was READY/PROMOTED at that commit.  
**Working branch:** `arena/72d71f7d-andos-tp-site`. The branch contains the new isolated `preview/` work; it has not been merged into `main` or promoted to the production project.

## 1. Actual audit scope and limits

I parsed every tracked HTML file, syntax-checked every tracked JavaScript/MJS/CJS file, inspected the key readable JavaScript/CSS source files, build and ownership scripts, Vercel configuration, middleware, Telegram serverless handler, Cloudflare Worker source/configuration, PWA files, documentation, and the complete tracked asset inventory. Generated/minified CSS and large bundles were target-inspected rather than manually read line by line. I also checked the current Vercel project, domain, and deployment metadata through the connected Vercel app.

I did **not** claim a line-by-line security audit of every minified/vendor bundle. In particular, the large `andos1`–`andos6` bundles, vendored Idiomorph, and generated Tailwind CSS were checked through references, syntax/build gates, and targeted inspection rather than manually reading every generated line. Images, SVGs, icons, and videos were inventoried by path and size, not content-audited frame by frame.

The local checkout exposed only the current commit in `git log`; Vercel metadata references earlier commits. I therefore do not claim a complete local review of all remote Git history. I did not read secret values, call live Firebase/Telegram/worker APIs, perform real-device testing, or change production DNS/deployment state.

## 2. System overview

ANDOS is a static, vanilla HTML/CSS/JavaScript PWA hosted on Vercel, with three external integration layers:

```text
Browser
  ├─ Vercel static HTML/CSS/JS and PWA assets
  │    ├─ Firebase Auth / Firestore (browser SDK + /__/ rewrites)
  │    ├─ referral middleware for selected root/ref URLs
  │    └─ service worker for caching and offline fallback
  ├─ Cloudflare Workers
  │    ├─ Free Fire player lookup -> upstream lookup services
  │    └─ SIM lookup -> Numlookup API
  └─ Telegram
       └─ Vercel /api/telegram -> Telegram Bot API + Firestore REST
```

There is no React, Next.js, TypeScript, or application framework in this checkout. The readable application source is concentrated in `src/`; much of the original application is shipped as hashed/minified bundles under `assets/`.

## 3. How the site boots and renders

### 3.1 HTML and script order

`index.html` is the main application shell. Its boot sequence is:

1. `andos1` boot gate and storage shim.
2. `andos2` asset configuration and Google Identity Services.
3. `andos3` service-worker registration/update logic.
4. `andos4`/`andos5` splash and status/splash behavior.
5. Tailwind and other CSS.
6. Firebase compat SDK scripts.
7. `andos6`, the main application bundle.
8. Telegram actions.
9. `morph-rt` (vendored Idiomorph plus the readable helper).
10. `p2-overrides` last, because it wraps/overrides application behavior.

The current `index.html` contains two references to the same `andos6.64f66520.js` asset. That is recorded as a review item, not assumed to be harmless without a browser trace.

`garena.html` is a separate access-gateway shell linked from the main site. It uses external `raw.githubusercontent.com` asset URLs, so its availability and supply chain depend on that external repository as well as Vercel.

`bug-v1.0.html` is explicitly a frozen F1F2 archive. The build script must not modify it.

### 3.2 State and rendering

The architecture documentation and targeted bundle inspection describe this flow:

```text
Firestore onSnapshot
  -> update in-memory orders/requests/wallet/officer state
  -> render() page template
  -> #app write through the andos6 morph fork
  -> renderToasts() and re-initialize listeners/timers
```

`src/morph/helper.js` provides the readable morph glue. It skips video/audio/iframe nodes, carries input state, preserves selected `data-*` state, exposes morph statistics, and defines the `__andosMorphC` hook used by the forked `andos6` bundle. `src/andos6.fork.md` and `tools/reapply-fork.py` define the mechanical fork/reapply contract. `src/p2-overrides.js` and `src/p2-overrides.css` are the readable final override layer; they are not a general-purpose replacement for the app bundle.

### 3.3 Service worker and caching

`sw.js` is a route-aware service worker:

- non-GET requests bypass it;
- API, auth, Firebase, worker, and other strict-bypass hosts are network-only;
- navigations/HTML use network-first with a timeout and offline fallback;
- hashed JS/CSS use cache-first;
- fonts/images use stale-while-revalidate with entry caps;
- only whitelisted videos are cacheable, with byte-range handling and a size cap.

`assets/js/andos3.9011b80a.js` registers `./sw.js` with scope `./` and `updateViaCache: "none"`. It also reacts to service-worker update messages and can clear caches/reload when its build ID differs from the worker's build ID.

**Isolation consequence:** a same-origin `/preview/` page would be within the production service worker's scope. The current worker has no `/preview/` bypass. A separate Vercel origin avoids that problem; a same-origin preview must not be enabled without an explicit, tested service-worker change.

## 4. File ownership map

| Path | Owner / responsibility | Experimental status |
|---|---|---|
| `index.html` | Main app shell, meta tags, boot order, CSS/JS references | Do not edit for preview experiments |
| `garena.html` | Garena access gateway and external asset references | Do not edit for preview experiments |
| `bug-v1.0.html` | Frozen F1F2 archive | Must remain untouched |
| `404.html`, `manifest.json`, `robots.txt`, `sitemap.xml`, `killswitch.json` | PWA/error/routing/support files | Production-owned; no preview changes |
| `assets/js/andos*.js` | Hashed boot/app/Telegram/card bundles | Immutable build outputs; no hand edits |
| `assets/css/*.css` | Hashed style bundles | Immutable build outputs; no hand edits |
| `assets/ff-card/*`, `assets/ff-logo/*`, `assets/photos/*`, `assets/app-icon/*`, `assets/pwa/*` | UI images, logos, icons, and PWA art | Inventory only; no preview edits |
| `assets/*.mp4`, `assets/videos/*` | Large video/media assets | No preview edits; performance review required before replacement |
| `src/p2-overrides.js`, `src/p2-overrides.css` | Readable final override layer | Production changes require approval and build gates |
| `src/morph/helper.js`, `src/morph/vendor-idiomorph.min.js` | Readable morph glue and vendored runtime | Vendor file must not be hand-edited |
| `src/tailwind.generated.css` | Generated Tailwind source used by the build | Regenerate deliberately; do not hand-edit generated output casually |
| `src/ARCHITECTURE.md`, `src/OWNERSHIP.md`, `src/README.md`, `src/andos6.fork.md` | Architecture, namespace, build, and fork contracts | Documentation; update only with corresponding approved changes |
| `tools/build.mjs` | Assemble/hash/verify assets, ownership gate, fork contract, esbuild self-test | Production toolchain; preview does not depend on it |
| `tools/ownership-scan.mjs` | Enforces `__andos*`, `__p2*`, and `__morph*` ownership | Must remain passing |
| `tools/reapply-fork.py` | Mechanical andos6 morph-fork reapplication | Production toolchain; no preview use |
| `tools/tailwind.config.cjs` | Tailwind generation configuration | Production toolchain |
| `sw.js` | Production service worker | Must remain untouched for isolated preview |
| `middleware.js` | Apex-only referral meta/Open Graph overrides | Production-owned; `/preview/` is outside its matcher |
| `vercel.json` | Production rewrites, headers, caching, redirects | Must remain unchanged for isolated preview |
| `api/telegram.js` | Telegram callback/message handler and Firestore REST writes | Production serverless code; never copy secrets into preview |
| `workers/andos-ff/` | Free Fire UID lookup Worker and Wrangler config | Separately deployed Cloudflare Worker |
| `workers/andos-sim/` | SIM lookup Worker and Wrangler config | Separately deployed Cloudflare Worker |
| `scripts/wallet-lock.py` | Operational wallet-lock utility | Not part of the browser runtime |
| `analysis/` | Prior UI/performance reports and screenshots | Historical context, not production source |
| `docs/refer-system-fix-documentation.md` | Referral/Firebase/Telegram documentation | Documentation, excluded from deployment by ignore rules |
| `preview/` | New self-contained experimental site | Safe experimental root; separate Vercel project |

## 5. Routing, deployment, and external services

### Vercel

The production project is `andostosites`. Verified domains are `andos.space`, `www.andos.space` (308 to the apex), and `andostosites.vercel.app`; the latter redirects to the apex through `vercel.json`.

Production is deployed from GitHub `main`. `.vercelignore` excludes source/tooling/docs/workers/scripts and several duplicate/internal files, while retaining `garena.html`. Hashed JS/CSS, videos, and app icons receive long-lived immutable caching where applicable; HTML, `sw.js`, and the manifest receive fresh/no-cache policies.

The production environment contains encrypted variables including `TELEGRAM_BOT_TOKEN`, `FIREBASE_SERVICE_ACCOUNT`, and `TELEGRAM_ADMIN_CHAT_ID`. Their values were not read or exposed. Firebase web configuration in the HTML is client configuration, not a server secret.

### Firebase and referral flow

Firebase project `andos-49b6a` supplies Auth/Firestore. `vercel.json` rewrites `/__/auth/*` and `/__/firebase/*` to the Firebase hosting endpoints. `middleware.js` runs only for the apex host and selected `/ref/:path*` and `/` routes, injecting referral metadata and Open Graph overrides; it fails open to static content on errors.

### Telegram serverless flow

`api/telegram.js` handles callback queries and fail-reply messages. It uses the Telegram Bot API and Firestore REST with a service-account JWT to update request/order state and credit wallets. It requires environment configuration and has not been invoked during this audit.

### Cloudflare Workers

The Workers are separate from the Vercel static deployment and have their own Wrangler configuration. `andos-ff` supports `/player` and `/health`, uses upstream lookup services, caches responses, and applies rate limiting. `andos-sim` supports POST `/lookup` and uses `NUMLOOKUP_API_KEY`; `andos-ff` can use `STARGAMER_KEY`. Neither Worker was deployed or called during this audit.

## 6. Safe versus untouched areas

### Safe to use now

- `preview/` and its separate Vercel project.
- Documentation under `docs/` that is excluded from deployment.
- Local build/scan verification, which does not write production assets in default mode.

### Safe only after explicit approval and normal gates

- Changes to readable files in `src/`, followed by `npm run build --write`, ownership scan, and a preview matrix.
- Changes to production HTML, hashed assets, service worker, routing, API, or Workers.
- Any transfer of a finalized preview feature into `main` or the production Vercel project.

### Must remain untouched during experiments

- `index.html`, `garena.html`, `bug-v1.0.html`.
- Existing hashed assets and production service worker.
- Production `vercel.json`, middleware, Telegram handler, and Worker configuration.
- Production environment variables, Firebase data, Telegram webhooks, and DNS.

## 7. Technical problems and opportunities

1. **Same-origin preview isolation is not currently safe.** The production service worker controls `/`, and `/preview/` is not bypassed. Use a separate origin now. A same-origin route requires an approved routing change plus an explicit SW bypass and regression tests.
2. **Build-ID skew needs review.** `sw.js` currently has `APP_BUILD_ID` `andos-v3-20261222a`, while `andos3.9011b80a.js` has `andos-v3-20261230a`. The client treats mismatches as an update signal and may clear caches/reload. Verify the intended version before changing either file.
3. **Worker origin allowlists are incomplete for the apex site.** Both Worker implementations list Vercel aliases but not `https://andos.space`. The SIM Worker explicitly rejects non-allowlisted origins, and the FF Worker falls back to an alias for CORS. Add the apex origin only after confirming the intended browser calls and testing all allowed origins.
4. **Telegram setup/security review is needed.** The handler includes a `?setup=1` webhook-setup path that derives the webhook URL from request host headers, plus a fallback admin chat ID. Restrict or authenticate setup, validate the host, and require explicit configuration before exposing or modifying this endpoint. No live setup call was made.
5. **External asset dependency in `garena.html`.** `raw.githubusercontent.com` URLs can affect availability, caching, and supply-chain review. Pinning or vendoring approved assets is an opportunity, not an unapproved change.
6. **Large media and cache hygiene.** The trailer is approximately 96.7 MB, and several older hashed bundles are present. Review lazy loading/compression and reference counts before cleanup; immutable caching makes careless deletion or hand edits risky.
7. **Duplicate app-bundle reference.** The two `andos6.64f66520.js` references in `index.html` should be traced in a browser before deciding whether they are intentional.
8. **Observability hardening.** Middleware fails open and the production CSP is Report-Only. These may be deliberate, but referral failures and CSP violations need monitoring before tightening.
9. **Deployment exposure review.** `.vercelignore` excludes Markdown/docs but does not explicitly exclude every file under `analysis/`; confirm the deployed file tree before treating prior screenshots as private.

## 8. Verification performed for this branch

- `npm run build`: PASS, including ownership, byte-for-byte source/live checks, fork contract, and esbuild self-tests after installing the declared toolchain without changing the lockfile.
- `npm run scan`: PASS (five registered exceptions, zero unknown defines).
- Preview local server: HTTP 200 for `/preview/`, its CSS, JS, and `robots.txt`.
- No production files were modified in the final branch diff; production `vercel.json` was restored after an initial local routing experiment.

The separate preview deployment and its HTTP/protection status are recorded in `docs/preview-environment.md`.
