# CONT · Implementation status

Legend: ✅ implemented and tested · ◐ partial or untested · ❌ not implemented or defective · ❔ uncertain, needs verification. Evidence: `test: <file>` or `manual: YYYY-MM-DD <what>` or `code: <where>`.

## Status

| REQ | Status | Evidence | Verified on |
|---|---|---|---|
| REQ-CONT-01 | ◐ | code: web/src/islands/HomePage.tsx; no UI test | 2026-11-10 |
| REQ-CONT-02 | ✅ | test: tests/integration/label-interface.test.ts (the metrics are gone from the sources) | 2027-01-01 |
| REQ-CONT-03 | ◐ | code: web/src/islands/EducationPage.tsx; no test | 2026-11-10 |
| REQ-CONT-04 | ◐ | code: web/src/islands/AboutPage.tsx; no test | 2026-11-10 |
| REQ-CONT-05 | ✅ | test: tests/integration/label-interface.test.ts (estimate, rating, instalments and purchase claims are gone) | 2027-01-01 |
| REQ-CONT-06 | ✅ | test: web/e2e/static-and-motion.spec.ts (passed on 2026-12-13 (29/29), **not re-run** after the old Next pages were removed); manual: 2027-01-01 the three pages answer 200 with the API stopped | 2027-01-01 |
| REQ-CONT-07 | ◐ | test: web/e2e/static-and-motion.spec.ts (passed on 2026-12-13 (29/29), **not re-run** after the old Next pages were removed) | 2027-01-01 |
| REQ-CONT-08 | ◐ | browser check on 2027-01-01 (script, not in the suite): no sideways scroll on the 9 page types at 390 and 1360 px; no automated test | 2027-01-01 |
| REQ-CONT-09 | ✅ | test: tests/integration/label-interface.test.ts (no emoji, no known Portuguese words, scanned materials named in English) | 2027-01-01 |
