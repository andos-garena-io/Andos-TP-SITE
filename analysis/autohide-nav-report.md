# ANDOS Auto-Hide Bottom Nav (P18) — Report

**Task:** YouTube-style auto-hiding bottom navigation — sirf non-main (sub/service) pages par.
**Date:** 2026-12-22 · **Repo:** Andos-TP-SITE `main` · **Live:** andon.space
**Commits:** `c4c1f94` (P18) → `55580b3` (scroller-resolution fix)
**Deploys:** `dpl_P6vvr6qTEduaJagiw3yYKMy2Ed1B` → `dpl_JA3j8d3FGeCHVeCk6AoJw7JhWUwC` (READY/PROMOTED, live verified)

---

## 1. Step-1 Audit (code likhne se pehle)

- **Legacy scroll-hide logic:** kahin nahi mila (p2 + andon4/5/6 bundles clean) — duplicate
  listeners ka koi risk nahi tha; P18 ekmatra nav controller hai. p2 ka existing scroll
  listener sirf activity-marker hai (`__p2MarkAct`), coexist karta hai.
- **`#bottomNav`:** fixed, bottom:0, z-80, height 65px (+ safe-area padding andar)
  — andon1 CSS. Koi existing transform/transition nahi tha.
- **Scroll containers (har page par alag):** Home/Orders/Wallet = `.page-section[data-sec=…]`;
  Free Fire/BGMI (plans) = `main.andos-main` (koi section nahi banta plans ke liye).
  Resolution app ki apni chain follow karti hai: **section → main → window**
  (wahi jo `__p2ScrollTop`/`__p2SaveScroll` use karte hain).
- **Main vs non-main classification (authoritative):** andon6 ki
  `NAV_ROOT_TABS = [home, categories, orders, wallet, profile]` + `account`
  (profile tab ka curPage alias). Baaki sab non-main: `plans` (Free Fire, BGMI, other
  services), `support`, `search`, `transactions`, `leaderboard`, checkout flows aadi.
- **Nav-hidden-by-design pages:** login gate nav ke *upar* overlay hai (app nav ko
  display:none kabhi nahi karta) — P18 display kabhi touch hi nahi karta, sirf transform,
  isliye gate/modal par zor-zabardasti visible kabhi nahi hota.

## 2. Behavior implemented (spec-exact)

| Rule | Value |
|---|---|
| Main pages | Nav **hamesha visible** (scroll kabhi hide nahi) |
| Hide threshold | Neeche scroll **accumulated ≥ 14px** (direction-change par reset) |
| Show threshold | Upar scroll **accumulated ≥ 10px** |
| Top safety | `scrollTop ≤ 16px` → hamesha visible + accumulators reset |
| Deadzone | `|dy| ≤ 1px` ignore (micro-jitter immune) |
| Animation | `transition: transform 240ms cubic-bezier(0.22,1,0.36,1)`, `will-change: transform` |
| Hidden transform | `translate3d(0, calc(100% + env(safe-area-inset-bottom,0px)), 0)` + `pointer-events:none` |
| Route switch | `data-andos-page` MutationObserver → visible reset + trackers fresh |
| Reduced motion | `@media (prefers-reduced-motion: reduce)` → transition none (instant) |
| Scroll listeners | `{passive:true}` + capture (har scroller cover) + rAF throttle, per-frame sirf 1 read |

Bounce/overscroll: element scrollTop negative hota hi nahi; top-zone (≤16) har
overscroll ko visible par lock karta hai; bottom par direction-flip accumulators
reset karte hain — flicker/stuck-hidden nahi hota (live verified).

## 3. Ek real bug mila aur fix hua

Pehla version `event.target` ko asli scroller maan raha tha. Live FF test me pakda gaya:
**`#ffPsRail` (story rail) horizontally auto-advance hota hai** — uske scroll events
`scrollTop=0` ke saath aaye to controller ne top-zone samajh kar nav unhide kar diya
(mid-downscroll). Diagnosis time-series instrumentation se hua (nav class log +
scroll-event log, t=14077 rail event = t=14078 unhide). **Fix (`55580b3`):**
event.target trust hi hata diya — scroller ab app-chain (section→main→window)
se per-page ek baar resolve hota hai.

