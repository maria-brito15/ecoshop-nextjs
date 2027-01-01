# Plan: 021-design-principles

- **Spec:** ./spec.md · **ADRs it follows:** ADR-0004, ADR-0005, ADR-0009, ADR-0011, ADR-0021 · **New ADRs:** none

## Technical approach

Failing test first for the two cache defects, then the fix. The panel, the header and the profile are split without changing routes or texts. The dialogs of the panel use the native `dialog` element, as the profile already did.

## Constitution Check
| Article | Applies? | Met? | Note |
|---|---|---|---|
| II Failing test first | yes | partly | the cache has tests; the panel has only a browser walk |
| V Layers | yes | yes | file access moved to an adapter |
| VI Derived types | yes | yes | services use the types inferred from the schemas |
| IX Cache | yes | yes | REQ-REF-06, REQ-OPS-30 |
| XIV.2 Size | yes | yes | see AC-5 |

## Risks and rollback
No database change. Reverting the commit is enough.
