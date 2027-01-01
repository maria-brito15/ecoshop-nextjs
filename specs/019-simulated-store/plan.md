# Plan: 019-simulated-store

- **Spec:** ./spec.md · **ADRs it follows:** ADR-0005, ADR-0006, ADR-0009, ADR-0017, ADR-0024 · **New ADRs:** ADR-0025

## Technical approach

- **Database:** one additive migration. `brands.is_store`, `products.stock`, and the tables `favorites`, `cart_items`, `addresses`, `orders`, `order_items`, `payments`. Check constraints keep stock and quantities valid even if the code fails.
- **Rules without a database** in `lib/store/`: shipping, totals in cents, test cards, generated addresses and codes.
- **Services** in `services/store/`: cart, favorites, addresses, orders. Stock is taken with a conditional update (`stock >= quantity`) inside the transaction; the order row is locked before each change of state.
- **Expiry:** checked when orders are read or created. No background job.
- **Cache:** each change of stock invalidates the product and the listings (REQ-CAT-10, NFR-CONS-01).
- **Interface:** seven pages with one island each, on the label design of spec 018.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Tests per REQ | yes | yes | every REQ-SHOP has an integration test |
| III Access | yes | yes | all routes call `getSession`; ownership is part of each query |
| IV Sensitive data | yes | yes | card numbers outside the list are refused and not repeated; responses are DTOs |
| V Layers | yes | yes | handler → service → Prisma |
| VII Errors | yes | yes | typed domain errors |
| IX Cache | yes | yes | stock invalidates products |
| X Schema | yes | yes | additive migration; the seed never deletes |
| XI No invented data | yes | yes | made-up data is always labeled as simulated |
| XV.4 Isolated review | yes | **no** | the spec was not reviewed by the `spec-reviewer` agent |

## Verification plan
`tests/integration/store.test.ts`; full suite; `tsc`, lint, `astro check`, builds; a browser run of the whole purchase at 1360 and 390 px, in light and dark.

## Risks and rollback
The migration only adds. Going back to the previous image works with the new database: the old code ignores the new columns and tables.
