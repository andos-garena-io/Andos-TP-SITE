# UI Smoothness Upgrade — Final Report (2026-12-22)

Live site: `andon.space` · Repo: `Andos-TP-SITE@main` · Final commit: `206d7f5`
Final deployment: `dpl_GKHaJnEQ1hyR729h7Sk5ETNUpGyT` (READY / PROMOTED)

---

## (a) Reproduction-first audit — kya mila (before)

390px real-browser reproduction (guest entry via harness, live site) + code mapping:

1. **Page open/close = instant full-page swap.** `navigate()` scrolled the old page to top and swapped `<main>` content in one frame. The bundle's own enter animation (`.page-enter`) is neutered by later `!important` rules in andon3/andon5, so there was no exit or enter motion at all — the "jank" users feel.
2. **CLS 0.34 on Free Fire open** (measured): `SECTION.ff-story-rail` shifted 0.25 and the trust strip (`DIV.px-5.mt-5`) 0.09 — images/pop-in content below the first paint pushed everything down. Frame t0 showed: empty app-icon box, washed-out verify card, trust strip missing, then everything popped in by ~150ms (`analysis/ui-smoothness/before-ff-open-t0.png`).
3. **FF banner had no reserved box**: `.ff-ps-banner img{height:auto}` — space appeared only after the lazy image loaded (219px at 390px wide; native 1672×941).
4. **Status bar wrong colour on FF**: meta was `#0d0f12`, not `#000000`. On FF→Home close, meta flashed `#ffffff` for a frame before `#F9A8D4`.
5. **Safe-area strip flash**: on plans pages `html`/`body` background was **white** — on notch phones the area behind the status bar flashes white above the black FF banner until paint settles.
6. FF hero-wrap/banner/info gradients used `#0d0f12` stops (near-black, but not pure black → visible tone step at the top edge).

Unrelated findings (listed separately, not touched): Tailwind Play CDN generates utility classes at runtime (pop-in source on every route — now masked by the fade, see (e)); a sandbox CORS preflight error to the guest-lifecycle worker (verify on a real device before treating as an app bug).

## (b) Kya change kiya — P16 unified transition system (`src/p2-overrides.js` + `.css`)

**One transition system for every route** (tabs, cards, Back/`goBack`, hash router — all flow through the public `navigate()` contract; the existing P3/P7/P8/P9 wrapper is untouched and runs inside):

- Outgoing page is snapshotted (live DOM clone: scroll offsets + input values copied, ids stripped, videos paused) into a fixed overlay at z-70 (below `#bottomNav` z-80, so the bottom nav never flickers), fading/sliding out over 240ms while the incoming page enters underneath with a 260ms transform/opacity-only motion (`translateY(14px)+fade → 0`). **GPU-only properties — zero layout work per frame.**
- Rapid-tap safe: a second navigate instantly finishes the previous transition (no queue, no stuck overlay). Cleanup on `animationend` + `visibilitychange` + 800ms safety timer. Diverted/no-op navigations (overlay pages, same-page debounce) discard the snapshot immediately.
- `prefers-reduced-motion` evaluated **live at each navigation** (verified both directions: on = no transition at all; toggled off mid-session = transitions return).
- **Future FF entry-animation hook left clean**: `window.__andonFFEnterHook(mainEl, snapEl)` (currently `null`, called only for FF) + `.andon-trans-ff` class on `<main>` with an empty CSS placeholder. Koi custom FF animation abhi nahi banaya — separate discussion ke liye ready hai.

**Free Fire pure-black top:**

- Status meta forced to **`#000000`** synchronously before the swap (no `#0d0f12`/white frame), then kept stable by a `<head>` MutationObserver backstop (the status engine holds its apply function lexically and recreates meta nodes, so wrapping alone was not enough) + full reconcile interval + body-mutation reconcile for async renders.
- `html`/`body` background `#000000` on FF via `html.andon-ff-page` **and** `html[data-andos-page="plans"]:has(.ff-ps-hero-wrap)` (survives app html-class clobbering at engine passes).
- `.ff-ps-hero-wrap`, `.ff-ps-banner`, `.ff-ps-info` gradient and `.ff-ps-banner-fade` gradient → pure `#000000` stops, blending into the existing `::before` top gradient (already `#000 → transparent`). Zero seam at top and while scrolled (body black behind overscroll too).
- Reset on every non-FF page: Home `#F9A8D4`, BGMI `#365314`, Wallet `#2e1065` — previous behaviour intact (verified).

**Reserved media boxes (CLS fix):**

- `.ff-ps-banner { aspect-ratio: 1672/941 }` + `img{height:100%;object-fit:cover}` (native ratio = box ratio, no crop).
- `.ff-story-rail img { aspect-ratio: 16/9; object-fit: cover }` (measured native 1052×592).

Guardrails untouched: FF Back/Sound controls + ripple CSS, trailer (`/assets/videos/free-fire-trailer.mp4?v=2`, `preload=none` — still **0 requests before tap**), SW v43, `vercel.json` headers, Firebase Auth, Telegram tracker, FF UID lookup, Wallet/Payments, frozen `bug-v1.0.html`.

