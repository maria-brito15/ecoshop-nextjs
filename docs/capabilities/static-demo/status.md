# DEMO · Implementation status

Legend: ✅ implemented and tested · ◐ partial or untested · ❌ not implemented or defective · ❔ uncertain, needs verification. Evidence: `test: <file>` or `manual: YYYY-MM-DD <what>` or `code: <where>`.

The browser walk is a script outside the repository: ◐ marks what has no automated test here.

## Status

| REQ | Status | Evidence | Verified on |
|---|---|---|---|
| REQ-DEMO-01 | ◐ | code: demo/build.mjs; test: `npm run demo:test` (the app's suite over the demo's database, without the operations files, which start real services) | 2027-01-01 |
| REQ-DEMO-02 | ◐ | manual: 2027-01-01 browser walk over the built site: every request recorded, none to another origin | 2027-01-01 |
| REQ-DEMO-03 | ◐ | manual: 2027-01-01 browser walk over the built site: strip on 16 pages; text of `/demo` read | 2027-01-01 |
| REQ-DEMO-04 | ◐ | manual: 2027-01-01 browser walk over the built site | 2027-01-01 |
| REQ-DEMO-05 | ◐ | manual: 2027-01-01 browser walk over the built site: declined card, Pix, shipping, delivery, receipt, boleto canceled | 2027-01-01 |
| REQ-DEMO-06 | ◐ | manual: 2027-01-01 browser walk over the built site: order page reloaded | 2027-01-01 |
| REQ-DEMO-07 | ◐ | manual: 2027-01-01 browser walk over the built site: signed out, 2 sample orders left | 2027-01-01 |
| REQ-DEMO-08 | ◐ | manual: 2027-01-01 browser walk over the built site: second tab open at the same time | 2027-01-01 |
| REQ-DEMO-09 | ◐ | manual: 2027-01-01 browser walk over the built site | 2027-01-01 |
| REQ-DEMO-10 | ◐ | manual: 2027-01-01 browser walk over the built site: `/cart` signed out, `/dashboard` as a customer | 2027-01-01 |
| REQ-DEMO-11 | ✅ | test: tests/integration/demo.test.ts | 2027-01-01 |
| REQ-DEMO-12 | ◐ | manual: 2027-01-01 browser walk over the built site: 16 pages at 1360 light, 390 light and 390 dark; axe does not replace a test with a screen reader | 2027-01-01 |
| REQ-DEMO-13 | ◐ | manual: 2027-01-01 browser walk over the built site: language button keeps the page; an email changed in `/pt/` shows in `/` | 2027-01-01 |
