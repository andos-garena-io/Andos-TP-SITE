# ANDOS Rapid Bottom-Tab Freeze Fix — Report

**Task:** Real device par bottom-nav (Home/Orders/Wallet) rapid switching freeze/lag fix.
**Date:** 2026-12-22 · **Repo:** Andos-TP-SITE `main` · **Live:** andon.space
**Commits:** `4da046c` (P17 + andon6 restore) → `4f30c0b` (Tailwind static)
**Deploys:** `dpl_Dbdkb7ZEzjYq2q24XUemKeacbr7g` → `dpl_7jEc4FrqMqej7DS5VRbmhRb7mZup` (dono READY/PROMOTED, production verified)

---

## 1. Profile pehle, fix baad me (guessing nahi)

390px viewport + **4x CPU throttle**, guest session par exact bottlenecks nikale
(CPU profiler + longtask observer + tap stress):

| # | Bottleneck | Saboot |
|---|---|---|
| 1 | **P16 snapshot har tab-switch par** — poora `main` clone + sanitize + append, 240ms crossfade ke liye | Profiler: `__p16Snapshot` self-time 57–84ms/switch @4x |
| 2 | **Render morph walk** — section HTML same hone par bhi poora Idiomorph tree-walk | Profiler: `render` self-time 30–102ms/switch; RM-on me wahi switch 2ms (snapshot+transition hi extra the) |
| 3 | **Render coalesce/drop** — `__andonTabSwitch` flag sirf *read* hota tha, kahin *set* nahi; unauthorized renders 1s tak coalesce/drop | Code trace + runtime flag probe (`false` throughout) |
| 4 | **Forced layouts** — snapshot/scroll reads (`scrollTop`, `getBoundingClientRect`) DOM churn ke beech | Profiler: 20–30ms/switch |
| 5 | **Tailwind Play CDN** — runtime MutationObserver + CSS generation | Lekin measured: sirf **1 head-mutation/switch**, generated CSS 16KB — freeze ka *primary* cause nahi tha (phir bhi static kiya, neeche dekho) |

**Result (BEFORE):** har tap par 200–330ms sync task, rapid sequence me
**357ms longest task**, frame p95 250ms — taps lock/drop, UI "freeze" feel.

> Ek aur cheez stub-test se proven: section visibility `render()` hi karta hai
> (render stub karne par tab switch nahi hota). Isliye render *skip* nahi kiya —
> sirf uska bekaar kaam (identical morph, coalesce-wait) hataya.

## 2. Fixes

### Phase-1 — P17 rapid tab fast-path (`4da046c`)
- **Outermost `navigate` wrapper** (p2 EOF IIFE): bottom-nav pages
  (home/categories/orders/wallet/profile) par `__andonTabFast` + `__andonTabSwitch`
  set → **P16 snapshot+transition skip** (turant swap, koi fake/heavy transition nahi),
  **render coalesce/drop bypass** (tab turant, data-refresh baad me).
- **Morph identical-skip** (`src/morph/helper.js`, owner-sanctioned jagah):
  section HTML pehle se same ho to Idiomorph walk skip. Render phir bhi chalta
  hai (visibility usi par hai); live input values bhi preserve rehte hain.
- `#bottomNav .bnav-item { touch-action: manipulation; -webkit-tap-highlight-color: transparent }`
  (300ms delay / double-tap-zoom pause khatm).
- P16 ke 2 surgical edits: snapshot condition me fast-flag, `__p16Start` null-guard.
  FF/other pages ka transition path **bilkul untouched**.

### ⚠️ Saath me ek serious production incident mila aur fix hua
`assets/js/andon6.cb757d3c.js` **git tree me absent tha** (kabhi commit hi nahi hua tha —
production par 404; site sirf service-worker cache se chal rahi thi, **naye visitors ke
liye app broken tha**). File git objects se byte-exact recover ki
(blob `ccd3bae1…`, sha256-prefix `cb757d3c` = filename hash match) aur repo me restore ki.
Ab production par andon6 **HTTP 200** serve hota hai.

### Phase-2 — Tailwind CDN → build-time static CSS (`4f30c0b`)
- `cdn.tailwindcss.com` script + inline config **removed**.
- Static `assets/css/tailwind-tw.e621cd4a.css` generated: tailwindcss 3.4.17,
  content = repo html/js/css scan **+ runtime-captured tokens safelist (232)**.
  **Proof: runtime tokens (232) ⊆ static tokens (605), missing = 0.**
