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
assistant the public entry documentation and [AI integration guide](../ai-integration.md),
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
