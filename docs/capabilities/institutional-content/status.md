# CONT · Implementation status

Legend: ✅ implemented and tested · ◐ partial or untested · ❌ not implemented or defective · ❔ uncertain, needs verification. Evidence: `test: <file>` or `manual: YYYY-MM-DD <what>` or `code: <where>`.

## Status

| REQ | Status | Evidence | Verified on |
|---|---|---|---|
| REQ-CONT-01 | ◐ | code: web/src/islands/HomePage.tsx; no UI test | 2026-11-10 |
| REQ-CONT-02 | ◐ | code: web/src/islands/HomePage.tsx shows "Illustrative numbers — no real data source yet" next to the metrics (REQ rewritten on 2026-11-10 to require a label, not a real source — see spec); manual check on screen is missing | 2026-11-10 |
| REQ-CONT-03 | ◐ | code: web/src/islands/EducationPage.tsx; no test | 2026-11-10 |
| REQ-CONT-04 | ◐ | code: web/src/islands/AboutPage.tsx; no test | 2026-11-10 |
| REQ-CONT-05 | ◐ | code: web/src/islands/ProductPage.tsx (ImpactCard) shows "Illustrative estimate calculated from the price" (REQ rewritten on 2026-11-10, same logic as CONT-02); manual check on screen is missing | 2026-11-10 |
| REQ-CONT-06 | ✅ | test: web/e2e/static-and-motion.spec.ts (passed on 2026-12-13 (29/29), **not re-run** after the old Next pages were removed); manual: 2027-01-01 the three pages answer 200 with the API stopped | 2027-01-01 |
| REQ-CONT-07 | ◐ | test: web/e2e/static-and-motion.spec.ts (passed on 2026-12-13 (29/29), **not re-run** after the old Next pages were removed) | 2027-01-01 |
