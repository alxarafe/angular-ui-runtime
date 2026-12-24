# CTR-09 — focused composition acceptance (2026-12-16)

## Scope and evidence

Contract review: PR #121. Focused installed-APF acceptance increments: PRs
#122–125. The independent consumer was then built and tested against the clean
merged runtime base `65120233950c04f35ce20d4aedcadde49473032e` (PR #125). This
is not the final beta version or complete release acceptance. The independent
consumer is separate from the repository QA testbed and Showcase; its exact
source is preserved as a [disposable documentation example](../examples/independent-consumer/).
All recorded checks used isolated Docker toolchains and desktop/mobile Chromium.

| Increment | PR | Base | Pack execution | Passing executions |
| --- | --- | --- | --- | ---: |
| 001 | #122 | `4f581156` | `20261216T100649Z-pack-Jm7FlU` | 32 |
| 002 | #123 | `3ace9627` | `20261216T143912Z-pack-H9eOSb` | 26 + 2 |
| 003A | #124 | `de895c73` | `20261216T162538Z-pack-DpsuQ4` | 82 |
| 003B | #125 | `a7b28e28` | `20261216T174034Z-pack-rosioj` | 8 |
| 004 | external | `65120233` | `20261216T190507Z-pack-816HbE` | 8 |

158 successful test executions across these scoped checks, including overlapping
regressions; not 158 unique tests and not one complete check of the final release.
002 combines 26 successful executions from the original run with two successful
selective rechecks after correcting the fixture registration route. The initial
failures in 003A (missing permission binding on the synthetic scalar renderer)
and 003B (overflow of diagnostic fixture content on mobile) were corrected in the
QA fixture; the subsequent complete scoped executions passed. No production
runtime or official-theme change was required by these acceptance increments.

## Contract coverage

| Contract scenario | Focused evidence | Remaining limits |
| --- | --- | --- |
| Automatic, mixed and manual forms | 001 and 004: controlled values, exact drafts, retained slots and navigation; 004: invalid submit blocked, exact accepted integer, slot permissions and no nested native form. | Synthetic authoritative adapter; no backend authorization or persistence claim. |
| Standalone manual fields and optional controls | 002: installed scalar/lossless and optional-control resolution, permissions and settings, with form regressions; 004: independent priority registration and controlled value/permission round trip. | Representative requests only; independent priority control is not a packaged rating widget. |
| Current parent ownership | 003A: actual automatic/manual scalar/lossless/paging intents and deferred touch, stale context/record rejection, live parent lock and valid subsequent interactions; existing host regression suite. | Scoped browser coverage, not an exhaustive enumeration of interleavings. |
| Document and row lifetimes | 003B: accepted save, replaced session, removed and same-key replaced row, retired document/row/structural actions and cell intents, unrelated current actions. | No claim of server-side authorization or transactional behavior. |
| Live theme, language and locale | 001 and 004: all five official themes, independent configuration, drafts retained across navigation; 001 also checks logical focus. | Actual Showcase and human visual/accessibility assessment remain separate. |
| Manual password | 004: native masking/required semantics, retention across official themes, explicit consumption and cancellation, no native name or diagnostic document value; earlier installed password probes remain relevant. | No production login, password-manager certification, memory erasure, declarative PASSWORD or show/hide contract. |
| Distribution | 004: all seven local APF archives, strict peer installation, 238 preserved locked dependencies, strict Angular compilation, public facade only. | Public registry installation and standalone Showcase after publication remain unverified. |

The [form quickstart](../public/en/forms/form-quickstart.md), [field configuration guide](../public/en/forms/field-configuration-guide.md)
and [manual composition guide](../public/en/composition/manual-page-composition-guide.md) describe the
public consumer path. The exact independent example files match the successful
receipt and ZIP (15 files). They are documentation inputs only; they are not an
additional permanent demo application or an alternative runtime. The example's
historical runner requires its exact source base and must run outside that
checkout. Reproduce only when needed; do not rerun accepted evidence for a
pure documentation change.

## Evidence fingerprints

The original evidence bundles remain reviewer-held execution artifacts, not
shipped packages. The SHA-256 fingerprints below identify the reviewed bytes;
checksums do not replace execution or constitute a signature. The independent
source is preserved in the example directory; full reports and logs are not
committed to the repository.

| Increment | Evidence bundle SHA-256 | Final browser results SHA-256 |
| --- | --- | --- |
| 001 | `5de4cd0fb5a06d891f14656260806cf865c882636337717c867db633a33577a8` | `2bd190a8573125c1d6486421b6b26fdb7185deb85b801bec445b91a9f2e86164` |
| 002 | `c7b7c884446d8be72fb427af20022a6ad5c665ac1387a412bd77d991271745f2` | `ce7ce281df99f1ac608fae1bef9da5f44020cb24865c2797fc07f9eceac0f5b7` |
| 003A | `0cf1d6783f80e623229b53b5da13aa47e5d5715907c24abcbbd4cc55a5855df6` | `fe9d951c90aaca0f2bf8b2fb2e8316c8b451f0caef769f28d4187c73b03d37dc` |
| 003B | `b699ca2ce998aaddf33a473fd42ae50f397ea12e3379edb94b65abad0ed2df5d` | `bcec32c2a5a858adade377b5d19945ab14f4e3bae320c917e94124883d0c8f62` |
| 004 | `f76ac64da31b4c0488a7d307a9a3fc6c670978331711d73d9d8bb1ade0f3ed5c` | `8f1befb656f1f392d41885c2f44bfd322692e7c8cab807b7fb04a2eab46d7eb2` |

## Remaining work

- Actual Showcase adoption: verify independent manual/mixed/automatic pages,
  login, simulated logout, About, settings and current document root identities.
- Review visual and accessibility behavior and outstanding transversal audit
  obligations. No full WCAG conformance is claimed.
- Complete release documentation and the real registry/distribution checks;
  verify fresh autonomous Showcase startup after packages are available.
- Complete acceptance of the exact 0.9 beta release candidate. Keep related
  open issues and contract gaps traceable until their own closure criteria hold.

See the [manual composition register](../architecture/manual-page-composition.md)
for the current dispositions of MANUAL-COMPOSITION, MANUAL-ACCEPTANCE and
SHOWCASE-MANUAL-PAGES. This report does not authorize publishing, version changes
or a new feature.
