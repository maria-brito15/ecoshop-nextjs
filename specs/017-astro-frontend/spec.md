# Change spec: 017-astro-frontend

- **Track:** full (new framework for the UI layer; moves a sensitive path)
- **Affected capabilities:** CONT, CAT, AUTH, AUTZ, USR, SCAN, CHAT, PROD, OPS (UI only; no API behavior change)
- **Status:** Approved (G1 and G2) on 2026-12-13; implemented on 2027-01-01
- **Author / approver:** Claude / project owner · **Date:** 2026-12-13
- **Depends on:** spec 016 (English contract), ADR-0017 (access decision in the handler)

## Problem

The UI is ten Next.js pages that are all `"use client"` and fetch their data from `/api/*` after load. Next.js therefore pays for server rendering and a React runtime on pages that are mostly static (home, about, education, product catalog). The owner wants the frontend on Astro.

## Decisions already taken by the owner (2026-12-13)

- **Animations (added after G2, owner request):** use `motion` (the Framer Motion library) for entrance and open/close animations, honoring reduced motion (REQ-CONT-07).

- **Scope:** frontend only. Next.js stays as the API and data backend (route handlers, `services/`, Prisma, Redis, jose).
- **Interactivity:** React 19 islands, reusing the current components where possible.

## Out of scope

- Any change to API paths, JSON keys, status codes, error messages or the database (the wire contract of spec 016 stays as is).
- Porting API routes, `services/` or Prisma to Astro.
- New features, new screens, i18n, a visual redesign. (Exception added by the owner on 2026-12-13: motion animations, REQ-CONT-07.)
- Changing the session model (ADR-0021).

## Current behavior (fact, with file evidence)

- 10 pages under `app/`: `page.tsx`, `(about)`, `(admin)/dashboard`, `(ai-scan)`, `(auth)/sign-in`, `(education)`, `(profile)`, `(store)/products`, `(store)/products/[id]`; shared `app/components/{Header,FloatingChat}.tsx`, `app/layout.tsx`.
- Every page is a client component (`"use client"`) and reads data with `fetch("/api/...")` (same origin, cookies sent automatically). No page calls the database (`.claude/rules/ui.md`).
- Page protection is in `middleware.ts` + `config/protected-routes.ts`: `/profile` and `/ai-scan` need a session, `/dashboard` needs ADMIN; denied page requests redirect to `/sign-in?next=…`.
- Session: `token` (JWT access) and `refresh` (opaque, Redis) cookies, set by `/api/auth*` (`lib/auth/constants.ts`).
- Styling: Tailwind 4 through `@tailwindcss/postcss`.
- No browser/e2e test exists; `tests/` only has integration tests of the API.

## Requirements (EARS, one behavior per line)

