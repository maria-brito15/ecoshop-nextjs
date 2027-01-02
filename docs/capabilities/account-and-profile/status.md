# PERF · Implementation status

Legend: ✅ implemented and tested · ◐ partial or untested · ❌ not implemented or defective · ❔ uncertain, needs verification. Evidence: `test: <file>` or `manual: YYYY-MM-DD <what>` or `code: <where>`.

## Status

| REQ | Status | Evidence | Verified on |
|---|---|---|---|
| REQ-PERF-01 | ✅ | test: tests/integration/profile-and-middleware.test.ts | 2026-11-10 |
| REQ-PERF-02 | ✅ | test: tests/integration/profile-and-middleware.test.ts | 2026-11-10 |
| REQ-PERF-03 | ✅ | test: tests/integration/profile-and-middleware.test.ts | 2026-11-10 |
| REQ-PERF-04 | ◐ | code: web/src/islands/ProfilePage.tsx reads data.error (fixed in specs/001, 2026-11-10); manual check on screen is missing | 2026-11-10 |
| REQ-PERF-05 | ◐ | code: web/src/islands/parts/history.ts writes `ecoshop_history` (dedup, most recent first, limit 50); web/src/islands/ProfilePage.tsx renders the list. Write logic verified by simulation in Node; manual check in the browser is missing | 2026-11-11 |
| REQ-PERF-06 | ◐ | code: web/src/islands/ProfilePage.tsx (`Materials`); browser check on 2027-01-01 (script, not in the suite): three visits, each material counted; no automated test | 2027-01-01 |
| REQ-PERF-07 | ◐ | browser walk over the built demo on 2027-01-01 (script, not in the suite): name, email, password and notice choice changed and kept after a reload; no automated test | 2027-01-01 |
| REQ-PERF-08 | ✅ | test: tests/integration/notifications.test.ts | 2027-01-01 |
| REQ-PERF-09 | ✅ | test: tests/integration/notifications.test.ts | 2027-01-01 |
| REQ-PERF-10 | ✅ | test: tests/integration/notifications.test.ts. Stock returned by a canceled or expired order sends no notice: only the change made in the panel does | 2027-01-01 |
| REQ-PERF-11 | ✅ | test: tests/integration/notifications.test.ts | 2027-01-01 |
| REQ-PERF-12 | ✅ | test: tests/integration/notifications.test.ts | 2027-01-01 |
