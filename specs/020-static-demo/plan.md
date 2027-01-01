# Plan: 020-static-demo

- **Spec:** ./spec.md · **ADRs it follows:** ADR-0005, ADR-0017, ADR-0024, ADR-0025 · **New ADRs:** ADR-0026

## Technical approach

- **Build:** `demo/build.mjs` copies the app to `.demo/`, applies strict replacements, generates a Prisma client without Node and builds the Astro pages as files.
- **Server in the page:** `demo/src/server.ts` receives the page's requests to `/api/*` and `/data_photos/*`, runs the app's middleware and then the matching route handler.
- **Database:** PGlite kept in IndexedDB; the app's migrations and seed on the first visit; one tab writes, the others work in memory.
- **Replacements:** `redis`, `node:crypto`, `path`, `next/server`, `lib/media/photo-storage.ts`, `lib/db.ts` and the two AI providers.
- **Addresses:** the base path of Pages and the pages with an id are translated in one place, `demo/src/navigation.ts`.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Tests per REQ | yes | partly | replacements are tested; the browser walk is a script outside the suite, so those REQs stay ◐ |
| III Access | yes | yes | the app's own middleware, handlers and page guard |
| V Layers | yes | yes | the app is not changed for the demo |
| XI No invented data | yes | yes | example answers are labeled |
| XII Secrets | yes | yes | no secret; the public values open nothing outside the browser |
| XV.4 Isolated review | yes | **no** | the spec was not reviewed by the `spec-reviewer` agent |

## Verification plan
`tests/integration/demo.test.ts`; `npm run demo:test`; `astro check` of `.demo/web`; browser walk of every feature at 1360 and 390 px with axe; the normal suite and builds unchanged.

## Risks and rollback
The demo is separate from the app. Disabling GitHub Pages removes it.
