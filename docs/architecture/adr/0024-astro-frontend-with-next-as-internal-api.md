# ADR-0024: Astro frontend as the public server, with Next.js as the internal API

- Status: Accepted
- Date: 2026-12-13
- Deciders: project owner (G1 answers to `specs/017-astro-frontend`, 2026-12-13) and Claude
- Origin: new
- Capabilities: CONT, CAT, AUTH, AUTZ, USR, SCAN, CHAT, PROD, OPS

## Context

All ten pages are client components that fetch `/api/*`; none touches the database. The owner wants the UI on Astro but wants to keep the API, services, Prisma, Redis and the session model as they are. Cookies (`token`, `refresh`) are host-only, so the browser must reach UI and API on one origin.

## Problem

Which framework serves the UI, and how do the UI and the API share one origin without changing ADR-0017 and ADR-0021?

## Alternatives

| Option | Solves | Costs | Blocks |
|---|---|---|---|
| A. Astro SSR (Node adapter) is public and proxies `/api/*` and photos to an internal Next (chosen) | One origin, no new container type, page guard in Astro middleware | Two Node processes; the proxy is on the request path | — |
| B. Reverse proxy (Caddy/nginx) in front of Astro and Next | Proxy off the Node path | A new component to run and secure | Simple local `npm run dev` |
| C. Next stays public and rewrites page paths to Astro | Next middleware keeps guarding pages | Next in front of Astro defeats the point; rewrite config is fragile | — |
| D. Replace Next entirely with Astro endpoints | One server | Ports every handler, auth and middleware; touches every capability | Owner chose frontend only |

## Decision

Option A. `web/` (Astro, `output: "server"`, `@astrojs/node`, React islands, Tailwind 4) listens on port 3000. Next.js runs on internal port 3001 and serves only the API and uploaded photos. Astro middleware applies the page rules from `config/protected-routes.ts` (same behavior as `middleware.ts`) and proxies `/api/*` and the photo path. Static pages (home, about, education) are prerendered; the others are server-rendered shells with React islands.

## Rationale

The cost of two processes is accepted to keep the whole backend, and the tested session behavior, unchanged. The Astro guard is a UX filter; the handlers still decide access (ADR-0017), so a guard mistake cannot expose data.

## Consequences

- Positive: less client JS on static pages; the API and its integration tests are untouched.
- Negative: two builds, two images' worth of stages, a proxy hop on every API call; `next/image` optimization is lost for the UI.
- Blocked: Next-only UI features (server actions, `next/image`). P07 (data fetching in the UI) stays open.
- Files: `web/**`, `lib/auth/verify.ts`, `Dockerfile`, compose files, CI, `sdd.config.json`.

## Verification

Playwright tests for the guard and the cookie round-trip (REQ-AUTZ-09, REQ-OPS-26); `npm run test:quiet` unchanged (REQ-OPS-28); `sdd.config.json` maps `web/src/middleware.ts` to this ADR and ADR-0017.