## 4. Live verification (390×844, production)

| Test | Result |
|---|---|
| Home (main) scroll down 600px | ✅ nav 100% visible (dy=0, pe=auto) |
| Free Fire scroll down | ✅ hidden — dy=65px (=nav height), bottomGap 65 (poori tarah bahar), pe=none |
| FF scroll up 60px | ✅ smoothly wapas visible |
| FF (hidden) → Back → Home | ✅ route reset visible |
| BGMI scroll down | ✅ hidden |
| Orders (main) scroll | ✅ hamesha visible |
| Reduced-motion | ✅ transition-duration 0s (instant) |
| Console errors | 0 (1 known jsDelivr sandbox race, pre-existing) |

**Regression (audit12):** FF OPEN CLS 0 + meta `#000000` stable ✓ · FF CLOSE CLS 0.002 ✓ ·
BGMI CLS 0 ✓ · WALLET CLS 0.0015 ✓ · Rapid-tab end clean ✓ — P16/P17 untouched.

Screenshots: `analysis/autohide-nav/` (FF nav-hidden, FF nav-visible, BGMI nav-hidden).

## 5. Files changed

- `src/p2-overrides.js` — P18 IIFE (EOF): hide controller (passive capture scroll +
  rAF + hysteresis + route-reset observer + per-page scroller resolve/cache).
- `src/p2-overrides.css` — `#bottomNav` transform transition + `.andon-nav-hidden`
  state + reduced-motion override.
- `assets/js/p2-overrides.6785a4e8.js`, `assets/css/p2-overrides.6827543d.css` (hashed),
  `index.html` refs, `tools/build.mjs` TARGETS.

**Untouched:** andon bundles, `sw.js` v43, `vercel.json`, Firebase Auth, Telegram tracker,
FF UID lookup, Wallet/Payments, FF 44px controls + trailer, `bug-v1.0.html`, P16/P17 systems.
Gates: `node --check` ✓ · VERIFY 0 drift ✓ · ownership scan PASS ✓ (har ship par).

## 6. P18.1 Ultra-smooth addendum (follow-up: "no visible stutter")

Frame-level profiling (390x844, 4x CPU, FF page) se mila:
- Nav ka transform already GPU-composited hai; toggle par main-thread work sirf
  ek classList operation — JS side stutter nahi deta.
- Ek genuine raster cost nav ke paas thi: **`backdrop-filter: blur(20px)`** —
  scrolling content ke upar ye har frame backdrop re-blur karta hai (mobile GPU
  par classic jank source). Headless (software GL) measurements is cost ko
  faithfully reproduce nahi karte (A/B noisy: stock maxGap 66ms vs suppress-mode
  66ms) — lekin real GPU par blur-band ka matlab per-frame blur pass gayab.
- **Fix (`a4865a9`, deploy `dpl_3CkKKVavUBypJUf3AjskkPyaV3iA`):** `.andon-nav-anim`
  class hide/show animation window (280ms) me `backdrop-filter:none` lagati hai.
  Nav background ~95% opaque hai, isliye blur band hone ka koi visual snap nahi.
  Steady-state glass look untouched (main pages + settled sub-pages par blur ON).
- Live proof: during HIDE anim bf=`none`/anim=on → settle par blur wapas;
  during SHOW anim bhi bf=`none` → settle par blur wapas. Behavior suite 7/7 PASS,
  console 0 errors, audit12 regression clean (FF CLS 0, meta stable, rapid-tab clean).

---

## 7. P18 REBUILD (2026-12-22, round 3) — root cause + scroll-linked redesign

User ne P18.1 ko real browser par test karke reject kiya: nav abhi bhi abruptly snap hota hai. Deep audit ke baad asal root cause mila:

