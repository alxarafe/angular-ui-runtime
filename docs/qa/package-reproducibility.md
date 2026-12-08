# Package reproducibility acceptance (AUR-PACKAGE-REPRO-001)

**PASS — byte reproducibility of the seven APF distribution archives for the
same source, provenance and pinned build environment.** No packaging change is
required. This is scoped evidence, not publication or full runtime acceptance.

## Evaluated inputs

- Source commit: `8fe66bbf26bda5a634b5bc766733d591837569e5` (clean Git status in both runs).
- Source inventory: 632 files; both manifest inventories match exactly.
- Source tree SHA-256: `f5887eb751757e3e9481414512935dae78f5945526b2cbd095f394a1da2a01df`.
- Toolchain lock SHA-256: `d5a01a5315497eebb706e6f46407055171bc84f1c2138299d4402eea5e4874e8`.
- Node image: `node:24.22.2-bookworm-slim@sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9`.
- Node 24.22.2, npm 11.19.1, Linux x64; all themes selected, no external inputs.
- Independent `./bin/pack` runs on 2026-12-08:
  `20261208T205936Z-pack-GTWSfi` and `20261208T210036Z-pack-MILnf3`.
  Both completed `npm ci` and `npm run pack` with exit code 0.

## Results

The supplied `AUR-REPRO-001-evidence.tar.gz` contains both run manifests,
combined console logs and complete output artifact directories. Direct byte
comparison found all seven tgz archives and all seven JSON build/distribution
records identical. All 28 artifact SHA-256 values and sizes matched their
respective manifests. The SHA-256 of the compact JSON source inventory was
recomputed and matched the declared source tree digest. Individual SHA-512/SRI
values for all 14 archive instances matched the distribution inventory.
The original source files and separate per-command logs were not supplied in
this evidence bundle; their individual hashes were not independently checked.

| Distribution package | Bytes | SHA-256 (both runs) |
| --- | ---: | --- |
| `@alxarafe/ui-runtime@0.3.0-alpha.3` | 336436 | `e2d9e4c24ee3d13cb14cc81e64531e4e5d94519c878920b1f21bd0cafe17a5b2` |
| `@alxarafe/ui-theme-default@0.1.0-alpha.3` | 26370 | `b6b423a1f577dd1eab7c62f433835575c574d0a63fe1ec91ff29996ea89c4d46` |
| `@alxarafe/ui-theme-alternative@0.1.0-alpha.3` | 10105 | `946ebc2ca328b2ffeb9b51ad39470ef6248af7a2c5cee12650537f6f8409ecca` |
| `@alxarafe/ui-theme-cyberpunk@0.1.0-alpha.3` | 11105 | `3383a25cc71567a72e2d81a8d8ce345cc860749fd4afdfe93b417fcfc8c2dc86` |
| `@alxarafe/ui-theme-vintage@0.1.0-alpha.3` | 7844 | `073afacee563a09782066174fd06e3b265089aff5ba9372da4d2bd1c502a3e51` |
| `@alxarafe/ui-theme-high-contrast@0.1.0-alpha.3` | 8695 | `8e1332bb472d564657b03a81453c28e65d589cdbea73033ff8d5a5a33958135d` |
| `@alxarafe/aur@0.1.0-alpha.1` | 7462 | `10752a151503f7e80bbbac4845d62d1c8559cf278781ab1b31e09e326a3b18ce` |

Each theme archive includes `package/conformance.json` with the exact source
commit, clean status and tree digest recorded above. The provenance records
are part of the reproducibility inputs and must not be stripped.

## Relationship to CONFORMANCE-001H

The retained H run `20261208T203404Z-check-z54Y22` used commit
`db2cf1abd224fcde615732040aef65c7af4af23f` with four uncommitted QA file
changes and source tree SHA-256
`30fe01b7f5bb96db945986adcbe8d7528326c5dbadc370a1ba9ba4ad93dce119`.
Direct comparison with the retained H archives confirms identical runtime and
facade bytes. For every official theme, the sole differing extracted archive
member is `package/conformance.json`; the only differing JSON properties are
`sourceCommit`, `sourceStatus` and `sourceTreeSha256`. All other member contents
and compared basic tar member metadata match. These changes correctly describe
different inputs, not evidence of nondeterminism. The historical Showcase
archives themselves were not supplied, so their internal differences have not
been independently verified.

## Repeating the check

From the same clean checkout, run `./bin/pack` twice without modifying tracked
files, retain the two run directories and compare the seven metadata-derived
archives using `cmp` and SHA-256. Require both commands to exit successfully,
all seven expected packages to exist in both runs, and the source/provenance,
lock and toolchain identities to match. Verify the SHA/SRI inventory against the
actual archives. Never compare two empty or incomplete package inventories.
Do not treat differences in run IDs, execution timestamps or log durations as
package nondeterminism.

This acceptance is limited to the recorded revision and Linux x64 toolchain;
it does not certify other architectures, package managers or environments.
The `pack` manifests have `accepted: false` and `status: success`
(the full verification gate is separate); this record accepts reproducibility,
not a new full `./bin/check` run. Documentation changes alter source provenance
and may therefore legitimately alter future theme archive hashes. Published
versions must not be overwritten. No publication, version bump, dependency
change or visual reference change is authorized by this record.
