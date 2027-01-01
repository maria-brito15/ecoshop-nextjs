# Tasks: 020-static-demo

| ID | Task | REQ | Depends on | Done when | OK |
|---|---|---|---|---|---|
| T1 | Builder, server in the page, database | REQ-DEMO-01, 06, 08, 10 | — | the built site opens with the sample data | [x] |
| T2 | Replacements and their tests | REQ-DEMO-09, 11 | T1 | `demo.test.ts` passes | [x] |
| T3 | Strip, guide page, sample accounts, start over | REQ-DEMO-03, 04, 07 | T1 | browser walk passes | [x] |
| T4 | Workflow, READMEs, living spec | REQ-DEMO-01, 03 | T3 | `sdd:check` passes | [x] |