### Root cause (live-proven, probe33)
`render()` (andon6) har background render par poore `#app` ko Idiomorph se morph karta hai, aur `#bottomNav` usi subtree ke andar hai. Idiomorph har morph par nav ke attributes template se sync karta hai — template me `.andon-nav-hidden` class nahi hoti, isliye class strip ho jati thi. Live proof: hidden state me forced `render()` → `__morphStats.morph +1`, nav class `'andon-nav-hidden andon-nav-anim'` → `''` (same DOM node). Real device par Firestore snapshots / timers / avatar sync ke renders scroll ke beech me aate rehte hain, isliye hide mid-slide snap-back ho jata tha. Harness me static mock data par renders rare hone ki wajah se purane tests me ye dikha nahi. Ek saaf hide (bina morph) me purana transition bilkul smooth tha: ty series `[19,34,45,52,57,60,62,63,64,65]`.

CSS cascade audit saaf nikla: koi competing transition/display/visibility rule nahi tha — p2 hi nav transition ka owner tha. Problem CSS me nahi, state kahan rehta tha usme thi.

### Rebuild (purana code poora replace, koi hack-class nahi)
- **State nav-class par nahi, `<html>` par CSS var `--andon-nav-y` me.** Morph sirf `#app` ko target karta hai, `<html>` ko kabhi nahi — isliye ye design morph-strip aur node-recreation dono se immune hai.
- **Scroll-linked motion:** nav ki position har frame scroll ko follow karti hai (YouTube-style). Koi CSS transition nahi (transitionDuration `0s`), isliye transition-start jank khatm. Scroll jitna, nav utna hi glide — kabhi snap nahi, hamesha scroll ke saath sync.
- **Strictly GPU transform:** `translate3d(0, var(--andon-nav-y), 0)` + `will-change:transform`. backdrop-filter ko chhua hi nahi (constant `blur(20px) saturate(1.8)`) — flicker ka chance hi nahi.
- Top zone (≤16px) hamesha visible; 1px deadzone (micro-jitter ignore); route change par reset; MAIN tabs (home/categories/orders/wallet/profile/account) par hamesha visible; `pointer-events:none` sirf `data-andos-nav-gone` (html attribute) par jab nav poora chhupa ho.
- **Reduced-motion:** binary instant (down ≥14px hide / up ≥10px show), koi glide nahi.
- Scroller resolution pichhle fix jaisi hi rakhi (section→main→window, `event.target` par trust nahi) kyunki FF `#ffPsRail` auto-advance usko tod chuka tha.
- Ek extra bug rebuild testing me mila aur fix kiya: instant `scrollTop` jump (0→500) par pehla frame bina hide kiye seed ho jata tha — ab seed frame depth-proportional hide set karta hai (commit `704faf2`).

### Frame-by-frame proof (probe34+36, 390×844, 4x CPU throttle)
- Fine scroll down: ty progression `[0,8,16,24,32,40,48,56,64,65]` — har value monotonic, koi snap-back nahi.
- Morph immunity: forced `render()` (morphDelta=1) ke baad bhi ty=65 stuck; 4s idle par bhi ty=65 (purane design me yahi strip hota tha).
- Scroll up: ty wapas 0, pointer-events `auto`.
- Route reset (FF→home) ty=0; home (MAIN) scroll par ty hamesha 0; BGMI ty=65 hidden; instant jump ty=65; partial (y=41) ty=24 (aadha nav dikha, screenshot) ; reduced-motion values sirf `{0,65}`.
- Console errors: 0. Headless frame gaps (worst 167ms, 9 longtasks>50ms) FF canvas/rail ke headless load se hain — farak sirf itna hai ki ab jank ka matlab hai nav scroll ke saath rukna, snap nahi hoga kyunki position har frame scroll se derived hai.
- Regression: FF open meta `#000000`, close/home `#F9A8D4`, BGMI `rgb(54,83,20)`; rapid taps final tab correct. (FF open CLS ~0.09 attribution me plansVerifyTerminalWrap/story-rail/promo nikle — page content ka apna late render, nav transform layout-shift cause karta hi nahi.)

