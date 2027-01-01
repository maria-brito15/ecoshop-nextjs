# Plan: 018-label-interface

- **Spec:** ./spec.md · **ADRs it follows:** ADR-0024 (Astro frontend) · **New ADRs:** none

## Technical approach

- `web/src/styles.css` holds the colours, the tag and the material swatches (CSS only, no image downloads). The `dark:` variant now follows the site's own toggle instead of the operating system.
- `web/src/lib/material.ts` reads the material from the product text with an ordered list of rules, and returns null when there is none.
- `web/src/islands/parts/` holds what more than one page uses: icons, the tag, filters, the history reader.
- One font family, Hanken Grotesk (variable), replaces Syne and Plus Jakarta Sans.
- The footer moves from the home page to the shared layout, as static HTML.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Tests per REQ | yes | yes | material rules and copy checks run in the integration suite; layout is checked in the browser |
| V Layers | yes | yes | pages still only call the API |
| VII Errors | yes | yes | the API `error` message is still shown |
| VIII External dependencies | yes | yes | `@fontsource-variable/hanken-grotesk` replaces two font packages |
| XI No invented data | yes | yes | this change removes the numbers that had no source |

## Verification plan
- REQ-CAT-12, REQ-CONT-02, 05, 09: `tests/integration/label-interface.test.ts`.
- REQ-CONT-08, REQ-PERF-06, REQ-SCAN-10: browser check at 1360 and 390 px against the Docker stack.
- `tsc`, lint, `astro check`, both builds, integration suite, `sdd:check`.
- Playwright titles and texts are updated; the suite runs on the owner's request (spec 017, Q4).

## Risks and rollback
Interface only. Reverting the commits restores the old look; no data is touched.
