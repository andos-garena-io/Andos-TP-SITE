# ANDOS isolated preview environment

**Status at last verification:** 2026-12-26 UTC. This report distinguishes a verified Vercel deployment from a browser render that still requires Vercel SSO authentication.

## Experimental root

- GitHub directory: `preview/`
- Branch: `arena/72d71f7d-andos-tp-site`
- Initial preview commit deployed: `f40819c36e7b5fcbfe13a5bc819e09aed697eb48`
- Vercel project: `andos-preview-lab`
- Project ID: `prj_eaokLKBj3PCt7wMJJuWv3iD0UyuX`
- Team: `ANDOS` / `andos1`
- Project root directory: `preview`
- Environment variables: none added; production Telegram/Firebase secrets were not copied.
- Production domains: none added to this project. The default Vercel project domain is separate from `andos.space`.

The preview contains only its own HTML, CSS, JavaScript, robots file, and preview-specific Vercel configuration. It does not import the production app bundle, morph runtime, override layer, API routes, or service worker.

## Verified deployment

- Deployment ID: `dpl_D6ZvikswYsnc74v15WMeXYiAA2no`
- Target: `staging`
- Vercel state: `READY` / `STAGED`
- Build log: completed with `Deployment completed`
- Unique deployment URL: **https://andos-preview-ide0wzvcy-andos1.vercel.app/**
- Repeatable branch URL returned by Vercel: **https://andos-preview-lab-git-arena-72d71f7d-andos-tp-site-andos1.vercel.app/**

These are real Vercel-generated URLs returned by the deployment metadata. They are not the requested same-domain `andos.space/preview/` URL.

### Access and load verification

All three generated URLs tested (`/` on the unique URL, branch URL, and project alias) returned Vercel's **Protected Deployment / Log in to Vercel** page. The project has SSO protection (`all_except_custom_domains`). Therefore:

- The deployment itself is verified READY/STAGED by Vercel.
- The unauthenticated remote application render is **not verified** by this agent. Do not describe the URL as publicly accessible.
- A user with a Vercel account that has access must open the branch URL and confirm the actual page and interactions. I did not attempt to bypass SSO or request credentials.

The Git-based deployment's file-tree endpoint returned `File tree not found`; Vercel documents that file trees are available for CLI/API `files` deployments. The build log and preview-specific routes were verified instead. Local static-server checks returned HTTP 200 for the preview page, CSS, JS, and robots file.

## Same-domain requirement

`https://andos.space/preview/` is **not enabled**.

Enabling it requires an explicit production decision because:

1. `vercel.json` belongs to the production project; adding a rewrite or deploying it changes production routing.
2. The production service worker has scope `/` and currently intercepts/caches same-origin preview navigations and assets. It needs an explicit `/preview/` bypass before same-origin preview content is served.
3. The preview must remain `noindex`, `no-store`, and protected from unintended public exposure.

Safest options, in order:

1. Keep the separate Vercel origin above (current implementation).
2. With user approval, add a production **project-level external rewrite** to the isolated preview origin, then add and test the service-worker bypass. Project-level routing can avoid a code deployment, but the connector does not expose that routing setting.
3. With user approval, make an additive production deployment containing only the preview route/config and the tested SW bypass. This is a production change and was not performed.

No DNS change is needed for the current generated Vercel URLs. A same-domain path needs Vercel routing authorization/configuration, not a new DNS record.

## Automatic deployment safeguard

When the first preview commit was pushed, Vercel created a branch build in the pre-existing whole-repository project `andos-legacy-preview`. That build is SSO-protected and was not used or modified by this work.

When the second commit was pushed after creating `andos-preview-lab`, Vercel also auto-created a **production-target** build in the new project (`dpl_3DugEWybYvfkVF6p3oAbcy8Tn9um`). It had no `andos.space` domain and was not promoted. I canceled it; its final state is `CANCELED`. The existing `andostosites` production project was not changed.

A later documentation-only push (`a75d404`) did **not** create another deployment in `andos-preview-lab` or in the existing production project. The existing production deployment remained `dpl_DDJsA9pKkmLZYwYmrr1Lh2REGkE4` at `43e4a4c`.

For routine iterations, I will explicitly create staging deployments and verify their target and state rather than assuming that a push is safe. If you want pushes to be completely deployment-free, you can also disable automatic Git deployments for `andos-preview-lab` in Vercel **Settings → Git → Deployments**; the connected tool does not expose that dashboard setting.

## Tests performed

- `npm run build`: PASS, including esbuild self-tests and zero source/live drift.
- `npm run scan`: PASS.
- JavaScript syntax check: 27 tracked JS/MJS/CJS files, zero failures.
- HTML parser check: all five tracked HTML files passed parsing.
- Local preview HTTP checks: 200 for page, CSS, JS, and robots file.
- Vercel staging build: READY/STAGED and `Deployment completed`.
- Unauthenticated remote render: blocked by Vercel SSO, as described above.

## Ongoing workflow

1. Describe the desired feature/design in natural language.
2. I clarify important requirements and implement only in `preview/`.
3. Run build/scan and create an explicit staging deployment; verify its state and URL.
4. You open the branch URL with Vercel SSO, inspect the real implementation, and give feedback.
5. I refine only the preview until approved.
6. Production transfer is a separate discussion requiring your explicit approval.

No experimental code has been merged into `main` or promoted to the existing production website.
