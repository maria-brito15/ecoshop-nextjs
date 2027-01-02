# ADR-0027: Interface in English and Brazilian Portuguese, with the English text as the key

- Status: Accepted
- Date: 2027-01-01
- Deciders: project owner (request of 2027-01-01) and Claude
- Origin: new
- Capabilities: CONT, CAT, SCAN, CHAT, DEMO

## Context

The interface was only in English (ADR-0023 left translations for later). The READMEs exist in two languages, and the people who try the project read one or the other.

## Problem

How does the interface speak two languages while code, contract and documentation stay in English?

## Alternatives

| Option | Solves | Costs | Blocks |
|---|---|---|---|
| A. The English sentence is the key of one dictionary (chosen) | Code still reads as text; no invented key names; no new dependency | Changing an English sentence means changing its key | Two meanings for the same sentence |
| B. An i18n library with named keys | Plurals and formats ready | A dependency, two files for every text, code that no longer shows what it says | — |
| C. Addresses per language in the app (`/pt/products`) | Each language can be indexed | Every link, guard and redirect changes | — |

## Decision

Option A. `t("text", values)` in `web/src/i18n`. The server picks the language of each request (cookie `ecoshop_lang`, then `Accept-Language`, then English) and keeps it in an `AsyncLocalStorage`; the browser follows the `lang` of the page it received.

The sample catalog and the API messages are translated by the same dictionary when they are shown. The database and the API stay in English (ADR-0023). Text typed by people is shown as typed.

The static demo cannot choose per request, so it is built twice: `/` and `/pt/`, over one database in the browser.

## Consequences

- Positive: a missing translation shows in English instead of breaking, and the suite reports it.
- Changes one detail of ADR-0024: home, about and education are no longer prerendered, because a page built once has one language. They are still HTML from the server.
- Negative: pages are read whole before they are sent, and they vary by cookie and `Accept-Language`, so a shared cache must respect `Vary`.
- Files: `web/src/i18n/**`, `web/src/middleware.ts`, `demo/web/pt.ts`, `demo/build.mjs`.

## Verification

`tests/integration/i18n.test.ts`.
