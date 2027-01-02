# Tasks: 022-garden-account-languages

| ID | Task | REQ | Depends on | Done when | OK |
|---|---|---|---|---|---|
| T1 | Notices, account changes and search by other names | REQ-PERF-08 to 12, REQ-CAT-13 | — | `notifications.test.ts` passes | [x] |
| T2 | Green theme, landscape and habits | REQ-CONT-10 | — | AC-4 | [x] |
| T3 | Account and notices pages, header | REQ-PERF-07 | T1 | AC-2, AC-3 | [x] |
| T4 | Languages | REQ-CONT-09, 11, REQ-SCAN-11, REQ-CHAT-10 | T2, T3 | `i18n.test.ts` passes | [x] |
| T5 | Demo in two languages | REQ-DEMO-13 | T4 | AC-5 | [x] |
