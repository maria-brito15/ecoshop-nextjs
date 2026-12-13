# Plan: 017-astro-frontend

- **Spec:** ./spec.md (approved at G1)
- **ADRs it follows:** ADR-0017 (access decision in the handler), ADR-0021 (session), ADR-0019 (delivery) · **New ADRs:** ADR-0024 (supersedes none)

## Technical approach

A new Astro app in `web/` (`output: "server"`, `@astrojs/node` standalone, `@astrojs/react`, Tailwind 4 via `@tailwindcss/vite`) becomes the public server on port 3000. Next.js keeps only the API and runs internally on port 3001, not published. Astro middleware (`web/src/middleware.ts`) does two things: apply the page rules from `config/protected-routes.ts` (REQ-AUTZ-09) and proxy `/api/*` and the photo path to Next (REQ-OPS-26). Cookies stay host-only on one origin, so ADR-0021 is untouched.

- **Pages:** each `app/**/page.tsx` becomes `web/src/pages/**/*.astro`. The static pages (home, about, education) are prerendered (`export const prerender = true`) with their interactive bits as islands. The product list/detail, sign-in, profile, dashboard and ai-scan keep their React component body as a `client:load` island, so behavior and fetch calls stay the same (smallest-risk port; server-side data fetching is P07 and stays out of scope).
- **Next replacements:** `next/link` → `<a>`, `next/navigation` → `window.location` / small helpers, `next/image` → `<img>` (the Unsplash host allow-list in `next.config.ts` no longer applies to the UI).
- **Shared code:** `ROUTE_RULES` is imported from `config/protected-routes.ts` through a Vite alias (pure TypeScript, no change). `lib/auth/jwt.ts` imports `next/server` and `next/headers`, so the pure verify step is extracted to `lib/auth/verify.ts` (jose only); `jwtService.verify` delegates to it. No behavior change; sensitive path, ADR-0021.
- **Guard logic** mirrors `middleware.ts` exactly (no token → refresh redirect if `refresh` cookie, else `/sign-in?next=`; admin rule with non-ADMIN → `/`).
- **Next side:** `middleware.ts` keeps the API rules (`/api/users/`, `/api/admin`); its page rules become redundant but stay as defense in depth until the owner decides otherwise (not removed in this change).
- **Build/delivery:** new `web` stage in the `Dockerfile` and a `web` service in the compose files; `app` stops publishing a port. CI builds and checks both.
- **Tests:** Playwright in `web/` with a `webServer` that builds and starts Next (`next start -p 3001`; `next dev` compiles routes on first hit and made timings flaky) and the built Astro server. Needs a migrated and seeded database (`SEED_USER_PASSWORD`).
- **How the port was done:** the page and component files were copied to `web/src/islands/` almost verbatim. Vite aliases map `next/link`, `next/navigation` and `next/image` to small shims in `web/src/shims/`, and `@/` to the repo root, so the islands keep using the shared `lib/hooks` and `types`. Hand edits: `ProductPage` takes `id` as a prop instead of `use(params)`; the one `styled-jsx` block moved to `styles.css`; fonts come from `@fontsource` instead of `next/font`.
- **Animations (REQ-CONT-07, owner request after G2):** `motion` drives the scroll-in of `.animate-on-scroll` elements (one shared hook replaces three local IntersectionObserver hooks), the product card entrance and the chat panel open/close (`AnimatePresence`). `MotionGlobalConfig.skipAnimations` is set when the OS asks for reduced motion; a `<noscript>` style keeps animated content visible without JS.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Tests per REQ | yes | yes | Playwright + existing integration tests; failing test first per task |
| III Authorization | yes | yes | Astro guard is a UX filter; handlers still decide (ADR-0017); redirects tested for ADMIN/CUSTOMER/anonymous/refresh-only |
| IV Sensitive data | yes | yes | Cookies stay httpOnly, same origin; no secret enters the Astro client bundle (only `PUBLIC_*` vars) |
| V Layers | yes | yes | Pages still call the API, not the database |
| VI Validation/types | yes | yes | TS strict in `web/`; no new inputs |
| VII Errors | yes | yes | API `error` message still shown; proxy returns 502 with `{ error }` if Next is down |
| VIII External dependencies | yes | yes | New deps: `astro`, `@astrojs/node`, `@astrojs/react`, `motion`, `@fontsource/*`, `@playwright/test`, `jose` (pinned by lockfile); proxy has a timeout |
| IX Cache | no | — | |
| X Data/schema | no | — | |
| XI No invented data | yes | yes | Copy is moved verbatim |

## Affected files
| File | Change | REQ |
|---|---|---|
| `web/**` (new) | Astro app: config, middleware, layouts, pages, islands, Playwright config and tests | OPS-25, 26, AUTZ-09, CONT-06, CAT-11, OPS-29 |
| `lib/auth/verify.ts` (new), `lib/auth/jwt.ts` | extract the pure verify; delegate | AUTZ-09 |
| `app/(…)/**`, `app/page.tsx`, `app/layout.tsx`, `app/components/**` | removed after the port is verified (last task) | OPS-25 |
| `next.config.ts` | drop the UI-only `images` config; keep `standalone` | OPS-27 |
| `Dockerfile`, `docker-compose*.yml`, `.github/workflows/ci.yml` | `web` stage/service/job; `app` internal on 3001 | OPS-27 |
| `sdd.config.json`, `.claude/rules/ui.md` | UI globs → `web/src/**`; sensitive path `web/src/middleware.ts` → ADR-0017 | — |
| `docs/capabilities/*`, `docs/architecture/overview.md`, `docs/guides/run-and-test.md` | consolidate | — |

## Contracts and data model
No API or data change. The only new contract is topology: public `:3000` Astro → internal `:3001` Next.

## Verification plan
- Redirects (AUTZ-09) and one smoke per page (OPS-25, CONT-06, CAT-11): Playwright, titles carry the REQ ID.
- OPS-26: Playwright signs in through the UI and then loads `/profile` (cookie round-trip); `GET /api/health` through the public port.
- OPS-27: `docker compose up` + health check; CI green.
- OPS-28: `npm run test:quiet` unchanged and green; `npm run lint`, `npx tsc --noEmit`, `npm run sdd:check`.
- Manual: catalog filter/sort, gallery, chat, scan against the running stack (Playwright does not cover them).

## Risks and rollback
- Behavior drift while porting the pages → islands reuse the same component bodies; the old `app/` pages are deleted only in the last task, so rollback before that is deleting `web/`.
- Photo path not proxied → product images break; covered by the product detail smoke test.
- Client-side redirects inside islands (`useRouter`) after sign-in must keep the `next` param; covered by the sign-in test.
- Full rollback after merge: revert the PR (no data or API change involved).

## Complexity Tracking
Two Node servers behind one origin instead of one (ADR-0024 explains why this is accepted).
