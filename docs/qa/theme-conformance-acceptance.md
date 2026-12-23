# External theme conformance: final acceptance (CONFORMANCE-001H)

**PASS — runtime conformance within the exercised scope.** Local Docker
verification acceptance is not npm publication, WCAG certification or acceptance
of the real ARP CRUD integration.

## Evaluated source and evidence

- Base commit: `db2cf1abd224fcde615732040aef65c7af4af23f`.
- Execution: `20261208T203404Z-check-z54Y22`, `./bin/check`, 8 December 2026.
- Evaluated source tree SHA-256: `30fe01b7f5bb96db945986adcbe8d7528326c5dbadc370a1ba9ba4ad93dce119`.
- Manifest SHA-256: `23cf8bf611d29889643ae605b8c69fb8c4a577363b9cb0fe8d137adb407ddb63`.
- Reviewed working diff SHA-256: `3e33013eb8332c9eed22857fae745e69e0f387c734195af5455ee4c590af42fa`
  (`AUR-CONFORMANCE-001H-review.patch`).
- Manifest: `status: success`, `accepted: true`, `exitCode: 0`.
- The snapshot consists of the base commit plus H-fix01 and H-fix02, not
  the clean base commit alone. Comparison with its Git archive identified
  exactly four changed files, no additions or removals.
- H-fix01 declares the already resolved Angular Common 22.2.5 in the
  private testbed and verifies direct Angular dependencies and locked versions.
  H-fix02 verifies literal help, the stable description anchor and associated
  controls without relying on paragraph markup.
- The reviewer recalculated all 631 source, 250 artifact, 5 log and 39
  external input hashes (925 entries); all match. Retain the original run
  directory and evidence archive separately from Git.

## Verification results

| Check | Result |
| --- | --- |
| Formatting and type checking | PASS |
| Runtime unit tests | 587 passed |
| Default, Alternative and facade unit tests | 6 + 1 + 7 passed |
| Chromium main suite | 533 passed, 1 intentional skip |
| Chromium capture phase | 10 passed |
| Total passing tests | 1,144 |
| Unexpected failures and flaky browser tests | 0 |
| Seven APF archives and public distribution contracts | PASS |
| Runtime-only and six theme compatibility scenarios | PASS |
| Distribution matrix, including expected incompatible-peer/tree rejections | PASS |
| Official visual comparisons | 20 comparable; 19 exact, 1 within tolerance |

The single mobile skip is the official-theme comparison in `icons.spec.mjs`.
The desktop execution compares both viewport sets once. The reviewer independently
recalculated the 20 image differences: only the Alternative desktop viewport
differs, by one pixel and one channel unit. No reference update is required.
This accepts measured regression comparisons, not a redesign or general human
approval of every historical reference.

## Conformance scope

The installed public APF consumer exercises 14 artifact keys, 13 editor keys,
20 component ports (including `formText`), 53 official semantic icon names and
48 optional tokens. Complete and sparse external registrations are exercised
through advanced and facade providers, at both viewports. Evidence covers actual
mounting and resolution identity, independent replacement, deliberate Default
and neutral fallbacks, controlled intents, retained exact drafts, focus and
reveal, localization, accessible help and feedback. The retained-role tests
and five-theme literal help test pass at both viewports. This supports the seven
customization levels in the [architecture](../public/en/themes/theme-presentation.md)
within the exercised contracts, not all conceivable external implementations.
Required Default registration and retained semantic hosts are distinct from
consuming Default visual components.

## Independent Showcase consumer and provenance

`aur-showcase` PR #8 was merged as `ec432c6`. Its accepted functional run at
`4b4d827` passed 29 unit and 90 browser tests; its acceptance record is
`8cd5e21`. Showcase uses all 20 component ports and 13 editors, with intentional
artifact and icon fallbacks. It is not the complete external catalogue fixture.
Its installed-package receipt identifies the same base commit and source hash
`776fb7996552d34386f2465522cf3180a49d1568828e9b63c3d7afd6b25ea066`.

H builds unchanged production source with the two QA-only corrections. Runtime
and facade archive hashes match the Showcase receipt; the five theme archive
hashes differ. Identical versions and unchanged production source do not
establish archive equality. The earlier Showcase archives are not included in
the available evidence; the precise cause of the differences is not established.
Do not claim that Showcase tested the exact seven H archives or that independent
clean-build reproducibility has been proved. Each run has separate provenance
and acceptance. A future release or consumer pin refresh requires separately
authorized package evidence.

| H archive | SHA-256 | Versus Showcase |
| --- | --- | --- |
| `@alxarafe/ui-runtime` | `e2d9e4c24ee3d13cb14cc81e64531e4e5d94519c878920b1f21bd0cafe17a5b2` | Identical |
| `@alxarafe/ui-theme-default` | `a08364a66cf1fd95be5242a855c9f20bc92f33fa76f1d3bae432ae77761523cb` | Different |
| `@alxarafe/ui-theme-alternative` | `0599f504a0ffc087a7ee9dd5c91b8f7c8d226b9a734c6d2bbba9499063412865` | Different |
| `@alxarafe/ui-theme-cyberpunk` | `b9da9111d1794ed8d38c11b0acdb1a0e706d44167c55c3d136b200f84d01d619` | Different |
| `@alxarafe/ui-theme-vintage` | `b8d3601a833f26d6a113279fc7b6758f83fd9f8cf37499a0c22d8f6f57325874` | Different |
| `@alxarafe/ui-theme-high-contrast` | `0f53b5f3c648ed7c1175228388c6753a02cc9ab103caef63d6e3fc35a7af73a9` | Different |
| `@alxarafe/aur` | `10752a151503f7e80bbbac4845d62d1c8559cf278781ab1b31e09e326a3b18ce` | Identical |

## Limits and closure

- The original [consumer audit](theme-conformance-consumers.md) is historical.
  Its five passive text leaves were addressed by the public
  [formText contract](../public/en/forms/contracts/form-text-presentation.md); the Showcase
  migration and retained-focus correction have now been verified.
- The shared ARP Angular client and real PHP/MariaDB CRUD adoption remain
  unexecuted in this milestone. They require separate consumer authorization
  and validation, without implying backend or contract changes.
- Showcase SC-05 remains restricted to fallback grid sizing; a public sizing
  contract is a future decision. High Contrast navigation coupling and broader
  shell variants are not silently resolved by this acceptance.
- Token evidence retains historical control-border contrast limitations in
  Default, Alternative and Cyberpunk. Do not infer WCAG certification from
  browser success. Official theme redesign, new artwork, version changes,
  npm publication and deployment are outside this acceptance.

No production code, package versions, published contracts or visual references
are changed by this final documentation record. The reviewed H fixes may be
committed with their existing verified source; a subsequent documentation-only
commit does not warrant repeating the functional suite. CI and future releases
have their own acceptance obligations.

## Subsequent verification (2026-12-09)

The historical SC-05 disposition and package mismatch above are superseded for the newly pinned distribution by [grid sizing acceptance](grid-sizing-acceptance.md). The new evidence does not retroactively identify the original Showcase archives. Clean-build reproducibility was separately established in [package reproducibility](package-reproducibility.md).
