# CONT · Institutional and educational content

> Living spec. Source of truth for the expected behavior. Last review: 2027-01-01. ADRs: ADR-0027 · ADR-0023 (supersedes ADR-0022)

## Goal

Present the brand, the mission and educational content about sustainability.

## Actors

Visitor and users.

## Business rules

- **BR-CONT-01** — No number or data shown may be invented without a source (Constitution, Art. XI).

## Requirements

| ID | Requirement (EARS) | Acceptance |
|---|---|---|
| REQ-CONT-01 | When a visitor opens the home page, the system shall show the EcoShop presentation and access to the catalog. | Home renders with a link to /products |
| REQ-CONT-02 | The home page shall show no metric without a real source. | The only number about the catalog is the total returned by the API |
| REQ-CONT-03 | When a visitor opens the education area, the system shall show the educational content. | /education renders the content |
| REQ-CONT-04 | When a visitor opens the About page, the system shall show the team and the mission. | /about renders |
| REQ-CONT-05 | The product page shall show no environmental impact, rating, instalment or purchase claim that is not registered in the catalog; only products of the store brand offer a purchase, labeled as simulated (REQ-SHOP-01, REQ-SHOP-18). | None of them is on the page |
| REQ-CONT-06 | The home, about and education pages shall be rendered to HTML on the server and stay readable without JavaScript. | The HTML of each contains its text; nothing is hidden with JavaScript disabled |
| REQ-CONT-07 | Where an element scrolls into view, opens or appears, the interface shall animate it; when the system asks for reduced motion, it shall show the end state at once. | Elements end fully visible; with reduced motion nothing animates |
| REQ-CONT-08 | Every page shall fit the width of a 390 px screen without sideways scrolling. | `scrollWidth` equals the window width on every route |
| REQ-CONT-09 | The interface shall be in English and in Brazilian Portuguese, chosen by the person or else by the browser, and shall not use emoji as icons or pictures. | `ecoshop_lang` cookie, then `Accept-Language`, then English; the button keeps the page; no emoji |
| REQ-CONT-10 | When a visitor picks a habit on the home page, the landscape shall grow one plant for it; the choice stays in that browser and is never shown as an impact figure. | Six habits → six plants, kept after a reload |
| REQ-CONT-11 | Every text of the interface, the sample catalog and the API messages it shows shall have a Portuguese translation; text typed by people stays as typed. | A text passed to `t()` without a translation fails the suite |

## Edge cases

Static content; no access rules.

## Interfaces

Pages /, /education, /about.

## Applicable NFRs

NFR-ACE-01.

## Out of scope

CMS; blog.

## Open questions

1. Which real source could feed impact metrics? None exists. On 2027-01-01 (spec 018) the numbers without a source were removed instead of labeled. Backlog in `docs/architecture/adr/pending.md`.