| ID | Requirement | Acceptance criterion | New / Changes |
|---|---|---|---|
| REQ-OPS-25 | The system shall serve every current page URL from the Astro app with the same path. | For each of the 10 routes, `GET <path>` returns 200 (or the redirect in REQ-AUTZ-09) from the Astro server. | New |
| REQ-OPS-26 | The browser shall reach the UI and `/api/*` on the same origin. | In the compose stack, `GET /api/health` and `GET /` both answer on one host and port; auth cookies set by `/api/auth` are sent on page requests. | New |
| REQ-AUTZ-09 | When a request for a protected page has no valid access token, the Astro server shall, if a `refresh` cookie is present, redirect to `/api/auth/refresh?next=<path+query>`; otherwise redirect to `/sign-in?next=<path>`. When the session is valid but not ADMIN on an admin page, it shall redirect to `/`. This runs before rendering. | Anonymous `GET /profile`, `/ai-scan`, `/dashboard` → 302 to `/sign-in?next=…`; with only a refresh cookie → 302 to `/api/auth/refresh?next=…`; CUSTOMER `GET /dashboard` → 302 to `/`; ADMIN → 200. Rules come from one shared source (`config/protected-routes.ts`), not a copy. | New (moves page protection of REQ-AUTZ-08) |
| REQ-CONT-06 | The home, about and education pages shall be rendered to HTML on the server with no client JS except the islands they need. | The HTML response of each contains the page text; the page works with JS disabled apart from Header and FloatingChat. | New |
| REQ-CAT-11 | The product list and detail pages shall keep today's behavior (filter by brand, price sort, gallery, linked certificates, impact metrics). | Existing CAT, PROD and MIDIA acceptance criteria hold when checked against the Astro UI. | Changes (UI layer only) |
| REQ-CONT-07 | Where an element scrolls into view, opens or appears (scroll-in sections, product cards, chat panel), the UI shall animate it with `motion`; when the user's OS asks for reduced motion, the UI shall show the end state without animation; without JS, the content shall stay visible. | Playwright: scroll-in elements reach opacity 1 and the `visible` class; product cards animate to opacity 1; chat panel opens and closes; with `reducedMotion: reduce` every element is visible at once; with JS disabled no animated element has opacity below 1. | New (owner request, 2026-12-13) |
| REQ-OPS-27 | The build, Docker image and compose files shall produce and run both apps (Astro frontend and Next API). | `docker compose up` brings the stack up; the health check passes; CI builds both. | New |
| REQ-OPS-29 | The Playwright suite in `web/` shall cover the REQ-AUTZ-09 redirects and one smoke test per page. | `npm run test:e2e --prefix web` passes against the local stack; each test title carries its REQ ID. | New |
| REQ-OPS-28 | The suite of API integration tests shall pass unchanged. | `npm run test:quiet` is green with no edit to existing tests. | New |

## Scenarios and edge cases

- Expired access token with a valid refresh cookie on a protected page: renewed through `/api/auth/refresh` and returned to the page (ADR-0021).
- `next` parameter must stay a same-site path (no open redirect), as in the current middleware.
- Product image URLs from `public/data_photos` must keep resolving.
- API errors keep being shown to the user (`ui.md`).

## Business rules and constraints

- ADR-0017: the access decision stays in the API handler; the Astro page guard is only the first filter (UX redirect), never the only check.
- Constitution Art. XI: no new claims or numbers in the copy.
- Nothing from `app/api`, `services/`, `lib/` or `prisma/` changes except what is needed to build both apps.

## Affected interfaces

- Routes: unchanged paths. New: Astro forwards `/api/*` (and the photo path) to the internal Next server (Q1).
- `sdd.config.json`: UI paths move from `app/(…)` to the new Astro directory; sensitive path `app/_middleware/**` (ADR-0017) gains the Astro guard.
- `.claude/rules/ui.md` path globs; `Dockerfile`, compose files, CI.

## Delta in the living spec

- `docs/capabilities/{institutional-content,catalog,authorization,operations}`: add the REQ IDs above, update the "where in the code" sections.
- New ADR-0024 (frontend framework and same-origin topology); possibly P07 (data fetching in the UI) resolved by it.

## Open questions  [NEEDS CLARIFICATION] — owner

- **Q1 · Resolved (G1): option (a).** Options were: (a) Astro SSR (Node adapter) is the public server and proxies `/api/*` to Next; (b) a reverse proxy (Caddy/nginx) in front of both; (c) Next is public and rewrites page paths to Astro. 
- **Q2 · Resolved from the code.** `middleware.ts` already redirects an expired session with a refresh cookie to `/api/auth/refresh?next=…`; the Astro guard reproduces exactly that (REQ-AUTZ-09), so the refresh logic stays in the API.
- **Q3 · Resolved (G1):** separate `web/` directory with its own `package.json`.
- **Q4 · Resolved (G1):** add Playwright (in `web/`) for the REQ-AUTZ-09 redirects and one smoke test per page. Runs against a local stack only; the run itself is started by the owner's explicit request.
- **Q5 · Resolved (G1):** prerender home, about and education at build time; SSR the rest.
