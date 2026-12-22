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
