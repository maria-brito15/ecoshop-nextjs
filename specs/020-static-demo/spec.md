# Change spec: 020-static-demo

- **Track:** full (new way to publish the app)
- **Affected capabilities:** DEMO (new), OPS
- **Status:** Approved on 2027-01-01 by the owner's request ("yes, build the static ecoshop demo and publish it"); the decisions below were made by Claude and are listed for the owner's review
- **Author / approver:** Claude / project owner · **Date:** 2027-01-01
- **Depends on:** spec 019

## Problem

EcoShop is not online: it needs a server, PostgreSQL and Redis, and hosting them costs money. Nobody can try it without installing it.

## Goal

A free version on GitHub Pages where a visitor can use every feature, that says it is a demonstration and why.

## Current and expected behavior

| | Current | Expected |
|---|---|---|
| Trying the app | Docker or a local setup | Also a public address, with nothing to install |
| API and database | Next.js, PostgreSQL, Redis | In the demo, the same route handlers and migrations run in the page over PostgreSQL compiled to WebAssembly |
| The normal app | — | Unchanged: no file in `app/`, `services/`, `lib/`, `prisma/` or `web/` changes for the demo |

## Decisions made for the owner to review

1. The demo runs the real API code, migrations and seed, not an imitation (ADR-0026).
2. It calls no AI service. EcoScan and the chat give written examples, labeled as such.
3. The sample password is public, because it only opens accounts inside the visitor's own browser.

## Requirements (EARS, one behavior per line)

| ID | Requirement | Acceptance criterion |
|---|---|---|
| REQ-DEMO-01 | The demo shall run the app's own route handlers, middleware, services, migrations and seed. | The builder copies them and fails if a piece of text it replaces is gone |
| REQ-DEMO-02 | The demo shall send no request outside the site's own address. | A browser journey records every request; none has another origin |
| REQ-DEMO-03 | Every page shall say it is a demo, and the guide page shall say why it is not hosted and what is replaced. | The strip is on each page; `/demo` names the cost and the replaced parts |
| REQ-DEMO-04 | The visitor shall enter as a customer or as an administrator with one action. | Two buttons on `/demo` and on sign-in |
| REQ-DEMO-05 | The visitor shall complete a purchase, see the receipt and cancel an order. | Browser journey: declined card, Pix, shipped, delivered, receipt, cancel |
| REQ-DEMO-06 | When the page is reloaded, the demo shall keep the account, cart and orders. | Reload → same order and still signed in |
| REQ-DEMO-07 | When the visitor starts over, the demo shall go back to the sample data. | The created order is gone and the visitor is signed out |
| REQ-DEMO-08 | While another tab holds the database, the demo shall work in memory and say so. | The second tab shows the notice and lists the products |
| REQ-DEMO-09 | EcoScan and the chat shall label their answers as examples. | Notice on the page; each chat answer starts with "Sample answer" |
| REQ-DEMO-10 | If a page that needs an account or an administrator is opened without it, the demo shall apply the app's page rule. | `/cart` → sign-in; `/dashboard` as a customer → home |
| REQ-DEMO-11 | The demo's replacements for Redis and node:crypto shall behave as the originals for what the app uses. | `tests/integration/demo.test.ts` |
| REQ-DEMO-12 | The demo's pages shall have no WCAG 2.2 A/AA violation found by axe and no sideways scrolling at 390 and 1360 px. | Browser journey in both themes |

## Out of scope

Hosting the real back end; sharing data between visitors; real AI answers.
