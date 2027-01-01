# Tasks: 018-label-interface

| ID | Task | REQ | Depends on | Done when | OK |
|---|---|---|---|---|---|
| T1 | Failing tests for material rules, copy and claims | REQ-CAT-12, REQ-CONT-02, REQ-CONT-05, REQ-CONT-09 | — | tests exist and fail | [x] |
| T2 | Styles, font, material reader, shared parts, header, footer, chat | REQ-CAT-12, REQ-CONT-09 | T1 | `astro check` passes | [x] |
| T3 | Home, catalog and product pages | REQ-CAT-12, REQ-CONT-02, REQ-CONT-05 | T2 | tests pass | [x] |
| T4 | About, education, sign-in and scanner | REQ-CONT-09, REQ-SCAN-10 | T2 | tests pass | [x] |
| T5 | Profile and dashboard | REQ-PERF-06, REQ-CONT-09 | T2 | tests pass | [x] |
| T6 | Browser check at both widths; living specs; `sdd:check` | REQ-CONT-08 | T5 | no sideways scroll; `sdd:check` passes | [x] |

## Notes (2027-01-01)

Found and fixed on the way:
- The category links of the home page pointed to `/products?categoryId=`, which the catalog ignored.
- A photo the scanner was not sure about showed "Unknown error" instead of the message and suggestion of the API (REQ-SCAN-02, REQ-SCAN-07).
- Dark mode flashed light on every page load.
- On the photos dialog of the admin panel, the actions only showed on hover, so they could not be used on a phone.

Not run: the Playwright suite. Its expected texts were updated for the new headings.