During live verification three fix-forwards were needed and are in git history: P16 scope isolation (own top-level IIFE), JS↔CSS class-spelling unification, and an `index.html` script-ref correction after a double `--write` left a stale hash (caught because the browser reported MIME refusal). Final state verified below.

## (c) Verification — live 390px, before/after

| Check | Before | After (live) |
|---|---|---|
| FF open CLS | **0.34** | **0** |
| FF open first frame | broken pop-in state (missing strip, empty icon) | clean crossfade; page complete underneath (`after-ff-open-t0.png`) |
| Banner box with image blocked | collapses to 0 until load | **219px reserved pre-load** (proven with route-abort + cache purge) |
| FF status meta | `#0d0f12` | **`#000000`, stable** (2 timeline entries total, no oscillation) |
| FF close | instant swap, meta `#ffffff` flash | snapshot-out + enter-in; ff class/meta reset promptly; CLS 0.0025 |
| Home meta | `#F9A8D4` (with brief `#ffffff` engine pass) | `#F9A8D4` ✓ (see residual note in (e)) |
| BGMI / Wallet regression | — | metas `#365314` / `#2e1065`, no FF class, CLS 0 / 0.0015 ✓ |
| Rapid triple-tap (70ms) | — | ends clean on Home, no stuck snapshot, no errors ✓ |
| Reduced motion | n/a | on: zero snapshot/enter; off mid-session: transitions resume ✓ |
| Trailer network before tap | 0 | **0** ✓ |
| Console | 1 jsDelivr ERR_FAILED race | **1** (same known race; no new errors) |

Build gates: `node --check` ✓ · `node tools/build.mjs` **VERIFY PASS (0 drift)** · `npm run scan` **PASS** · esbuild self-test OK.

Screenshots: `analysis/ui-smoothness/` — `before-ff-open-t0.png`, `before-ff-settled.png`, `after-ff-open-t0.png` (mid-crossfade), `after-ff-settled.png`, `after-ff-close-200ms.png`.

## (d) Commits & deploys

| Commit | Kaam | Deploy |
|---|---|---|
| `15eddbf` | P16 initial (transitions + FF black + reservations) | `dpl_8PsiEfGs3qmG4bxVnyiHXdgxuWeE` |
| `7e5e0db` | scope-isolate P16 IIFE; ff-page spelling unify | `dpl_5aK2gpNGpzcnLKmYqNYxQnTFdrwy` |
| `051122e` | index.html p2 ref fix (stale hash after double write) | `dpl_8SR6YX7ExJ7B14uo7qDSmne9f8cK` |
| `b57a197` | rect-based FF detection + meta observer v1 | `dpl_4WnaB7EvEhPn7iVcM4yxYBpZBMWa` |
| `444e91c` | head/body observers hardening | `dpl_3gh3jDaUQsidEHwgDmXZm1csz5WV` |
| `c54b4bb` | cur()-based detection; literal class-string bug fix | (bundled with next) |
| `db7fbc2` | stale bundle cleanup | `dpl_GFWSKpwZzsUbCYXoLGf2acHJRMvM` |
| `206d7f5` | live reduced-motion check; `:has()` FF strip | **`dpl_GKHaJnEQ1hyR729h7Sk5ETNUpGyT` READY/PROMOTED** |

Har deploy ke baad live 390px verification dobara chala; upar wali table final deploy ki hai. Pushed to `main`; Vercel auto-deploy abhi bhi band hai (manual deploy isliye use hua, pehle ki tarah).

## (e) Residuals / next steps

1. **Home-after-close `#ffffff` pass (pre-existing engine quirk):** the status engine's retry passes occasionally write `#ffffff` on Home for a frame-to-few-hundred-ms before settling on `#F9A8D4`. Ye P16 se pehle bhi tha (audit9 me measured); P16 ke settle re-applies (+130/+450ms) isko aksar turant pink par la dete hain, lekin engine ka 900ms+ pass kabhi-kabhi dobara white likhta hai. Fix karne ke liye engine ke `L()` map ko duplicate karna padta — standing rule ke against — isliye chhod diya; agar chahiye to andon4 bundle me hi sahi hoga (separate task).
2. **Close ke ~300ms me meta `#0d0f12` dikhta hai** (engine pass while route render in flight) — near-black vs pure black ka farak practically invisible hai; content crossfade ke neeche dhaka hota hai.
3. **Tailwind CDN pop-in** ab fade ke neeche masked hai, eliminated nahi. Agar kabhi poora khatm karna ho to Tailwind ko build-time CSS me compile karna hoga (bada alag task, caching task me bhi noted tha).
4. **Custom Free Fire entry animation** — abhi intentionally nahi banaya. Hook ready hai: `window.__andonFFEnterHook` + `.andon-trans-ff` — jab bolo, usi par FF-specific motion (staggered hero, shine sweep, jo bhi design decide hoga) lag jayega bina system chhede.
5. Real-device par ek baar FF open/close/Back/trailer tap zaroor try karna (sandbox me safe-area inset = 0 tha; notch strip ka black blend CSS/meta measurements se proven hai, visual confirmation device par hi milega).
