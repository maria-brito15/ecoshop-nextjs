# Change spec: 018-label-interface

- **Track:** full (every screen changes; three content requirements change)
- **Affected capabilities:** CONT, CAT, PERF, SCAN, CHAT (interface only; no API or database change)
- **Status:** Approved (G1 and G2) on 2027-01-01: the owner saw the home page mockup and the list of fixes, and asked for them to be built
- **Author / approver:** Claude / project owner · **Date:** 2027-01-01
- **Depends on:** spec 017 (Astro frontend)

## Problem

The owner finds the interface generic, too green and too close to another project of theirs. It does not show what the shop is for. On the way, four defects were found: Portuguese words left in an English interface, numbers with no source, emoji used as icons and as product pictures, and pages wider than a phone screen.

## Goal

The interface is a clothing label. Every product leads with its material, then the maker, the certificates and the price. The look is blush pink, deep plum and magenta, with material swatches as the pictures.

## Out of scope

- API, database, session and access rules.
- A material field in the catalog (see Q1).
- Real product photos.

## Current behavior (fact, with file evidence)

- `HomePage.tsx` shows "2k+", "98%" and "0 CO₂"; `ProductPage.tsx` shows CO₂, water and trees calculated from the price, five stars, "interest-free" instalments, "Compra Segura" and a buy button that does nothing; `ProfilePage.tsx` shows "50L" and "0.3" per visited product.
- At 390 px wide, `/`, `/about`, `/education` and `/sign-in` scroll sideways by 38 to 78 px.
- `AiScanPage.tsx`: after a result, "Analyze Another Item" clears the file but keeps the old result on screen.
- `SignInPage.tsx` keeps a second theme preference that the rest of the site does not read, and a "Forgot your password?" link that goes nowhere.

## Requirements (EARS, one behavior per line)

| ID | Requirement | Acceptance criterion | New / Changes |
|---|---|---|---|
| REQ-CAT-12 | When a product's name or description names a material, its tag and its page shall lead with that material; otherwise they shall say that the material is not listed. | "Made from … pineapple peel" → "Pineapple peel"; "Zero plastic" does not produce plastic; a product that names none → "Not listed" | New |
| REQ-CONT-02 | The home page shall show no metric without a real source. | The only number about the catalog is the total returned by the API | Changes (was: label them as illustrative) |
| REQ-CONT-05 | The product page shall show no environmental impact, rating, instalment or purchase claim that is not registered in the catalog. | None of them is on the page | Changes (was: label the estimate) |
| REQ-PERF-06 | The profile shall show which materials the user has looked at, counted from the user's own visit history. | Visiting two bamboo products shows "Bamboo 2" | Changes (was: impact metrics with a declared source) |
| REQ-CONT-08 | Every page shall fit the width of a 390 px screen without sideways scrolling. | `scrollWidth` equals the window width on all ten routes | New |
| REQ-CONT-09 | The interface shall be in English and shall not use emoji as icons or pictures. | No emoji and none of the known Portuguese words in `web/src` | New |
| REQ-SCAN-10 | When the user asks to analyze another item, the system shall clear the previous result and show the photo picker. | After a result, the button brings the picker back | New |

## What stays the same

All routes, filters, sorting, pagination, gallery, certificates, sign-in and registration, chat, scan, dashboard actions, dark mode, motion and reduced motion (REQ-CONT-06, REQ-CONT-07, REQ-CAT-11).

## Scenarios and edge cases

- Product with a photo: the photo takes the place of the swatch; the material still leads the text.
- Home without JavaScript or with the API down: the sample tag explains how to read a label, and no product is invented.

## Open questions

- **Q1 · For later:** a `material` field in the catalog would replace reading it from the text. It needs a migration, so it is not part of this change.
