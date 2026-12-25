# Header / Wave Smoothness Audit + Refactor — Report (2026-12-22, P18-v4)

Scope: full active codebase audit (`index.html`, `andon1–6` bundles, `andon1–5` CSS,
Tailwind static, `src/p2-overrides.*`, `src/morph/helper.js`, `sw.js`) — no blind
patches; root causes fixed in place; dead code deleted. Domain: `andon.space`.

## Root causes found

### FF Max plans page — wave/hero
1. `.ff-ps-wave-bottom` ran an **infinite paint animation** (`ffWaveForward 8s linear`,
   animating `background-position`) plus `filter: drop-shadow(...)` on the same strip
   → constant repaint forever, competing with scroll.
2. `#waveSnow` canvas repainted the full hero every rAF with a mask composite and
   **never paused off-screen** (only reduced-motion/hidden guards).
3. Fractional banner height (`aspect-ratio 1672/941` → 219.5px @390w) + 32px wave
   block → sub-pixel seam risk at the dock point.

### Home header (`nav.glass-nav.enterprise-nav`)
4. Single-threshold `is-scrolled` flip at 18px, **zero hysteresis** — measured 27 class
   toggles while oscillating 10↔26px (flicker).
5. Transition animated `backdrop-filter` (non-interpolable → pop) with blur jumping
   none→16px; 280ms.
6. `__andosPaintHomeHdr` (andon4) ran `querySelector` + 2× `setProperty` + meta writes
   **every scroll rAF**; `syncHomeHeroNav` (andon6) re-queried DOM per scroll event.

### App-wide
7. `will-change` ×35 permanent rules in andon1 CSS (incl. `.action-btn{transform,box-shadow}`)
   → layer memory pressure. Permanent `will-change` on `#bottomNav` too.
8. `.catd-bar` dead `backdrop-filter:blur(12px)` in andon1 (andon5 solid wins);
   duplicate `.is-scrolled` rule in andon5; root overscroll double-rule
   (`none` andon1 vs `contain!important` andon5).

### SW freshness
9. `sw.js` navigation = NetworkFirst 3000ms abort → cached index fallback. On slow
   mobile networks the abort fires often → stale shell (old hashes) served; new
   deploys may not reach the PWA promptly. Nothing purged HTML cache on activate.

## Changes made (exact)

- **`src/p2-overrides.css`** (live `p2-overrides.dc3e69de.css`):
  - Wave rule: removed `animation:ffWaveForward…` + `filter:drop-shadow…`;
    `@keyframes ffWaveForward` deleted. Wave is now `position:sticky;top:0;z-index:30`
    with solid `#000` background + safe-area padding (`padding-bottom:env(safe-area-inset-top)`,
    visually top due to `scaleY(-1)`), `background-origin:content-box;bottom left`.
    Behavior per product spec: scroll up → banner/title/snow scroll away, wave docks
    at top as header; scroll back → wave returns below banner. Pure CSS sticky —
    zero JS, compositor-driven, momentum-proof. Solid strip also kills any
    fractional-height seam.
  - Home header: transition rewritten to `background-color/border-color/opacity .2s
    cubic-bezier(.22,1,.36,1)` (backdrop-filter removed from transition list);
    scrolled blur 16px→10px saturate 1.35.
  - `#bottomNav`: permanent `will-change:transform` removed (300ms transition kept).
  - Root overscroll single-source: `html,body{overscroll-behavior-y:none!important}`.
- **`andon6` bundle** (live `andon6.581b0187.js`, content-hash renamed; index refs ×2 updated):
  - FF template: wave div moved out of `.ff-ps-hero-wrap` to sibling (sticky parent =
    full-height `.page-enter`, sticks for whole page).
  - `syncHomeHeroNav`: hysteresis (ON >40px, OFF <12px), cached nav/hero refs
    (`isConnected` re-query), rAF + passive retained.
  - `__ffWinterInit` (snow): `IntersectionObserver` pause when hero off-screen;
    DPR cap 2→1.5. Reduced-motion/hidden guards kept.
- **`andon4` bundle** (live `andon4.e8164868.js`): `__andosPaintHomeHdr` state-change
  memo — DOM/meta writes only when splash/gate/scrolled/nav-node state actually
  changes (theme-color outputs identical).
- **`andon1` CSS** (live `andon1.bbf7ff76.css`): `.catd-bar` dead blur declarations
  removed; will-change sweep 35→11 permanent rules (only continuous marquee/track
  animations keep it; `.action-btn`, sidebar, boot, prize-wheel, progress dots etc. removed).
- **`andon5` CSS** (live `andon5.1e6e5ba7.css`): duplicate `.is-scrolled` style rule
  deleted (positioning rule with `.home-topbar` kept untouched).
- **`sw.js`**: buckets v43→v44, `APP_BUILD_ID` bumped, HTML cache purge on `activate`
  (next launch guaranteed fresh index; NetworkFirst 3000ms unchanged for offline safety).
- **Stale files**: near-identical unreferenced twin `andon6.cb757d3c.js` (no-s) deleted
  (caught during edit — live file is `andon6.*` with s, referenced twice in index).
  Other stale hashes were not present on disk at cleanup time; `p2-overrides.9f8456d1.js`
  / `.2f01614e.css` kept because frozen `bug-v1.0.html` references them.

Process note: bundle edits use the repo's own rule — filename hash = `sha256(content)[:8]`,
rename + update every index reference in the same step, `node --check` per JS file.
Build VERIFY (src targets) 0 drift + ownership scan PASS after CSS rebuild.

## Frame-by-frame proof (390×844, 4× CPU, local exact production bytes)

- **Wave dock**: rectTop 284 (top) → 0 (scrolled 900px, docked) → 284 (back to top).
  Computed: `position:sticky`, animation `none`, filter `none`. 0 longtasks >50ms in
  the dock-scroll window. Screenshots: `analysis/autohide-nav/v4-ff-top.png`,
  `v4-ff-wave-docked.png` (black wave band as header at top).
  Quirk noted: headless `getComputedStyle().transform` reports `none` for the wave
  despite the stylesheet declaring `scaleY(-1)`; visual output (natural + docked) is
  correct in screenshots — pattern orientation matches the original design.
- **Snow pause (direct draw counter)**: 61 canvas draws/s with hero visible →
  **0** after scrolling past hero → resumes (49) back at top.
- **Home hysteresis**: oscillation 10↔26px ×4 → `is-scrolled` never ON (was: constant
  toggling); states: ON at 80px, still ON at 20px, OFF at 5px. Home meta `#F9A8D4` intact.
- **Regressions**: bottom nav hide/show + morph immunity intact (v3 behavior unchanged);
  FF meta `#000000`; rapid-tab sequence ends on home with `#F9A8D4`; console errors 0.

## Ship

- Code commit `c46590a218fe289dbf8fa89af6ddd55c7ce42839` (all bundle/CSS/SW edits).
- Deploy `dpl_Dp9Kye5JxqByM8MubuNRHcSsqhq9` **READY/PROMOTED** (alias `andon.space`).
- Operational note: bump `CACHE_VERSION` in `sw.js` with future index-affecting
  deploys — bucket rename forces a fresh shell on next launch and prevents the
  NetworkFirst-timeout stale-index trap.
