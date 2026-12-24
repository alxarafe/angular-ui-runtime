# Independent consumer acceptance for 0.9.0-beta.1

## D1 — Protocol

Use the seven archives accepted in [C5](aur-release-090-001c.md#c5--distribution-acceptance-and-reproducibility).
Verify their SHA-256 hashes against that report before installation. Preserve the archives and
record the exact public documentation revision separately from the package source revision.
Do not rebuild or substitute packages during this exercise.

### Isolation and evidence

- Use a disposable Angular 22 consumer outside the library repository, with the pinned Docker
  toolchain and a retained consumer lockfile. No host Node.js or Angular CLI is required.
- Supply only the accepted archives, public documentation, and public package exports and types.
  Do not mount runtime source, internal QA fixtures, or existing consumer implementations.
- Record installation commands, package inventory, source and lockfile hashes, toolchain,
  build and test logs, and observable results. Retain failures and any assistance provided.
- Use strict peer resolution and verify a single Angular Core and runtime installation. Do not
  use forced installation, private imports, consumer overrides of official themes, or copied
  runtime behavior to make an example pass.

### D2 — Independent Angular application

Start with a minimal application using the documented facade installation. Exercise automatic,
mixed and manual fields, bound editing, validation, exact values and submission. Demonstrate
consumer-owned action requests, rejection, correction and retry without losing drafts or stable
identities. Verify keyboard interaction, focus, read-only admission and live theme, language and
locale changes. Exercise all five official themes with the same business behavior.

### D3 — AI-guided integration

Start a separate consumer with no access to the D2 implementation or library source. Give the
assistant the public entry documentation and [AI integration guide](../public/en/getting-started/ai-integration.md),
accepted packages and a functional brief, not implementation instructions. Retain the brief,
responses, generated changes and execution evidence. Record any undocumented API assumptions,
failed commands or maintainer interventions. A corrected guide requires a fresh independent
attempt at the affected task; do not silently repair the generated consumer and count it as
an unassisted success.

### D4 — Showcase reconciliation

In the separate Showcase repository, explicitly pin the accepted archives and verify their
identity. Reconcile #92, #93 and Showcase #13 against the remaining criteria in
[the release reconciliation](aur-release-090-001b.md#remaining-release-acceptance).
Verify login, logout with dirty drafts, About, secret handling, settings, CRUD and external
specialization through public APIs. Preserve official themes unchanged and keep Custom
specialization and instance-local customization distinct. Record the exact Showcase revision.

### D5–D6 — Visual approval and closure

Record human approval of the five themes separately from automated results. Resolve the
historical High Contrast reference discrepancy (#94) by explicit acceptance of a revised
criterion or verified restoration; do not imply that a passing suite restores historical files.
Record each issue's evidence, remaining limitations and any explicitly approved deferral.
A blocking contract, documentation or integrity defect prevents acceptance of the affected
consumer. Correct it in a separately reviewed task and repeat affected checks. Package changes
require renewed distribution acceptance appropriate to the change.

D1 defines the protocol only. No independent consumer, visual approval, issue closure,
publication or Git tag is accepted or authorized by this document.

## D2A — Isolated input kit

Run `bin/consumer-kit ACCEPTED_EXPORT NEW_OUTPUT_DIRECTORY` from the maintainer checkout.
The destination must be new and outside the repository. The command selects exactly the seven
beta archives, checks their C5 hashes, exports committed public Markdown guides and contracts,
and records the documentation commit and kit inventory. It excludes historical archives,
internal QA, design drafts and existing consumer implementations. References to excluded
material in the unchanged public guides are intentionally unavailable during this exercise.
Record any resulting documentation gap rather than silently supplying internal material.
The kit is input evidence only; it does not establish consumer acceptance.

## D2B–D2E — Independent Angular consumer, executed evidence

The disposable `aur-consumer-090` repository was created outside AUR and without the
existing example implementation. Its source revision at the final functional run was
`db69ddae77e4d24c9f4a3bfc5b7b8304dc7f7d2d` (five local consumer commits,
D2B–D2E2). The README documenting reproduction was reviewed as a separate uncommitted
D2F change; the recorded test revision does not include that README. No consumer push
or remote revision has been established by this evidence.

Input is the D2A kit verified against C5, containing exactly the seven
`0.9.0-beta.1` archives. C5 package source commit:
`20eb72ad044ef66424be2b8b42a907d30a28cbc6`. Public documentation revision:
`52ca7842c51050c3c80c0cd1f23088f1a422924f`. The complete kit's
`KIT-SHA256SUMS` file has SHA-256
`bbb3f301d2c548105f555e3cc70f8ad396c1597ad2c0972edd1ca2ac618be410`;
the consumer-side copy of the seven-package checksum file has SHA-256
`aa537997c9ff5d6a6f2a0b10249cacee4837ef69b6c70421f3af4b8ebfa8de84`.
The archived package checksums match the C5 table, and the maintainer's kit
verification reported all package and exported-document checks as OK.

The retained consumer evidence archive
`AUR-RELEASE-090-001D2F-evidence.tar.gz` has SHA-256
`3be9c9bfd28a41907837244f66333ef6a079cfa45480f05b29e229216029f8f0`.
It contains `evidence/check.log`, `evidence/browser.log`, `evidence/dependencies.json`,
`evidence/source.sha256`, the Playwright result metadata, both lockfiles and the
seven-package checksum inventory; **it does not embed the seven archives or the entire
input kit**, which must be retained separately. The `source.sha256` covers the
application entry files and application lockfile, not every file in the consumer.

| Consumer evidence | Recorded result |
| --- | --- |
| Angular and runtime installation | `@angular/core` 22.2.5 and `@alxarafe/ui-runtime` 0.9.0-beta.1, one each in the dependency inventory |
| Build toolchain | Node 24.22.2; npm 11.19.1 in the build log |
| Browser toolchain | Playwright 1.58.2; Chromium, single worker |
| `package-lock.json` SHA-256 | `1f273d12329ba57189f3b3c61a3fd864052ebcab4c41eb5d57d3552b4f82dffe` |
| `browser/package-lock.json` SHA-256 | `1dc4e142c474e4a343fc0f8f78ffe88772dee6909d83043ddb74afcbdbb3e686` |
| Angular production build | Passed; 796.61 kB raw / 139.54 kB estimated transfer |
| Final browser run, 19 Dec 2026 | 12 passed, 0 failed, 16.9 seconds, exit 0 |

The browser suite covers automatic, mixed and manual composition; document edits and
validation; exact decimal submission; parameterized action lookup, rejection and retry;
stale-response suppression; and one theme-parametrized keyboard, read-only and exact-edit
scenario for each of Default, Alternative, Cyberpunk, Vintage and High Contrast. A
separate test exercises live theme, language and locale changes and retained draft and
editing identity. These are **selected behavioral scenarios**, not full visual,
accessibility or translation conformance. The manual action is a consumer-owned native
button; the other two modes use AUR's declared action presentation. Business responses
are simulated locally; no real backend or authentication was tested.

### Integration defects, interventions and residual risks

- **D2A:** the first checksum-extraction script reported `Missing or ambiguous C5 hash:
  aur`; the extraction was corrected, then the complete kit passed both checksum lists.
- **D2B:** strict npm resolution initially failed in Oxc's optional WASI branch because
  `@emnapi/core` and then `@emnapi/runtime` alpha versions conflicted with the
  `@napi-rs/wasm-runtime` peer ranges. The consumer lockfile retains scoped npm
  overrides to `2.0.0-beta.3` for both. No `--force` or legacy peer resolution was used.
  The workaround belongs to the consumer build toolchain, not AUR's package contract.
- **D2E2:** the first browser run passed 7/12; five theme cases failed at an assertion
  that expected the accepted document to be a flat object. The test was corrected to
  check the exact decimal string in `accepted.properties.credit.input`, including its
  `kind: 'value'` shape. The corrected 12/12 run is retained; no AUR code was changed.
- **Dependency audit:** the final `npm ci` log reports **4 vulnerabilities (2 moderate,
  2 critical)** among the consumer's installed dependencies, without identifying their
  packages or applicability. Triage is outstanding before making claims of a
  security-clean release; do not run an automatic forced upgrade or alter accepted
  packages silently. Angular animations also produced a deprecation warning.
- **Reproduction and scope:** the locally installed application compiled and ran; an
  independent fresh-machine replay using only the archived evidence was not performed.
  Human visual acceptance, Showcase reconciliation, the independent D3 AI attempt and
  the historical High Contrast criterion (#94) remain separate acceptance gates.

D2 functional integration is **accepted for the scenarios executed** on the exact
package/documentation/consumer revisions above. This is not authorization to publish,
close the broader release issues, or claim complete security, visual or accessibility
acceptance. There was no need to change the seven AUR archives for D2.


## D2S — Consumer toolchain security maintenance

The D2 audit finding above is historical. The initial complete audit identified two
underlying advisories: Vite (critical, GHSA-p4f5-76q4-ffq7) and semver (moderate,
GHSA-rfgr-cjwv-66j6), propagated through Angular build and CLI. The original
production-only and Playwright audits each reported zero known vulnerabilities.

The consumer upgraded Angular from 22.2.5 to 22.3.2. The first updated audit reported
zero findings, but `npm ls` rejected Chokidar 5.0.0 against Angular DevKit's optional
peer range `^6.0.0`. Regenerating the lockfile did not resolve this. The consumer
then declared Chokidar 6.0.1 as an exact development dependency, allowing Sass to
retain Chokidar 5. No additional override or relaxed peer resolution was introduced.
This is a consumer toolchain workaround, not an AUR requirement.

The maintainer reported a successful strict installation, production build and all
12 browser tests passing in 16.6 seconds. The final complete npm audit reports zero
known vulnerabilities. The seven AUR archive checks passed; no AUR package was rebuilt.

| Final consumer evidence | Recorded value |
| --- | --- |
| Consumer commit (reported) | `16c717ab7698874d825cb39a4067b1063368fbb2` |
| Application lockfile SHA-256 (reported) | `69e7a0b69d3b4e1782b2e0b0474a3676db591a95aeb2b5f16d21111ba439060c` |
| Browser lockfile SHA-256 (reported, unchanged) | `1dc4e142c474e4a343fc0f8f78ffe88772dee6909d83043ddb74afcbdbb3e686` |
| Initial complete audit SHA-256 | `3b77b803a397a12769ac3c624269d4206a82806f7bb28cb65173e6b726535dbc` |
| Initial production audit SHA-256 | `d74ff0c37ba7263b81bfbc8167571f4e6c3aabb5ae2e5c716d654cdc077062b7` |
| Playwright audit SHA-256 | `7e61a1dc06ccb26109029be9b95227c72eeca9eb1ad4f71a2292e97fbbf21251` |
| Final complete audit SHA-256 | `8518f8d939e17b63e47b14f92c48059346a99e227551240e28c5746b64aa83eb` |
| Pre-commit review patch SHA-256 | `f184cb8b3c22b8996b311b6c8c0c717af1a84e1c34bd756c987b3cc789d4c21e` |

The review patch precedes the final README correction. The final commit and lockfile
hashes are maintainer-reported; a complete final execution archive was not supplied.
Deprecation and install-script policy warnings remain maintenance considerations.
The audit is a point-in-time check of known advisories, not a security certification
or a separate audit of the AUR repository's own development toolchain.

D2S closes the identified consumer audit findings without changing the C5 distribution.
D3–D6 and publication authorization remain separate. Coordinating reference toolchain
versions across maintained repositories is a follow-up maintenance task, not a new
public AUR compatibility restriction.

## D3 — Independent consumer experiment and assisted acceptance

The independent customer application was initially developed using the public C5 kit
and a functional brief, without D2 implementation guidance. Autonomous completion
was not achieved. The initial Node 24.14.0 selection failed Angular's engine check;
24.15.0 enabled compilation. The first functional run passed two of six tests.
Four failures arose from entering canonical decimal text into localized es-ES editors;
server rejection was not reached. Integration 002 corrected the test stimuli while
retaining exact canonical expectations. No AUR runtime defect was established.

The initial audits reported 28 affected package entries overall and four in production.
The autonomous Angular upgrade encountered strict peer resolution failures, including
Oxc 0.158.0 requiring EMNAPI alpha.6 while NAPI runtime 1.2.7 accepted beta.3.
The maintainer then explicitly ended the autonomous phase and authorized assistance.
Integration 005 applied the D2-derived scoped EMNAPI core/runtime 2.0.0-beta.3
workaround only under Angular Build 22.3.2 and its Oxc WASI dependency. The runtime
alignment was based on D2, not a separately demonstrated D3 runtime conflict.
No force, legacy peer resolution or explicit Chokidar dependency was needed.
Chokidar 6.0.0 satisfies the Angular tooling and Sass retains 5.0.0.

Two successful temporary resolutions failed to consolidate the lockfile because of
filesystem permissions. The resolver was corrected to run with the host UID/GID and
`HOME=/tmp`; the existing lockfile ownership and write permissions were corrected
locally. The final resolution exited zero. The ordinary strict `npm ci` in the
subsequent check reproduced the installation from the consolidated lockfile.
The main consumer runner still uses root for browser dependency installation;
its ownership behavior remains a consumer infrastructure consideration.

### Final evidence

| Item | Result |
| --- | --- |
| Node / npm | 24.15.0 / 11.12.1 |
| Angular framework and compiler-cli | 22.3.4 |
| Angular CLI and Build | 22.3.2 |
| TypeScript / Playwright | 6.0.3 / 1.58.2 |
| Strict installation | 251 packages installed, 252 audited |
| Full and targeted dependency trees | PASS |
| Production build | PASS, 796.61 kB raw / 140.03 kB estimated transfer |
| Browser tests | 6/6 PASS, 7.8 seconds, desktop and mobile |
| Complete and production audits | Zero known vulnerabilities in both JSON reports |
| Kit checks | PASS before and after resolution, as recorded in the log |

Evidence archive: `AUR-D3-evidence-005.tar.gz`.

- Archive SHA-256: `412522618dcb9c0689dd75388075d39d111b7b3c1133e67da61fc8a6b7f3d86c`.
- Manifest SHA-256: `80b382db5c20dea1e08046436bac9f81d4364edc509531b8a76a51a7fa73bfc8`.
- Lockfile SHA-256: `08901634ed962e02f6f1a599a1697493b67d613b489a82b011ec6aa49dd5754e`.
- Recorded image digest: `node@sha256:f22d6a1f082c02f292e86929b5b0442ac2e5eaf438a5dea9b1566601c3e05940`.

The archive contains the manifests, resolver and runner, historical and final logs,
audit JSON and Playwright final status. Both manifest checksums were independently
verified against its inventory. The archive does not contain the final application
source, tests or kit bytes; source correspondence and kit integrity are therefore
not independently re-established from this archive alone. The image digest is
recorded, but the scripts still select an image tag rather than pinning that digest.

### Acceptance and documentation follow-up

D3 is accepted for the six executed scenarios **with assistance**, not as evidence
of successful autonomous integration. The scenarios cover exact drafts, theme,
locale, language and composition changes, creation, validation, rejection, retry,
reopening, keyboard interaction and restrictions. Linux dependency resolution does
not certify WASI execution. The simulated server does not establish real backend
integration, comprehensive accessibility, visual acceptance or absolute security.

Before publication, reconcile public documentation references to examples absent
from the consumer kit, provide a tested reference toolchain matrix and reproducible
consumer lockfile instructions, distinguish localized editor input from canonical
decimal values in the quickstart, and document the scoped upstream dependency
workaround and its limitations. The existing peer range is not narrowed by this
experiment. Chokidar remediation is conditional, not a universal requirement.
These are documentation follow-ups, not evidence of a required runtime change.

No C5 archive changes are required by the D3 results. D4 Showcase validation,
D5–D6 acceptance, documentation follow-up and publication authorization remain open.

## D4 — Showcase installed-distribution acceptance

The Showcase baseline was `65052f1aedd8cbf6c478b49ab136447d6477ac88`.
The accepted functional revision is `42b9592ade6b9b9f50e9348aa245ea547354e03b`,
reported clean after validation. All seven imported archive SHA-256 values match C5.
The initial import rejected public package metadata; the consumer importer and verifier
were corrected without changing the distribution. Ten importer regressions passed.
Angular framework/compiler CLI 22.3.4, Build/CLI 22.3.2 and TypeScript 6.0.3 were
selected. Strict resolution reproduced the D3 EMNAPI conflict; the same scoped
workaround was applied. A subsequent installed-tree check reproduced the D2 Chokidar
conflict; explicit development dependency 6.0.1 resolved it while Sass retained 5.0.0.
Strict npm ci and npm ls --all then passed. No WASI execution claim is made.

Evidence archive `AUR-RELEASE-090-001D4-evidence.tar.gz` SHA-256:
`c3786dde36900976462eb11a80f96b42c50a15573041cc82b278db7975edb13c`.
The archive contains both audit JSON reports, check and publication logs, manifest,
lock and inventory. The verified lock and inventory SHA-256 values respectively are:

- `3ae2ad9f30728f568bec5084f13b5daba058b4e10c7b7f2aa3fcc1298d67c1e1`
- `d79844b27c2d728dee007f80d19b5e9fff2950aa9459f758b23a9eff332bd974`

The check reports APF INSTALL PASS, one Angular 22.3.4, 58 unit tests and 184
browser tests (92 desktop, 92 mobile), all passed. Build completed in 3.654 seconds;
initial transfer estimate was 183.81 kB. Both npm audit reports contain zero
vulnerabilities. Publication audit passed (168 tracked files, 16 gallery images,
Apache-2.0, dependency isolation and no matching credential/private-path patterns).
The archive does not contain the source tree, actual APF archives or browser traces;
revision and clean status are maintainer-reported. Pattern scans and registry audits
are not absolute security guarantees.

### Issue reconciliation

- AUR #92: installed APF form and keyed row actions, exact parameters, rejection,
  stale replies, list/multiple selection and related navigation are evidenced by
  order-business-actions, order-list-actions and unit tests. Record creation and
  draft retention are exercised in both browser projects. D2/D3 supplement this
  evidence. Transport and authoritative authorization remain application/backend
  responsibilities; the Showcase uses simulated responses.
- AUR #93: login, access-acceptance, settings-composition, form-presentations and
  editor-presentations evidence manual consumer composition and session isolation.
  D2/D3 supplement mixed/manual and generated composition evidence. Explicit About,
  password autocomplete/masking and secret handling assertions must be reconciled
  with prior focused evidence before issue closure; a full accessibility audit is
  not implied by keyboard and accessible-reference tests.
- Showcase #13: official definitions registered by reference, standard BOOLEAN,
  Custom specialization, scoped grid styling, settings and independent language/
  locale policy are covered by unit and browser tests. The seven accepted C5
  archives replace the earlier alpha pin. Standalone registry startup remains a
  post-publication verification; human visual approval remains D5.

D4 functional acceptance is recorded without requiring a C5 rebuild. Issue closure
requires explicit reconciliation of remaining criteria; D5, D6, D3 documentation
follow-up and publication authorization remain separate.

## D5B2H — Navigation correction evidence

The D5 runtime baseline is `24ba6b088151ece7735dca7cb38dfbf955df6b50`.
The following focused results were reported by the maintainer on 2026-12-20.
The cumulative review patches reconstruct cleanly in sequence from that baseline.
Run identifiers identify the reported executions; this record does not contain
or independently verify their manifests, traces or source inventories.

| Scope                                      | Run identifier                         | Result               |
| ------------------------------------------ | -------------------------------------- | -------------------- |
| AAA-G09 nested Escape                      | `20261220T110444Z-browser-test-GZkhcD` | 54 passed, 2 skipped |
| AAA-G08 external containers                | `20261220T130003Z-browser-test-RnasqT` | 70 passed, 2 skipped |
| AAA-G08 remount and nested policies        | `20261220T131020Z-browser-test-FhjHX0` | 3 passed             |
| Vintage primary dismissal reproduction     | `20261220T132244Z-browser-test-2UGXUw` | 3 failed as expected |
| Vintage primary dismissal correction       | `20261220T134238Z-browser-test-dh9mcQ` | 3 passed             |
| Vintage navigation regression              | `20261220T134729Z-browser-test-cfe0tp` | 79 passed, 5 skipped |
| Empty outlet and localization reproduction | `20261220T191947Z-browser-test-obP3lY` | 2 failed as expected |
| Empty outlet and localization regression   | `20261220T200034Z-browser-test-lc5ptm` | 89 passed, 5 skipped |
| Navigation activation after remount        | `20261220T201729Z-browser-test-7GOASq` | 4 passed             |
| Cyberpunk focus geometry reproduction      | `20261220T203838Z-browser-test-e4spO5` | 2 failed as expected |
| Cyberpunk terminal focus correction        | `20261220T210636Z-browser-test-0YBsPv` | 2 passed             |
| Combined navigation regression             | `20261220T211043Z-browser-test-lnOzj7` | 97 passed, 5 skipped |

The final focused regression supersedes the earlier navigation regression counts;
they are not additive. The five skips restrict permanent desktop and Vintage
primary dropdown scenarios to the desktop project. The intermediate compilation
and locator failures were corrected before the final regression. No additional
navigation-only execution is required for this report-only change.

### Contract and acceptance boundaries

- AAA-G09 restores nested branch focus on Escape. AAA-G08 adds external transient
  container coordination with consumer-owned open state and physical DOM ancestry;
  portal ownership is not implied. Remount notification tests do not establish
  absence of all retained memory references.
- Vintage presentation defaults and focus-exit dismissal are documented in the
  public interaction contract and Spanish guide. Directed dismissal evidence is
  for the primary desktop menu; secondary and account locations require explicit
  review. Visual selection versus expansion remains a human acceptance criterion.
- Empty standalone navigation outlets omit their presentation and recover it when
  items return. This is not a general typed-menu empty-state policy. Remount does
  not guarantee preservation of internal presentation state. Localization and
  action/link activation after remount are covered by focused browser tests.
- Cyberpunk uses a theme-owned geometric focus indicator with a conventional
  forced-colors fallback. Automated style and focus assertions do not establish
  visual approval or accessibility conformance.

D5B focused navigation acceptance is favorable, not final release acceptance.
The runtime and theme changes invalidate reuse of C5 archives as the final release
candidate. Renew the distribution and verify affected installed-package consumers,
including the external AAA-G08 and AAA-G09 cases. Preserve historical D2–D4 results
as evidence for their original revisions. Complete the release-wide checks and
source/evidence reconciliation at the authorized milestone. High Contrast disabled
control legibility (D5C), login/settings review (D5D), human visual acceptance and
consumer revalidation (D5E) remain open. No publication is authorized by this record.

## D5E1 — Disabled actions and login/settings correction evidence

The maintainer reported the following directed results on 2026-12-21. These
are reported results, not independently verified run manifests.

| Scope                                                         | Run identifier                         | Result               |
| ------------------------------------------------------------- | -------------------------------------- | -------------------- |
| Disabled action reproduction with corrected alpha calculation | `20261221T095434Z-browser-test-CxgMcx` | 6 failed as expected |
| High Contrast correction                                      | `20261221T100722Z-browser-test-ZWsK4o` | 6 passed             |
| Common action regression                                      | `20261221T101037Z-browser-test-u71XQa` | 8 passed             |
| Forced colors and aria-disabled presentation                  | `20261221T101906Z-browser-test-xl1ouo` | 4 passed             |
| Showcase pre-authentication theme selection                   | Not supplied                           | 6 passed             |
| Showcase theme policy terminology                             | Not supplied                           | 40 passed            |
| Showcase login viewport layout                                | Not supplied                           | 8 passed             |

The initial contrast checks omitted foreground alpha and produced false
positives. The corrected calculation measured approximately 1.63:1 on black.
High Contrast now preserves disabled action legibility at the common role
boundary. The directed tests use a 4.5:1 project acceptance threshold; this
is not a claim of WCAG conformance for inactive controls. Forced colors are
emulated, and aria-disabled presentation does not establish activation blocking.
The eight-test regression includes the six corrected cases; the counts are
not additive. Four subsequent cases extend the directed coverage.

Showcase uses public theme selection and consumer-owned policy before login,
clarifies the policy simulation label, and adjusts its own login layout. No
new runtime capability is required for these consumer changes. Password draft
preservation across theme changes and visual background/centering acceptance
are not established by the reported checks.

D5C and D5D directed acceptance is favorable. The final clean source revisions,
release-wide verification, independent archive reproduction, installed consumer
revalidation and human visual approval remain pending. Issue #94 remains open.
The previous C5 archives are historical evidence only. No push, merge, tag or
publication is authorized by this record.

## D5E2B — Focused configuration-change regression

Three terminal manifests report success and exit code zero on 2026-12-21:

| Scope | Run identifier | Result |
| --- | --- | --- |
| Focused verification infrastructure | `20261221T173455Z-test-WF84Vo` | PASS |
| Six independent menus, both viewport projects | `20261221T173512Z-browser-test-Ix0pBb` | PASS |
| Menu localization, mobile | `20261221T173638Z-browser-test-vVPfiQ` | PASS |

All three record baseline commit `4f6bf81228fcc66c866bb365a782841dd12b5795`
and the same dirty source inventory, with changes limited to the focused runner
and three test files. Snapshot SHA-256:
`305facec265d7db692b5ef4e85b9fa33fcf307684f72f0ed1e9f302c072fabe5`.
The manifests were reviewed; actual snapshot files, logs and browser result bytes
were not supplied with this evidence. Test counts are not independently established.

The menu test isolates programmatic theme selection from outside pointer and
focus dismissal and retains expansion assertions. The localization test adds
assertions after opening and before changing language; it does not change runtime
behavior. Its passing focused run does not establish the cause of the earlier
failure or exclude intermittent behavior. No runtime or theme correction is
justified by these results alone.

The focused runner admits both suites; only the selected browser scenarios were
executed in this task. Full-suite stability, final source correspondence,
release-wide acceptance and renewed distribution acceptance remain pending.
None of these manifests sets `accepted: true`. No publication is authorized.

## D5E3B — Distribution authority selection

The existing two-argument consumer-kit invocation retains the historical C5
behavior. An explicit third argument, `final`, selects the committed report
`docs/qa/aur-release-090-final-distribution.md` instead. The report must contain
exactly one SHA-256 table entry per expected package, using the C5 table format.
Do not create that report until the actual final distribution evidence has been
reviewed and accepted. Record the build source commit, source inventory, run
identifiers, reproducibility evidence and seven archive hashes in that report.
The report commit may differ from the build source commit; do not rebuild the
accepted archives merely to embed the later evidence commit.

Missing committed reports, missing or ambiguous hashes and mismatched archive
bytes prevent kit creation. The final kit records its authority path alongside
its documentation commit. The historical C5 report and default kit behavior
remain unchanged. This mechanism does not itself accept a distribution or
authorize publication.

## D5E3C1 — Theme transition synchronization

The clean global check at commit `25df06aa341625c36c9cc465d5d60ec6c16cc856`
failed with exit code 1. The maintainer reported 842 passed, 2 failed and 6
skipped browser tests. Both failures were mobile scenarios: menu localization
in High Contrast and terminal keyboard focus indicators in Cyberpunk.

The initial synchronization correction incorrectly required a visible summary
in Cyberpunk even when the panel was already open. The maintainer reported
failures in both viewport projects. The revised test requires a visible summary
only when opening a closed panel. The tests now wait for the selected theme
and observable presentation state; the Cyberpunk focus test explicitly checks
compact mobile presentation and the desktop hidden toggle. Real clicks and
functional assertions are retained.

| Scope | Run identifier | Result |
| --- | --- | --- |
| Global check | `20261221T191037Z-check-nNVzje` | FAIL |
| Menu localization | `20261221T200812Z-browser-test-xoCVC2` | PASS |
| Cyberpunk terminal focus | `20261221T201619Z-browser-test-HRnuqa` | PASS |
| Formatting | `20261221T201741Z-format-check-yJkFBI` | PASS |

The four terminal manifests were reviewed. The three successful runs record
exit code zero and the same source inventory SHA-256:
`7886b9035869d547442371aecf6302078d08676b41433eed9892a3e1b42ac38b`.
Their file inventories differ from the failed clean check only in
`tests/browser/specs/i18n-components.spec.mjs` and
`tests/browser/specs/menu-popup-review.spec.mjs`. Actual snapshot, log and
browser result bytes were not included in this evidence bundle. The reported
browser counts are not independently verified from these manifests.

Focused acceptance is favorable. The original intermittent failure did not
recur in the reported corrected localization run; this does not establish
that all runtime races are excluded. None of the four manifests records
`accepted: true`. D5E3C2 requires a new clean global check after consolidation.
Final distribution acceptance, independent reproduction, consumer revalidation
and human visual approval remain pending. No publication is authorized.

## D5E3C2 / D5E3D — Global acceptance and reproducibility

The clean global check `20261221T202822Z-check-8PTSKI` completed with exit zero and
`accepted: true`. The maintainer reported 844 passed and six skipped browser
tests. Independent pack runs `20261221T205150Z-pack-pgDyLd` and
`20261221T205249Z-pack-69N2X2` completed successfully on the same clean source.
All seven candidate archive identities match across the three runs.

The [final distribution authority](aur-release-090-final-distribution.md)
records the exact build provenance, run identifiers and SHA-256 values for
consumer kit creation. Retain the accepted archives without rebuilding after
this documentation change. Installed consumer revalidation and human visual
approval remain pending. No publication is authorized.