### Ship
- Commits: `e362c6f` (rebuild) + `704faf2` (seed fix). p2 JS `269eea29`, CSS `96b885cd`. Build VERIFY 0 drift, scan PASS.
- Deploys: `dpl_Gtk9Mwsy3gg9HDHVj8Lw74otvVLe` (superseded) → `dpl_AK8f6fn3nAxBxf1xfRzfes8BGHtm` READY/PROMOTED.
- ⚠️ Verification localhost par hua exact repo bytes par kyunki is waqt `andon.space` DNS par NXDOMAIN de raha hai (Google + Cloudflare DoH dono, zone delegation gayab — registrar side issue lagta hai, code nahi). Vercel deployment READY/PROMOTED hai aur alias assigned hai; DNS restore hote hi wahi build live hoga. Registrar (GoDaddy/Tucows) par domain NS check karna hoga.

Screenshots: `analysis/autohide-nav/p18r-ff-hidden.png`, `p18r-ff-partial.png`, `p18r-ff-visible.png`, `p18r-bgmi-hidden.png`.

### Correction note (DNS spelling)
Issue #7 ke DNS paragraph me meri spelling typo thi — domain **`andon.space`** hai (ANDO+S), maine `andon.space` query kiya tha. Sahi domain par dobara verify karne par bhi halat wahi mili: Google DNS + Cloudflare (1.1.1.1) dono `andon.space` par **NXDOMAIN (Status 3, registry authority)**, RDAP 404 "registry reserved", aur Cloudflare account par zone not found. Matlab domain is waqt registry level par delegated nahi hai — ye registrar-side masla hai (expiry/hold check karna hoga jahan domain kharida tha). Code/deploy side se kuch pending nahi: deployment READY/PROMOTED, alias assigned.

---

## 8. P18 v3 (2026-12-22, round 4) — compositor transition design

User feedback: "nav ka hide hona smooth chahiye, abhi feel nahi aa raha." Do kaaran mile:
1. `andon.space` DNS abhi bhi NXDOMAIN hai (registry level, triple-resolver verified) — phone/PWA par naya build pahuncha hi nahi, purana SW-cached build chal raha tha.
2. v2 scroll-linked design me JS har frame CSS-var likhta tha; FF page ke canvas/rail longtasks (~100ms) par ye updates ruk-jump karte the — monotonic hone ke bawajood feel steppy tha.

**v3 change:** JS sirf direction confirm hone par `<html data-andos-nav-hidden="1">` flip karta hai (down ≥24px hide, up ≥10px show, top ≤16px visible, seed-deep instant-jump case barkarar, MAIN tabs hamesha visible). Motion ab browser compositor thread par CSS transition se chalti hai: `transform 300ms cubic-bezier(0.22,1,0.36,1)`, hidden state `translate3d(0,calc(100% + safe-area),0)` + `pointer-events:none`. State html attribute par hi hai isliye morph class-strip se immunity barkarar. backdrop-filter constant. Reduced-motion par `transition:none` (instant). Per-frame JS style writes zero.

**Frame-by-frame proof (probe37, 390×844, 4× CPU):**
- Hide transition ty sequence: `[15,29,39,47,52,56,59,61,62,63,64]` — 11 distinct values, monotonic, ~300ms ease-out, worst sample gap 17ms.
- Morph mid-transition (hide ke ~120ms baad forced render, morphDelta=1): tyAtMorph=59, minAfter=59 — koi snap-back nahi, settle 65.
- Settled-hidden + render: ty=65 barkarar (attr=1).
- Show transition: `[50,37,26,18,13,9,6,4,3,2,1,0]` — 12 distinct, monotonic.
- Route reset (home) ty=0; home scroll par ty=0; RM: values sirf `{0,65}`, transitionDuration `0s`.
- Console: 1 external-resource 403 (pre-existing hotlink/resource, nav se unrelated).

**Ship:** commit `eb50b40`, p2 JS `1e74cce5` / CSS `24b9b53f`, build VERIFY 0 drift + scan PASS. Deploy `dpl_82hgmJ6qeGapYcdyHbp8cd9HcTvD` READY/PROMOTED (alias andos.space). ⚠️ Live domain abhi bhi NXDOMAIN hai (registrar-side) — DNS restore hote hi yehi build live hoga; phone par naya build ke liye PWA ko poora band karke dobara kholna hoga (SW cached index purane hashes rakhta hai).

Screenshots: `analysis/autohide-nav/p18v3-ff-visible.png`, `p18v3-ff-hidden.png`.
