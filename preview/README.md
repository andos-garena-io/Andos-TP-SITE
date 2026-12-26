# ANDOS Preview Lab (`preview/`)

`preview/` is the source root for an isolated experimental site. Production files, production routing, Firebase, API routes, and the production service worker are not part of this preview project.

## Files

- `index.html` — real, interactive preview page (not a screenshot).
- `assets/preview.css` — preview-only design system and responsive layout.
- `assets/preview.js` — preview-only tabs, form demo, toast, and viewport readout.
- `vercel.json` — preview-only `no-store`, `noindex`, and security headers.
- `robots.txt` — disallow indexing for the isolated project.

The preview does not import `src/`, `assets/js/andos6*`, `assets/js/morph-rt*`, `assets/js/p2-overrides*`, or any production API endpoint. It may link back to `https://andos.space/`, but it does not write to production.

## Deployment model

The intended deployment is a **separate Vercel project** with `root_directory` set to `preview`. That gives the preview its own generated Vercel URL and avoids the production project's environment variables, service worker, middleware, and routing.

A same-origin URL such as `https://andos.space/preview/` is **not enabled by this repository change**. Enabling it requires an explicit production routing decision:

1. Add a project-level external rewrite on the production Vercel project, or approve an additive production deployment of routing configuration.
2. Add an explicit `/preview/` bypass to the production service worker before serving same-origin preview content, or use a separate origin.
3. Verify that production pages, assets, APIs, authentication, and the PWA remain unchanged.

These steps require user approval; they have not been promoted to production.

## Local test

```bash
npx serve . -l 3000
# open http://localhost:3000/preview/
npm run build
npm run scan
```

The production build and ownership scan must remain unchanged and passing.

## Workflow

1. Describe a feature or visual design in natural language.
2. I implement it inside `preview/` only.
3. You open the verified preview URL and inspect the live implementation.
4. You give feedback; I refine `preview/` only.
5. Only after your explicit approval do we discuss moving finalized changes into production.

## Rules

- Never edit production files for preview experiments.
- Never merge preview → production without explicit approval.
- Keep preview `noindex`; never link it from production pages.
- Do not add production secrets or credentials to the preview project.
