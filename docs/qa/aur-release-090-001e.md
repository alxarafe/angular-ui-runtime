# AUR 0.9.0-beta.1 — Distribution restructuring

## Approved scope and target contract

Before the first public release, replace the seven-package candidate with an
eight-package distribution. This document defines the target, not evidence of
implementation or acceptance. The previous distribution authority and historical
consumer evidence remain unchanged until superseded by a new accepted candidate.

| Package | Ordinary internal dependencies |
| --- | --- |
| `@alxarafe/aur` | `aur-minimal`, Alternative, Cyberpunk, Vintage, High Contrast |
| `@alxarafe/aur-minimal` | Runtime, Default |
| `@alxarafe/ui-runtime` | None |
| Five official theme packages | None (existing peer contracts remain unchanged) |

All internal ordinary dependencies use the exact candidate version. Angular
peers and existing helper dependency policies remain unchanged. The runtime and
theme implementations are outside the scope of this restructuring.

Move the existing minimal facade implementation to `aur-minimal`. The standard
facade reexports its public API and the four additional official theme definition
constants. Both facades expose the same `provideAur` function, runtime classes
and injection tokens by identity. No duplicate provider guard or registry is
introduced. Additional theme implementation exports remain available through
their respective packages.

Installation, registration, CSS loading and activation remain separate. Calling
`provideAur()` without options registers Default only. Additional themes are
registered explicitly through the existing options. Both facade `theme.css`
exports load Default only, through the minimal facade in the standard case.
The standard facade must provide documented public CSS subpaths for each of the
four additional themes so facade-only consumers need not rely on hoisting.
No automatic CSS injection, activation or registration is introduced.

## Acceptance gates

- Build both facades in dependency order with installed APF archives, without
  workspace source aliases or embedded runtime/theme implementations.
- Verify exact dependency closure for standard, minimal, selective and runtime-only
  installations, including original peer rejection coverage.
- Verify shared public identities and provider guard behavior across both facades.
- Verify public CSS exports and independent consumer builds without undeclared
  transitive imports.
- Update distribution inventories, verification, reproducibility and consumer kit
  tooling for eight packages; preserve explicit historical seven-package validation.
- Update canonical public documentation and corresponding Spanish entry guides.
- Qualify the actual final candidate and compare independent clean archive builds.
- Revalidate affected installed consumers; retain prior evidence as historical.

No version change, publication, push or merge is implied by this target contract.
