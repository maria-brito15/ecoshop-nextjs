# Plan: 022-garden-account-languages

- **Spec:** ./spec.md · **ADRs it follows:** ADR-0017, ADR-0021, ADR-0023, ADR-0025, ADR-0026 · **New ADRs:** ADR-0027

## Technical approach

One `notifications` table and two columns in `users`. The notice is written in the transaction of what caused it. Languages as in ADR-0027. Habits live in `localStorage`.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Failing test first | yes | no | the tests were written after the code |
| V Layers | yes | yes | route → `notification.service.ts` → Prisma |
| VI Derived types | yes | yes | types from the Zod schemas |
| IX Cache | yes | yes | `also` is part of the listing key |

## Risks and rollback
The migration only adds. Reverting the commit leaves one unused table and two unused columns.
