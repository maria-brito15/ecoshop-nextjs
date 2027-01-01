# SHOP · Implementation status

Legend: ✅ implemented and tested · ◐ partial or untested · ❌ not implemented or defective · ❔ uncertain, needs verification. Evidence: `test: <file>` or `manual: YYYY-MM-DD <what>` or `code: <where>`.

The whole purchase was also walked through in a browser on 2027-01-01 (Docker stack, 1360 and 390 px, light and dark, axe without violations). It has no Playwright spec yet.

## Status

| REQ | Status | Evidence | Verified on |
|---|---|---|---|
| REQ-SHOP-01 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-02 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-03 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-04 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-05 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-06 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-07 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-08 | ✅ | test: tests/integration/store.test.ts (three simultaneous checkouts for one unit) | 2027-01-01 |
| REQ-SHOP-09 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-10 | ✅ | test: tests/integration/store.test.ts; manual: 2027-01-01 browser, a number outside the list is refused on the page and no request carries it | 2027-01-01 |
| REQ-SHOP-11 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-12 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-13 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-14 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-15 | ✅ | test: tests/integration/store.test.ts (also when the account is deleted) | 2027-01-01 |
| REQ-SHOP-16 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-17 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-18 | ✅ | test: tests/integration/store.test.ts (static check of the pages) | 2027-01-01 |
| REQ-SHOP-19 | ✅ | test: tests/integration/store.test.ts | 2027-01-01 |
| REQ-SHOP-20 | ✅ | test: tests/integration/store.test.ts (nothing changes when repeated; the publishing compose has the job); manual: 2027-01-01 migrator image on an empty database with only the ADMIN, run twice → 1 brand, 8 products, 1 user | 2027-01-01 |
