# DEMO · Static demo

> Living spec. Source of truth for the expected behavior. Last review: 2027-01-01. ADRs: ADR-0026 · ADR-0025 · ADR-0017

## Goal

Let anyone use the whole app on a free static host, knowing that it is a demonstration and why.

## Actors

Visitor, who can enter as the sample customer or as the sample administrator.

## Business rules

The rules are the app's own: see the other capabilities. The demo adds no rule to them.

## Requirements (EARS)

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
| REQ-DEMO-13 | The demo shall exist in English and in Portuguese, over the same data. | `/` and `/pt/`; a change made in one shows in the other |

## Edge cases

The browser refuses storage or WebAssembly: the strip says that the database did not open. A new version with other migrations starts over from the sample data. An address of the app typed by hand (`/orders/3`) goes to the file that shows it.

## Interfaces

https://maria-brito15.github.io/ecoshop-nextjs/ · guide page `/demo/` · `npm run demo:build` · `npm run demo:test`

## Applicable NFRs

Accessibility: REQ-DEMO-12. Privacy: nothing leaves the browser (REQ-DEMO-02).

## Out of scope

Hosting the real back end; data shared between visitors; real AI answers.

## Open questions

None.
