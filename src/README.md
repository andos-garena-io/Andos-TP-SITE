# src/ — readable source (single source of truth)

Ye folder live `assets/` ka **readable source** hai. Golden rules:

1. **Badlav hamesha `src/` me.** `assets/*.*.js` me haath se edit MANA hai.
2. Har build = `src` → assemble → `sha256[:8]` hash → `assets/<naam>.<hash>.js` + `index.html` ref update.
3. `bug-v1.0.html` **FROZEN archive** hai — build script use chhoota bhi nahi.
4. Har change ke baad **ownership scan + matrix** mandatory.

## CLEAN REPLACEMENT POLICY (NO DEAD CODE / NO STACKING)

> **MANDATORY for every future AI agent and developer** — bina ye follow kiye koi
> change accept nahi hoga.

1. **Replace in place, never stack:** Feature/UI/function/CSS/JS/media update karte
   waqt purana implementation **seedha badlo** — obsolete code ke upar naya mat layer karo.
2. **Complete removal in the same commit:** Naya version purane ko supersede kare to
   purana file/code **usi commit me** permanently delete karo.
3. **No "just in case" leftovers:** Commented-out dead blocks, `_old`/`_unused`
   functions, duplicate `-v1`/`-v2` assets working tree me mat chhodo.
4. **Git history is the backup:** Purana chahiye to **git history se recover karo** —
   dead copies repo me rakhne se nahi.

Reviewer checklist: (a) `assets/` me koi unreferenced file to nahi? (b) koi
superseded hashed asset bacha to nahi? (c) koi `_old`/`_unused`/commented block to
nahi? — haan to usi commit me hatao.

## Commands

```bash
npm install                 # ek baar (esbuild toolchain)
npm run build               # VERIFY: src == live bytes? (drift = FAIL)
npm run scan                # ownership scan standalone
node tools/build.mjs --write  # src badalne ke baad: naya hashed asset + index.html refs + purani file auto-delete
python3 tools/reapply-fork.py IN.js OUT.js  # naye andos6 par morph fork dobara lagao
```

## Files

| src file | banta hai | live |
|---|---|---|
| `morph/vendor-idiomorph.min.js` + `morph/helper.js` (join `\n`) | `morph-rt.<hash>.js` | `assets/js/morph-rt.e94632e1.js` |
| `p2-overrides.js` (as-is) | `p2-overrides.<hash>.js` | `assets/js/p2-overrides.6c3e621c.js` |
| `p2-overrides.css` (as-is) | `p2-overrides.<hash>.css` | `assets/css/p2-overrides.fd243889.css` |

`andos1–6` abhi **vendor bundles** hain (readable source nahi hai) — unka future: page-by-page `src/` migration.
Un par fork dobara lagane ka documented tareeka: `src/andos6.fork.md`.
