# Tasks: 019-simulated-store

| ID | Task | REQ | Depends on | Done when | OK |
|---|---|---|---|---|---|
| T1 | Migration, schema and store seed | REQ-SHOP-01 | — | migration applies to an existing database | [x] |
| T2 | Failing tests for the store | REQ-SHOP-01 to 18 | T1 | tests exist and fail | [x] |
| T3 | Rules, services and routes | REQ-SHOP-01 to 17 | T2 | tests pass | [x] |
| T4 | Product page, favorites, cart, checkout | REQ-SHOP-01 to 12, 18 | T3 | browser run passes | [x] |
| T5 | Orders, receipt, addresses, account menu, admin orders and stock | REQ-SHOP-13 to 18, REQ-PROD-08 | T3 | browser run passes | [x] |
| T6 | Scope documents, living specs, full verification | — | T5 | `sdd:check` passes | [x] |
