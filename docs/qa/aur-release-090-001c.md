# AUR 0.9 distribution preparation

## C1 — Source metadata audit

The proposed first public release is `0.9.0-beta.1`, using the npm `beta` tag.
Version and publication changes require separate authorization. This audit uses the B4 source
snapshot with the four reviewed B4–B7 documentation patches applied. It is not a new build or
verification of the merged Git revision.

| Package | Current version | Proposed version |
| --- | --- | --- |
| `@alxarafe/ui-runtime` | `0.3.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-default` | `0.1.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-alternative` | `0.1.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-cyberpunk` | `0.1.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-vintage` | `0.1.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-high-contrast` | `0.1.0-alpha.3` | `0.9.0-beta.1` |
| `@alxarafe/aur` | `0.1.0-alpha.1` | `0.9.0-beta.1` |

All seven source manifests are private and declare Apache-2.0, Angular Core `^22.0.0` as a peer
and tslib `^2.8.1` as an ordinary dependency. Preserve these dependency boundaries. The runtime
has no theme dependency. Default peers on the runtime; optional themes peer on both runtime and
Default. The facade has exact ordinary dependencies on runtime and Default. No local or sibling
optional-theme dependency occurs in these seven manifests. Publish runtime first, Default second,
then the facade and optional themes in either order. The workspace and test fixtures remain private.

### C2 — Coordinated version changes

Update the seven manifests, workspace version, both root lockfile version fields, runtime public
`UI_RUNTIME_VERSION`, five theme manifests and all exact internal dependency edges. Preserve locked
external dependency resolutions and integrity values. Update `tests/package-versioning.test.mjs`,
which currently requires an alpha runtime and a fixed alpha facade version. Retain the independent
versioning contract and exact compatibility checks; coordinated beta numbering is a release choice,
not a permanent requirement that every package share a version.

### C3 — Publication metadata and guards

The existing pack scripts explicitly require private artifacts. Review `scripts/pack.mjs`,
`scripts/theme-package.mjs`, `scripts/aur-package.mjs`, `scripts/distribution-compatibility.mjs`,
`scripts/package-compatibility.mjs`, `scripts/icon-acceptance.mjs`, `scripts/testbed.mjs` and the
package/boundary tests before changing publication metadata. Replace obsolete private assertions
with explicit release metadata checks, not blanket removal of safeguards. Keep private fixtures
private. Review generated conformance distribution wording. Set explicit public access and beta
publication policy only for the seven distribution packages; build and check must never publish.

APF configurations already declare README, LICENSE and NOTICE assets; themes also declare CSS,
manifest, conformance and provenance assets. The facade declares CSS. Existing pack checks inspect
exports, declarations and ESM and exclude development files. Verify actual beta archives, license
contents, metadata, exports and dependency resolution rather than treating source declarations as
proof. Review repository metadata consistently across packages.

### C4–C5 — Documentation and distribution acceptance

Update current installation instructions, package READMEs, public contracts, AI guidance and
examples; preserve historical version references as historical evidence. Do not advertise npm
availability before publication. Review current version references using a repository-wide search.
Verify actual archives, strict peer resolution, isolated consumers, Angular compatibility and
reproducibility under the existing Docker workflow. Keep the final acceptance gates in
[the release reconciliation](aur-release-090-001b.md) open until satisfied.

Registry scope ownership, existing version availability, credentials and publication authorization
have not been checked by this source audit. No package was built, uploaded or published. No source,
version, dependency, lockfile or test change is authorized by this report.

## C2 — Beta candidate metadata

The seven package manifests, workspace, root lockfile metadata, runtime version export and five
theme manifests now identify `0.9.0-beta.1`. Internal dependency edges remain exact. The version
tests accept alpha and beta prereleases without requiring permanent lockstep numbering. All
publication protections remain in place. Historical evidence and external dependency resolutions
are unchanged. Current installation documentation is scheduled for C4; this candidate is not
published or accepted. Focused Docker validation is required before committing C2.

