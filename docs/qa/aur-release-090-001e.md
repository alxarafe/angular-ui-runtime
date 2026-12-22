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

## E2B — Facade implementation and directed packaging evidence

Run `20261222T100035Z-pack-4VnPK8` completed successfully (exit 0,
`accepted: false`) on base commit `7312f728042e41e8a72157361a95e40d049cd7ad`
with the facade implementation changes present in the frozen source snapshot.
The source inventory SHA-256 is
`84013502ec0bf331f8a58309dd93077101d17c27d171876cfa16c2f346f3f35e`.
Node 24.22.2 and npm 11.19.1 were used.

Both APF facades built successfully. The minimal facade passed seven provider
tests and the standard facade passed eight, including shared public identities.
All eight archive SHA-256 and SHA-512 SRI values were independently checked
against the distribution inventory. Both facade manifests expose their intended
CSS subpaths and exact internal dependency versions. Independent consumer CSS
resolution and installation closure remain pending.

Comparison with the previous seven-package consumer kit confirmed that the
runtime archive is byte-identical. For each of the five theme archives, the
only differing extracted file is `package/conformance.json`. No theme
implementation or runtime implementation changes are present in this task.

This directed pack run does not establish full acceptance or independent clean
build reproducibility. General inventory, verification and consumer kit tooling
remain to be reconciled in E3.

## E3A — Distribution inventory verification

Focused run `20261222T101213Z-test-AJl6j6` completed with 34 passing tests,
no failures or skips, exit 0 and `accepted: false`. The base commit was
`8ae14cd4a1fdd6965085a4b6edfe2c49de85121f`, with the seven inventory-related
changes present in the frozen source snapshot. The source inventory SHA-256 is
`e49108407edd9198422894b19970294e2fb15d4d077e0591389848366eadccab`.
All 823 source file hashes and both command log hashes were independently
verified. The run used Node 24.22.2 and npm 11.19.1.

The current distribution inventory is derived from shared package metadata.
The acceptance verifier checks expected package identities, exact versions and
archive names, uniqueness, completeness, SHA-256 and SHA-512 SRI. Focused
tests cover invalid identities, missing or duplicate entries and tampering.
The historical icon acceptance comparison retains its original seven-package
scope. This run does not establish archive reproducibility or full release
acceptance. Consumer installation and kit reconciliation remain pending.

## E3B — Consumer kits and independent installations

The consumer kit supports an explicit `facades` authority for eight packages,
while retaining the historical `c5` and `final` authorities. The kit test
completed successfully as reported by the maintainer; its log is not included
in this evidence bundle. The new authority document remains pending final
acceptance.

Run `20261222T102138Z-distribution-check-B9vEoP` failed because the verification
launcher selected only seven archives, omitting `aur-minimal`. The launcher
now derives its distribution inputs from shared package metadata. Run
`20261222T102518Z-distribution-check-dL0RD4` completed successfully (exit 0,
`accepted: false`) using eight archives from the E2B export. The seven common
input SHA-256 values match across both runs. Both runs' command log hashes
were independently verified.

The successful registry matrix verifies standard and minimal dependency
closures, minimal with an external CSS theme, direct theme installations,
external themes with the standard facade, and runtime-only consumption.
It also reports successful actual downloads and fresh-cache npm ci.
The browser distribution suite and full acceptance remain pending; this
standalone run does not establish visual behavior or archive reproducibility.
## E4 — Public documentation reconciliation

The English and Spanish entry points, AI guide, distribution and version contracts, facade and theme package documentation now describe the eight-package distribution. The runtime archive stages a dedicated package README rather than the repository landing page. CI, candidate version, Angular and license badges identify the repository workflow and declared metadata, not npm publication or visual acceptance. The remote badge responses and final consumer kit remain to be verified. The kit includes committed public guides and contracts; historical examples and QA material remain repository-only. Final archive acceptance and independent consumer qualification remain pending.

## E5 and E6 — Final acceptance and reproducibility

