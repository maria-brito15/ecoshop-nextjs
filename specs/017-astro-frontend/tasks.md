# Tasks: 017-astro-frontend

Rule: one task per commit; the commit message carries the task ID. A failing test comes before the fix.

| ID | Task | REQ | Depends on | Done when | OK |
|---|---|---|---|---|---|
| T1 | Scaffold `web/` (Astro + node adapter + React + Tailwind), Playwright config, `npm run test:e2e --prefix web`; empty layout | REQ-OPS-25 | — | `astro build` and `astro check` pass; Playwright runs a placeholder | [x] |
| T2 | Extract `lib/auth/verify.ts`; `jwtService.verify` delegates | REQ-AUTZ-09 | — | `npm run test:file -- tests/integration/auth*.test.ts` green, `tsc` clean | [x] |
| T3 | Failing Playwright tests: guard redirects (anonymous, refresh-only, CUSTOMER, ADMIN) | REQ-AUTZ-09 | T1 | tests exist and fail for the right reason | [x] |
| T4 | Astro middleware: guard from `ROUTE_RULES` + `/api/*` and photo proxy | REQ-AUTZ-09, REQ-OPS-26 | T2, T3 | T3 redirect tests pass; health reachable on the public port (the CUSTOMER `/profile`/`/ai-scan` and ADMIN `/dashboard` 200 cases pass once T7/T9 port those pages) | [x] |
| T5 | Failing smoke tests per page + sign-in cookie round-trip | REQ-OPS-25, REQ-OPS-26 | T4 | tests exist and fail | [x] |
| T6 | Port Header, FloatingChat and the layout; port home, about, education as prerendered pages | REQ-CONT-06, REQ-OPS-25 | T5 | their smoke tests pass; HTML contains the text with JS off | [x] |
| T7 | Port sign-in and profile | REQ-OPS-25 | T6 | tests pass; `next` param kept after sign-in | [x] |
| T8 | Port products list and detail (filter, sort, gallery, certificates, metrics) | REQ-CAT-11 | T6 | tests pass; photos load through the proxy | [x] |
| T9 | Port dashboard and ai-scan | REQ-AUTZ-09, REQ-OPS-25 | T7 | tests pass | [x] |
| T9a | Motion animations: scroll-in, product cards, chat panel; reduced motion; visible without JS | REQ-CONT-07 | T6, T8 | `static-and-motion.spec.ts` passes | [x] |
| T10 | `Dockerfile` web stage, compose files (`web` public, `app` internal), `next.config.ts` cleanup, CI job | REQ-OPS-27 | T9 | `docker compose up` healthy; CI green | [ ] |
| T11 | Remove the old `app/` pages and components; update `sdd.config.json` and `.claude/rules/ui.md` | REQ-OPS-25 | T10 | `tsc`, lint, `npm run test:quiet` green (OPS-28) | [ ] |
| T12 | Consolidate living specs, overview, run-and-test guide, status.md; ADR-0024 → Accepted; `sdd:check` | — | T11 | `npm run sdd:check` passes; each ✅ cites its test | [ ] |

Done when: every task above is checked and the verification plan of `plan.md` passes.