- Cascade position preserved (andon4 CSS ke baad — wahi jahan CDN runtime style land karta tha).
- build.mjs me `TARGET tailwind-tw`; source committed (`src/tailwind.generated.css`),
  regen config `tools/tailwind.config.cjs`.
- **Local proof pehle, production baad me:** localhost harness par
  home/orders/wallet/ff/bgmi computed-style baseline compare = **0 mismatch**,
  phir deploy, phir production par wahi compare = **0 mismatch**.

## 3. Before vs After (4x CPU throttle, 390px — real device ≈ ÷4)

| Metric | BEFORE | AFTER (Phase-1) | AFTER (Phase-1+2, live) |
|---|---|---|---|
| Single cold tap longest task | 399ms | 342ms | **176ms** |
| `navigate()` sync — orders | 83ms | 6ms | **5ms** |
| `navigate()` sync — wallet | 206ms | 202ms* | **132ms** |
| `navigate()` sync — home | 226ms | 285ms* | **111ms** |
| Warm orders switch (probe) | 249ms | **40ms** | 40ms |
| Rapid 12-tap longest task | **357ms** | 140ms | **100ms** |
| Rapid frame p95 | 250ms | 67ms | **50ms** |
| Rapid frame max | 400ms | 217ms | **117ms** |
| Tailwind head mutations / switch | 1 | 1 | **0** |
| Dropped/locked taps | coalesce/drop delays | **0** | **0** (12/12 delivered) |
| Final tab after rapid seq | — | home ✓ | **home ✓** |

*Phase-1 ke wallet/home sync numbers pehli-push (cold fill) the; warm numbers upar wali
rows me hain. Cold first-visit (~176ms @4x ≈ 44ms real) app ke template+data build ka
inherent ek-baar kaam hai — freeze nahi, aur har tab par sirf pehli baar.

## 4. Regression verification (live production)

- **audit12 (final):** FF OPEN CLS **0**, meta stable `#000000`, snap active ✓ ·
  FF CLOSE CLS 0.0015 ✓ · BGMI CLS 0 ✓ · WALLET CLS 0.0015, snap 0 (tab = turant) ✓ ·
  RAPIDTAP end clean (home, `#F9A8D4`) ✓ · console: 1 known jsDelivr race (pre-existing)
- **P17 asserts:** `__andonTabFast` har nav ke baad null, morph-delta warm switch par 0,
  tab-switch par koi `.andon-trans-snap` element nahi ✓
- **Tailwind:** production par `cdnScripts=0`, static link load, baseline compare 0 mismatch ✓
- **Screenshots intact:** Login gate, Home, Orders, Wallet, FF page, BGMI page
  (`analysis/rapid-tab-fix/` me saved).
- Gates har ship par: `node --check` ✓ · build VERIFY 0 drift ✓ · ownership scan PASS ✓

## 5. Files changed

**Phase-1 (`4da046c`):** `src/p2-overrides.js` (P16 flag hooks + P17 wrapper, render drop-bypass),
`src/p2-overrides.css` (bnav touch rules), `src/morph/helper.js` (identical-skip),
`assets/js/andon6.cb757d3c.js` (**restored**), naye hashed bundles
(`p2-overrides.3c1ba05c.js`, `morph-rt.8e32f40e.js`, `p2-overrides.73d85e98.css`),
`index.html`, `tools/build.mjs` (TARGETS).

**Phase-2 (`4f30c0b`):** `index.html` (CDN+config out, static link in),
`src/tailwind.generated.css`, `assets/css/tailwind-tw.e621cd4a.css`,
`tools/tailwind.config.cjs`, `tools/build.mjs` (tailwind-tw TARGET).

**Untouched (guardrails):** andon1–5 bundles, `sw.js` v43, `vercel.json`, Firebase Auth,
Telegram tracker, FF UID lookup, Wallet/Payments logic, FF 44px controls + trailer,
frozen `bug-v1.0.html`, P16 FF transition/black-meta system.

## 6. Residual notes

- Warm tab switches ab ~40ms @4x (≈10ms real) — turant aur interruptible; naya tap
  hamesha purane pending kaam ko supersede karta hai (snapshot hi nahi banta tab par).
- Pehli baar kisi tab par jaane par template+data build ka ek-baar cost rehta hai
  (inherent) — uske baad same-tab switch near-instant.
- FF close ke baad status-engine ka momentary `#ffffff` pass pre-existing hai
  (andon4 engine; is task me touch nahi kiya).
- Tailwind regen: `tools/tailwind.config.cjs` ke instructions follow karo;
  generated CSS committed hai isliye aam builds ko tailwind package nahi chahiye.