The full check `20261222T110756Z-check-f8CN3O` passed on clean source commit
`44eab6dadac2a046e9b9312e7849690a49738c96`, with 844 passing and six skipped
browser tests. Independent pack runs `20261222T113442Z-pack-5cAZ4t` and
`20261222T113542Z-pack-eTMhA5` reproduced all eight archives. The authoritative
archive identities and verification scope are recorded in
[Eight-package distribution authority](aur-release-090-facades-distribution.md).
Earlier pending acceptance statements describe their respective historical runs.

## E7 — Installed consumer qualification

The final consumer kit uses the `facades` authority and the accepted check export,
with documentation commit `5d58ed756e84cf4b3d3e02765d7f40a943cee0b3`.
The kit review reported successful verification of 79 checksum entries and all
eight package archives. Remote badge responses have not been verified.

The maintainer reported the following consumer results and clean local commits:

| Consumer | Commit | Functional result | npm audit / production |
| --- | --- | --- | --- |
| D2 independent | `1e589a8fa5c0fad506acb860e232951735445631` | 22 passed | 0 / 0 |
| D3 assisted | `489550f70edaf7aa9b913f64171be083b6e851d4` | 6 passed | 0 / 0 |
| Showcase | `0928b2274e73dc1fa87e58c3e4d2fbc2762a31e3` | 192 passed cumulatively | 0 / 0 |

D2 passed 12 consumer tests and ten external navigation tests. Assisted D3
passed six desktop and mobile tests. Showcase initially passed 190 browser
tests and failed two because a diagnostic assertion still expected seven
packages. Only that assertion was corrected. Both affected tests then passed
against the existing build in a directed desktop/mobile run. The cumulative
result is not a single clean full-suite run. Showcase also passed its publication
audit (168 tracked files, 16 gallery images, dependency isolation and license
metadata checks, and no detected credential or private-file patterns). The audit
is a bounded pattern scan, not a guarantee of absence of secrets.

These consumer results are maintainer-reported evidence, not an independent
re-execution by the reviewer. No new runtime or theme implementation change
was required. The autonomous OpenCode evaluation is recorded below. Human visual approval
of the official release remains pending. No push, merge, tag or npm publication is authorized.

## E7C2 — Autonomous consumer evaluation (Auria)

The independent OpenCode consumer used the distributed packages and documentation
without maintainer implementation assistance. Its reported matrix contains 30 PASS,
zero FAIL, one BLOCKED (static server SPA fallback) and two NOT TESTED criteria
(full accessibility audit and real authenticated backend). It reported 17 unit
passes, strict Docker installation, production build with a 993.90 kB budget
warning, zero audit vulnerabilities and passing browser suites. These are reported
execution results, not independently rerun tests. The snapshot contains source,
lockfile, scripts and reports; original execution logs were not supplied.

Human review of six settings screenshots confirms structural theme switching and
an independent Aurora presentation. Visual integration is not fully accepted:
Alternative and Cyberpunk show nearly white text on white panels; High Contrast
shows yellow text on white panels. Vintage retains consumer-specific styling.
Auria's `.panel` uses `var(--aur-surface, #fff)` without the documented palette
fallback. This explains the observed surface mismatch; a corrected rendering has
not been tested. No runtime defect is established by this observation.

The beta evaluation objective is satisfied, not production certification. Preserve
Auria unchanged as evaluation evidence. Clarify optional tokens, discard and
explicit browser protection in public documentation. Defer a possible simpler
public effective-presentation access mechanism to development after publication;
no API or implementation change is authorized by this record. L4B and ARP
integration will inform subsequent betas and stable 1.0 acceptance.


## E8 — Publication readiness and human visual acceptance

The controlled publication procedure was committed as `59d50a6`. The maintainer
reported successful formatting (`20261222T154006Z-format-check-VkpVRd`) and
12 passing focused tests, with no failures or skips
(`20261222T154019Z-test-2AO4ya`). The authenticated read-only check subsequently
completed successfully against all eight accepted archives; all eight versions
were reported missing. No package was published. Actual publication permissions,
2FA interaction and public registry verification remain untested.

