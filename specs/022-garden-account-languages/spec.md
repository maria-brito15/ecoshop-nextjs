# Change spec: 022-garden-account-languages

- **Track:** full
- **Affected capabilities:** CONT, PERF, CAT, SCAN, CHAT, DEMO
- **Status:** Requested by the owner on 2027-01-01. This document was written after the code: the order of the flow (G1, G2, test first) was not followed
- **Author / approver:** Claude / project owner · **Date:** 2027-01-01

## Problem

The owner found the interface generic and without personality, and asked for a green theme that invites people to make a difference; an account page like that of a real store (name, email, password, notices); and the demo in English and in Portuguese, as the READMEs are.

## Before and after

| Before | After |
|---|---|
| Pink and plum theme, label as the only motif | Green theme, a landscape on the home page that grows with the habits the visitor picks |
| Profile with name and phone | Account with personal data, email and password, notice choices and language |
| No notices | Notices of orders and favorites inside the site, with a count in the header |
| Email changed without the password | The current password is required, and the session goes on |
| English only | English and Portuguese |

Unchanged: routes, prices, payment rules, the label with the material first, no impact figures, nothing charged or sent.

## Requirements

REQ-PERF-07 to 12, REQ-CONT-09 (changed), REQ-CONT-10, REQ-CONT-11, REQ-CAT-13, REQ-SCAN-11, REQ-CHAT-10, REQ-DEMO-13. The text of each one is in the living specs.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-1 | The integration suite passes, with tests for REQ-PERF-08 to 12 and REQ-CONT-11 |
| AC-2 | In the demo, a person changes name, email and password, signs out and signs in with the new ones |
| AC-3 | Paying and shipping an order changes the count of the bell |
| AC-4 | Every page opens in both languages with no WCAG 2.2 A/AA violation found by axe and no sideways scroll at 1360 (light, dark) and 390 px |
| AC-5 | Changing the language keeps the page, and the data is the same |

## Out of scope

Email or text messages, translation of what an admin types, other languages.
