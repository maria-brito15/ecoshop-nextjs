# Change spec: 021-design-principles

- **Track:** fix (D2, D3 and the defects of D1) and no behavior (the rest)
- **Affected capabilities:** PROD, REF, OPS, MIDIA, PERF, AUTH
- **Status:** Approved on 2027-01-01 by the owner's request ("quero que siga as boas praticas de codigo")
- **Author / approver:** Claude / project owner · **Date:** 2027-01-01

## Assessment

Read: all services, the hooks, nine route handlers, the cache, and the three largest islands. Not read line by line: the other islands, the AI prompts and parsers, the scripts.

| Principle | Status | Evidence |
|---|---|---|
| Separation of concerns | well applied | handler → service → Prisma, kept by a lint rule |
| Dependency inversion | well applied | `RefreshTokenStore`, `WindowCounter` and `CacheProvider` have a real second implementation or test double |
| Atomicity, idempotency | well applied | `services/store/order.service.ts` |
| Single responsibility | violated, fixed | D1, D4, D5 |
| DRY | violated, fixed | D1, D6 |
| Cache consistency (Art. IX) | violated, fixed | D2, D3 |
| Open/closed in payment methods | partially applied, kept | a new method touches two files; four methods do not justify a plug-in design |

## Findings

| ID | Severity | Finding | Fix |
|---|---|---|---|
| D1 | high | `DashboardPage.tsx` had 1,465 lines and four copies of the create/edit/delete logic. In the product copy, a refused save closed the dialog without a message, and the button also submitted the form and reloaded the page | One `useCrud` hook and one file per section in `parts/admin/` |
| D2 | high | `useFetch`: a list on screen did not load again after a mutation, and a slow old answer could replace a newer one | Mounted hooks listen to the invalidation; older requests are aborted |
| D3 | medium | Changing a certificate, a product or a brand owner left old data in the caches that embed them. A lookup running during an invalidation stored the old value again | REQ-REF-06 and REQ-OPS-30 |
| D4 | medium | `photo.service.ts` mixed naming and type rules with file access | `lib/media/photo-storage.ts` |
| D5 | medium | `ProfilePage.tsx` and `Header.tsx` above 300 lines, with their own copies of shared types | Split by responsibility |
| D6 | low | Session cookies written in three places, service types repeating the schemas, unused code (`lib/api.ts`, photo cache, six hooks and keys), leftover Portuguese names | Removed or unified |

## Kept on purpose

- Services use Prisma directly: a repository layer would only forward calls.
- `mapError` knows Prisma error codes: one table is clearer than wrapping each call.
- Photo upload answers with a typed reason instead of an exception: the compiler checks that the handler covers each one.
- `user.service.ts` stays whole: its functions change together.

## Acceptance criteria

| ID | Criterion |
|---|---|
| AC-1 | The integration suite passes with the same rules and status codes |
| AC-2 | REQ-REF-06 and REQ-OPS-30 have tests that failed before the fix |
| AC-3 | In the panel, a record created, edited or deleted shows in the list at once, without reloading the page |
| AC-4 | In the panel, a refused save keeps the dialog open with the reason, and the next dialog opens clean |
| AC-5 | No island above 300 lines except the shared pieces of the panel (303) |

## Found and not changed

- Clearing the description of a record and saving keeps the old text: the panel does not send an empty value.
- Two server processes can still race for the cache until the TTL ends.