On 2026-12-22 the maintainer reviewed Showcase on the eight-package consumer
branch, with the launcher confirming pinned APF files, lock integrity and clean
upstream source. The maintainer accepted all five official themes for the first
public beta:

| Theme | Human acceptance |
| --- | --- |
| Default | Accepted with known observation |
| Alternative | Accepted |
| Cyberpunk | Accepted with known observation |
| Vintage HAL NR/1 | Accepted |
| High Contrast | Accepted |

This is maintainer-reported visual acceptance, not independent reviewer execution,
a comprehensive accessibility audit or exhaustive mobile coverage.

### Known limitation — AUR-DETAIL-GRID-001

In the Showcase client form, newly added address rows exhibit misaligned clear
buttons in Default and Cyberpunk. Existing rows were reported unaffected. The
Cyberpunk screenshot also shows UUID-bearing labels and repeated validation
messages at different presentation levels. Their cause, intended semantics and
ownership (runtime, presentation or consumer configuration) remain to be investigated.
The effect of completing the new row with valid values was not reported. Other
themes have not been specifically qualified for this reproduction.

Treat this as a non-blocking visual observation for the first public beta, with
investigation and correction proposed for `0.9.0-beta.2`. This identifier is a
local tracking reference, not a confirmed remote issue. Future correction must
preserve stable row identity, accessible labels and validation semantics, and
qualify new and existing rows across the official themes on desktop and mobile.
No implementation change is authorized by this record.

The E-phase technical and human visual acceptance gates are satisfied for the
accepted archive identities, subject to the recorded limitations. Release readiness
is not publication completion or authorization. Push, pull request, merge, npm
publication, tagging and GitHub release remain separate actions requiring explicit
authorization. Public archive download verification and fresh registry installation
remain pending. L4B and ARP integration remain inputs to subsequent beta and stable
acceptance. Do not rebuild the accepted archives for these documentation changes.

## E9 — Public npm distribution acceptance (2026-12-22)

**PASS — public distribution of the first beta.** The accepted build remains
`44eab6dadac2a046e9b9312e7849690a49738c96`. PR #131 merged the release candidate
into main at `20e246e`. Publication used the accepted archives without rebuilding.

The maintainer reported 14 passing focused publication tests, without failures
or skips (`20261222T163000Z-test-Vsy6nj`), for the staged-publication correction
committed as `8aad3ea`. The authenticated final check reported all eight packages
present with matching registry integrity and beta tags.

An independent anonymous Docker run downloaded all eight exact versions from
`https://registry.npmjs.org/` using a fresh cache and verified all eight SHA-256
hashes against the accepted kit. The maintainer supplied the complete terminal
output ending in `Public archive verification: PASS`. Both `latest` and `beta`
resolved to `0.9.0-beta.1` for every package at the time of verification.

Two separate disposable Docker consumers installed only the requested facade
from the public registry, using exact versions, strict peer resolution and
ignored lifecycle scripts. Neither used local archives or npm credentials.

| Public installation | AUR packages | Total installed | npm ci | Production audit |
| --- | ---: | ---: | --- | --- |
| `@alxarafe/aur@0.9.0-beta.1` | 8 | 11 | PASS | 0 vulnerabilities |
| `@alxarafe/aur-minimal@0.9.0-beta.1` | 3 | 6 | PASS | 0 vulnerabilities |

Both lockfiles passed checks for exact AUR versions, expected package closure,
public registry URLs and SHA-512 integrity fields. Both resolved Angular Core
22.3.4, RxJS 7.8.2 and tslib 2.9.1. Angular Compiler and Zone.js were absent as
optional peers. These are maintainer-reported execution results, not reviewer
reruns or new functional application tests. Audit results are point-in-time.

The public archive and installation gates are satisfied. This is beta acceptance,
not production certification. The known detail-grid and autonomous consumer
limitations remain unchanged. Git tagging, GitHub Release, development branch
creation, remote CI confirmation and temporary credential cleanup are not
established by this record. See `npm-publication.md` for staging incidents and
follow-up limitations.