## C3 — Public beta metadata

The seven distribution manifests declare public access, the beta tag and the npm public registry.
The workspace and QA fixtures remain private. Package and installed-consumer checks now require
explicit beta metadata instead of private distribution metadata. Theme conformance wording and
the distribution inventory reflect candidate status. Repository metadata identifies each package
source directory. No dependency or version changes are included.

This removes npm's private-package publication barrier for the seven packages. Metadata is not
an authorization mechanism: an operator with credentials could publish them manually. No publish
command is added to build, pack, check or CI. Publication remains a separately authorized step
using accepted archives, after registry ownership, availability and integrity checks. Current
installation documentation and package README wording are updated in C4. Actual APF metadata
and installed-consumer acceptance remain pending C5 and D.

## C4 — Consumer documentation

Current installation guides, package READMEs and distribution contracts identify the
coordinated beta candidate. Registry instructions are conditional on confirmed publication;
local archive installation remains available before publication. Historical QA and alpha
provenance are retained. Final archive and independent consumer acceptance remain pending.

## C5 — Distribution acceptance and reproducibility

The initial full check `20261219T174834Z-check-1NNXKr` failed because installed-consumer
validation applied public beta metadata requirements to private external theme fixtures.
C5-fix01 restricts those requirements to the original seven distribution packages and retains
explicit privacy checks for fixtures. The focused distribution run
`20261219T180416Z-distribution-check-0qFgHX` passed the A–L matrix (exit 0).

The clean source commit `20eb72ad044ef66424be2b8b42a907d30a28cbc6` passed the full check
`20261219T180959Z-check-MW9MDN` (accepted: true, exit 0), including 789 browser tests passed
and one skipped. The independent pack run `20261219T183507Z-pack-FqUCFh` succeeded (exit 0).
Its manifest is not a full acceptance record (accepted: false).

Both manifests identify the same clean commit, identical 799-file source inventory and pinned
Node image. The source inventory SHA-256 is
`30365d0d7ed380e231199f60979e7af4468a6155f2eb9d9f4cb37bb87fc77e81`.
Direct comparison of the seven actual beta archives confirms byte reproducibility (7/7).
The earlier pack run `20261219T175902Z-pack-mXZfjV` is not the reproducibility pair because
its Git provenance differs, despite matching source content.

| Package                            | SHA-256 of both archives                                           |
| ---------------------------------- | ------------------------------------------------------------------ |
| `@alxarafe/aur`                    | `79486c63b281009215ea3551b1691d4091699f7c8249fbaea06ebff2363c3037` |
| `@alxarafe/ui-runtime`             | `c29c2194adf26a73f6c4fdedf245ccb9c4c0110ea25e5d519d748fedcd189d15` |
| `@alxarafe/ui-theme-default`       | `35078e8d9ca193378f2963afe3c481622c6f2f9158c6c2901d30f6cf997c1e34` |
| `@alxarafe/ui-theme-alternative`   | `92081644f9e6dd267486ae831df5007f8b28c8d55472c3918294ac08f4484c8f` |
| `@alxarafe/ui-theme-cyberpunk`     | `f64645f57082c2767357e12690197bf0dede4af5f4b825dd85128eaeef3fb075` |
| `@alxarafe/ui-theme-vintage`       | `2904a7f3f2a34d15f445ee66d0b6c77b15f36aa27f4ec6cfa5b82998bd2c9944` |
| `@alxarafe/ui-theme-high-contrast` | `270a37f02372860aad2ecbef399d7fcce84f1a909601dd5e4dd91f33ac446d44` |

C5 accepts the distribution evidence for this exact source snapshot, not a future merge or
rebuild. Independent consumer and AI acceptance, human visual approval where pending, and
registry authorization remain separate gates. No publication or Git tag is authorized.
