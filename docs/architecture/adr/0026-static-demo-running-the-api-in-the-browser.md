# ADR-0026: A static demo that runs the real API and a PostgreSQL in the visitor's browser

- Status: Accepted
- Date: 2027-01-01
- Deciders: project owner (request of 2027-01-01) and Claude
- Origin: new
- Capabilities: DEMO, OPS

## Context

EcoShop needs a server for the API, PostgreSQL and Redis. Hosting them costs money, so nobody can try the project without installing it. GitHub Pages is free and serves only files.

## Problem

How can a visitor use the whole app on a static host without a second implementation that drifts from the real one?

## Alternatives

| Option | Solves | Costs | Blocks |
|---|---|---|---|
| A. Run the app's own route handlers and migrations in the page, over PostgreSQL compiled to WebAssembly (chosen) | One implementation; the same suite runs over the demo's database | About 18 MB of database files on the first visit, before compression; small replacements for Redis, node:crypto and files | Data shared between visitors |
| B. Hand-written fake answers | Small download | Rules written twice; the demo lies as soon as the app changes | — |
| C. Free tier of a hosting service | The real thing | Sleeping servers, limits that change, accounts and secrets to keep | — |

## Decision

Option A. `demo/build.mjs` copies the app to `.demo/` and replaces only what needs a server. Each replacement looks for an exact piece of text and the build fails when it is gone. The app's own files never change for the demo.

Limits: no AI service is called, and the example answers say what they are; every page says it is a demo; the sample password and the signing key are public, because they only open data inside the visitor's own browser.

## Consequences

- Positive: a change in the app reaches the demo on the next push, or stops its build.
- Negative: a change in an island or in `seed.ts` may require an update in `demo/build.mjs`.
- Files: `demo/**`, `.github/workflows/demo.yml`.

## Verification

`tests/integration/demo.test.ts`; `npm run demo:test` runs the app's suite over the demo's database; the `Demo` workflow does both before it publishes.
