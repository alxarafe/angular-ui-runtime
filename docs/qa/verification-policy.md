# Verification policy and visual inputs (AUR-QA-OPTIMIZATION-001B)

## Verification without redundant execution

AGENTS.md is the working agreement. Use focused tests during development, always
inside ephemeral Docker containers. Functional/infrastructure changes requiring
complete acceptance receive one successful `./bin/check` on the final state.
That command already includes formatting, TypeScript, the Node suite, APF builds
and packaging, installed consumer/registry matrices and Chromium. Separate `test`
and `pack` entry points remain available; they are not extra completion gates.

| Work | Required decision/evidence |
| --- | --- |
| Development | Focused tests for the changed behavior and affected boundaries. |
| Final functional/infrastructure acceptance | Complete `./bin/check` for the final state. |
| Final review without changes | Inspect diff, exact snapshot, manifest, coverage, integrity and applicable limits first; retain valid existing evidence. |
| Correction | Reexecute invalidated checks. Explain which inputs changed and why retained checks remain applicable. |
| Documentation-only work | Review links/style and scope; executable examples, packaged assets or infrastructure documentation can still require builds or full acceptance. |
| Explicit byte reproducibility | Two independent clean builds with identical recorded inputs, then compare actual archive bytes. |

Do not repeat a successful complete check merely because implementation and review
are separate turns or because the same tree received a commit/merge identity.
Verify the complete source file set and contents, toolchain/lockfiles, command
results, test coverage, artifacts and external/reference inputs. A failure,
interruption, incomplete manifest, changed reference or unsupported environment
cannot be presented as complete acceptance. Do not equate missing or skipped
coverage with success. Justify exceptions and additional executions in the delivery.

This is manual evidence review, not a new cache, orchestrator, parallel runner or
automatic invalidation system. Hashes identify actual executed evidence; they do
not replace tests, builds, installations or browser comparisons. Keep independent
consumer workspaces and fresh-cache reinstall/download assertions. Do not replace
those distinct guarantees with a prepared dependency directory.

Source revision/status can be embedded in APF conformance files. Preserve the
original provenance of reused evidence; never relabel archives as a build of a
different revision. If a requirement concerns bytes built with new provenance,
perform that build. A single build copied twice is not a reproducibility check.
Historical QA documents retain the commands/results actually used at the time;
their old `test/check/pack` sequences do not override this current policy.

## Development and release CI

PRs to `dev` run branch policy validation followed by `./bin/quick-check`:
format, TypeScript, the Node suite and Angular compilation in Docker. The quick
run retains its own evidence, does not update distribution exports and never
sets `accepted: true`. Require focused checks for affected packaging, consumer,
browser or visual boundaries not covered by this command.

PRs to `main` run branch policy validation followed by complete `./bin/check`.
Neither branch repeats CI automatically on push after a protected merge. Require
up-to-date PR branches and successful required checks before merging. Updated
PRs cancel obsolete CI runs. Manual CI on `main` or `dev` offers quick or full
verification once the workflow is installed on the default branch.

The first local quick check, `20261223T115339Z-quick-check-5unksv`, completed
successfully in 31.701 seconds (Angular build: 3565 ms), as reported by the
maintainer. The maintainer reported approximately one minute in GitHub CI on the PR to dev,
with no automatic post-merge run.
Full release acceptance and independent reproducibility requirements are unchanged.

## Pre-beta incremental acceptance (historical)

Historical decision agreed on 2026-12-16, before the first beta publication.
The current CI requirements above supersede its pending-CI merge allowance. The unit of
incremental acceptance is the scoped correction; the unit of release acceptance
is the exact integrated release state.

- Before merging, review the complete diff, relevant focused Docker checks,
  execution evidence and its correspondence to the candidate source. Apply the
  documentation-only review rule where applicable. Explain any retained evidence
  after a rebase or other change; equal diff statistics alone do not prove equality.
- Full CI may remain pending at an incremental merge, subject to repository
  protection rules and separate explicit merge authorization. Do not disable CI,
  weaken its assertions or interpret pending or failed CI as acceptance.
- Inspect failed checks promptly. Correct related defects before accepting the
  affected change. For an unrelated failure, record and resolve it separately;
  independent work may continue. Investigate uncertain attribution before
  accepting affected work. Stop work that depends on a known integrity defect.
- Avoid duplicate local full checks when CI covers the same state and inputs.
  Keep failed and successful evidence traceable to their actual revisions.
- Before publication, require one successful complete check of the actual release
  state with all required package, consumer and browser evidence. Earlier focused
  checks and incremental merges cannot substitute for this gate.

This policy changes the timing of incremental merges, not the acceptance
criteria, publication authorization or evidence integrity requirements.

## Scoped Cyberpunk viewport rasterization exception

The numerical comparison continues to examine every RGBA pixel in all twenty
historical pairs. The original limit (at most one changed pixel and a maximum
channel delta of one) is unchanged for nineteen pairs and remains a valid
strict result for the twentieth. Only `desktop/cyberpunk/viewport.png` may use
`cyberpunk-desktop-viewport-rasterization-v1`, and only when its input reference
has SHA-256 `bd92d0a4a9b648ef8428d200c3263a7a490b879ca89b3349d7022f48f9b170ae`.
A different reference is compared strictly; this exception is not inherited
by a new baseline. Dimensions must match. No historical image is replaced.

GitHub runs 49130062597 and 49134776170, diagnostic run 49159337439 (both
unmodified Chromium controls), and local run 001G reproduced a stable, bounded
rasterization discrepancy. The reference and failed samples are identified by
SHA-256 in `tests/browser/specs/cyberpunk-viewport-rasterization.json`. Neither
repeated screenshots nor a single Chromium GPU flag established reproducible
cross-environment identity. The exact underlying browser cause is not proven.

The observed union contains 14,760 pixels; the highest observed channel delta
is 27 and largest aggregate absolute RGBA delta is 89,694. The map stores each
pixel's observed maximum channel delta, expanded by a one-pixel (3 × 3) maximum
filter to allow a narrow antialias boundary displacement. The compressed map is
row-major unsigned bytes (one byte per reference pixel), with decoded SHA-256
and dimensions checked before use. Its `samples` inventory describes the
observations, not new reference images. The one-pixel halo permits 26714 candidate
positions; it does not increase the changed-pixel budget.

For the exception, all of the following must hold together:

- At most 14,760 changed pixels, maximum per-channel delta 27, aggregate absolute
  RGBA delta at most 90,000 (a rounded bound, 306 above the largest observation).
- Within the map, each pixel's largest delta must not exceed its local limit.
  Outside the map, the original one-pixel/delta-one rule remains in force.
- No alpha change under the exception, no dimension change and no missing input.

The report records actual counts, maxima, aggregate delta, outside-map changes,
local violations, alpha changes, policy identity and the acceptance route. A
bounded-rasterization result is not pixel identity or human visual approval.
Regression tests exercise the strict route, reference binding, extent and delta
limits, aggregate budget and visible content/geometry changes. The exception
can admit small changes within its bounds; it does not prove that every possible
visual regression is detectable. Review meaningful visual changes independently.
Do not expand the map or the limits automatically on a failed check.

## Historical visual bundle

The original historical bundle (preserved in Git history) versioned `tests/visual-references/official-themes/`, including
`manifest.json`, all 28 retained PNGs and the ten original evidence JSON files.
Twenty PNGs are the existing numerical comparison inputs: five themes, two
viewports, viewport/full-page. The additional native-control captures and original
metadata are retained for provenance. No pixels or original metadata were edited in that initial bundle.
The local `.gitattributes` disables line-ending conversion for the entire bundle,
including its original JSON metadata.

Capture provenance in the original evidence is:

- Source commit `4f34b20bc01db38a45f76ab9dccc6621de2e28eb`, tree
  `01aa69b75baa89e0b312ef8c6dfdedb1ff528c61`.
- Legacy source fingerprint
  `cb1118634a49011774bc273ab1e98679081e47c75f7b427ecfb1290c0953ec44`.
- Playwright 1.58.2, Chromium 145.0.7632.6, Linux amd64 and the unchanged pinned
  Playwright image recorded in the bundle manifest.
- Retained input bytes cross-checked against the external input hashes of accepted
  QA-001A run `20261204T173912Z-check-utFCaj` before copying into version control.

These were historical regression samples, **not approved production theme visuals**.
Original metadata continues to say `pending human review`. Adding an inventory
does not manufacture historical evidence, recapture screenshots or grant approval.
The manifest records every retained file's size and SHA-256, source and environment.

## Previous visual bundle: ACCESSIBILITY-001D

The ACCESSIBILITY-001D versioned bundle at the same path used the 28 actual captures
and ten original evidence JSON files from the focused accessibility capture run
(started 2026-12-09T08:54:20.132Z; ten passed, no skips, failures or flaky tests).
The previous bundle remains recoverable from Git history, identified by its
manifest SHA-256 `32e10ca30ebde72f9bc84f2e260ec48e10da9e57e98cd75b235d83b52b6394fd`.

The source commit was `58d07084a8505d00aa2b8e3be62324c4200e0d16` with a modified worktree;
the captured source tree SHA-256 was
`c7ed86fdb8e0bda17df722d8188e49c9219d65f029d53adab60aa536f025dff7`. The receipt preserves the
actual source status; it does not claim a clean source revision.

All 28 image dimensions are unchanged. Thirteen captures are pixel-identical
to the previous references; fifteen differ (eleven of the twenty primary
comparison images and four native-control details). Differences correspond to
reviewed control-border contrast adjustments in Default, Alternative and
Cyberpunk, including shared separators. Vintage and High Contrast remain
pixel-identical. The five theme archive hashes in each evidence JSON match the
archives reviewed in ACCESSIBILITY-001C.

This is a reviewed regression baseline update, not approval of the final visual
design or a complete WCAG conformance claim. The original captured
`pending human review` design-approval metadata is preserved. The comparison
thresholds and required inputs remain unchanged.

## Initial candidate visual bundle: DEFAULT-REVIEW-001

The initial candidate `official-themes-default-review-001` retained 28 original
PNGs and ten original evidence JSON files from
`20261210T105423Z-check-1qWMpQ`. Its `browser-captures` phase
succeeded; the overall check failed (exit 1) at the historical comparison.
The run is not an accepted check. The candidate files were checked against
its artifact inventory before copying. The previous reference is
`official-themes-accessibility-001d` with manifest SHA-256
`2f4a17a9c07b2bee77bb3cc932fa81cfdea12509176bc128297ef3929ae51957`.

The capture source commit was `80b35c2b2de81694cbe0f3a8ff8d7987c76958ca`
with a modified worktree; the source tree SHA-256 was
`f3e8b7ea5ad92d27bfdb3168cac8c509314dff54791256f5cefcae2fe8b6f1ec`.
The new manifest retains the actual source status and pinned browser image.

All 20 primary comparisons differ from the previous reference; all ten full-page
captures change height, while the ten viewport dimensions remain unchanged.
Across the 28 PNGs, 28 differ in pixels or dimensions and 18 change dimensions.
The review concerns Default shell layout, inherited presentation and editor
geometry, not final design approval of the other themes. The original evidence
and `pending human review` metadata are preserved. No comparison assertions,
tolerances, reference admission rules or production code change in this refresh.
A new complete check of the resulting source is still required.

## Previous visual bundle: DEFAULT-REVIEW-001B

The previous reference `official-themes-default-review-001b` retained all 28 PNGs
and ten original evidence JSON files from `20261210T113546Z-check-FBhdpz`.
The capture phase passed; the check failed at the historical comparison.
The source commit is `80b35c2b2de81694cbe0f3a8ff8d7987c76958ca` with a modified worktree;
the source tree SHA-256 is
`b8a5b748cddefae90fafa51795e219536cac67a7c3dc4a5a89bd4cfe257e216f`.
The previous committed reference lineage is unchanged. The manifest also records
initial candidate `official-themes-default-review-001`, SHA-256
`12a37416e8e290ee956f2d3f3f903b07a209b885d4df7340a2b360ab34dd4808`,
which was not committed separately.

Of the 28 images, 26 are byte-identical to the initial candidate. The desktop
Default viewport differs by 16 pixels (maximum channel delta 2); the desktop
High Contrast viewport differs by eight pixels (maximum channel delta 1).
All six subsequent focused runs produced the same six PNGs as this capture,
three with the original Chromium settings and three with `--disable-gpu`.
Disabling the GPU did not alter any pixels. The underlying cause of the earlier
rasterization variant is not established; universal reproducibility is not claimed.
The ten evidence files are taken unmodified from the same complete capture run.
No production code, capture configuration, comparison thresholds or reference
admission rules change. Design approval remains `pending human review`.
A focused visual recheck followed by a complete check is required.

## Previous visual bundle: ALTERNATIVE-REVIEW-001

The reference `official-themes-alternative-review-001` replaces only four
Alternative PNGs and two original evidence JSON files from the focused APF
capture diagnostic based on `20261210T130500Z-pack-fr2Viz`. The pack succeeded,
all ten capture tests and 38 focused browser tests passed. This diagnostic is
not an accepted complete check. Its source commit is
`00fd2283908228ac85dc94d639693946e03bedac` with a modified worktree; the source tree
SHA-256 is `30d7a21671eced6fddc024e112f19c6cea084aa270359787a66737143cfc3dad`.

The preceding bundle `official-themes-default-review-001b` has manifest SHA-256
`9293f8804953fac6fed6b55fd93c539efb292cbfb5d84cc919d1a7e627e2c8b8`. All 24 PNGs of the other four
themes are byte-identical to the preceding bundle in this diagnostic. Their
32 reference files (24 PNGs and eight evidence JSON files) are retained without
modification. The manifest identifies the six refreshed paths; the previous
reference supplies provenance for every retained file.

The reviewer accepted Alternative as the dark variant of Default. The original
evidence metadata and overall `pending human review` design-approval status
are retained; this is not final aesthetic approval of every official theme.
No capture configuration, comparison thresholds or reference admission rules
change. A focused visual recheck followed by a complete check is required.

## Active visual bundle: CYBERPUNK-REVIEW-001

The active reference `official-themes-cyberpunk-review-001` replaces only eight
Cyberpunk PNGs and two original evidence JSON files from the focused APF
testbed diagnostic based on `20261210T174210Z-pack-LQ6GVT`. The pack succeeded,
all ten capture tests and 70 focused browser tests passed. This diagnostic is
not an accepted complete check. Its source commit is
`a686e48ee8e58dbc3a83eafbd6b83afdf7219ac2` with a modified worktree; the source tree
SHA-256 is `4b43c86a0199b7602cdf777e000f6273ed949c3f87c261405856d49568953463`.

The preceding bundle `official-themes-alternative-review-001` has manifest SHA-256
`c6c011835d2c8dc2ffc7d2af625875f5faa280ac674450da03e6253d67839c75`. All 20 PNGs of the other four
themes are byte-identical to the preceding bundle in this diagnostic. Their
28 reference files (20 PNGs and eight evidence JSON files) are retained without
modification. The manifest identifies the ten refreshed paths; the previous
reference supplies provenance for every retained file.

Cyberpunk design was accepted by the reviewer after the independent business
Showcase review. The references come from the APF testbed, not the Showcase.
The original evidence metadata and overall `pending human review` design-approval
status are retained. No capture configuration, comparison thresholds or reference
admission rules change. A complete check is still required.

## Preparation from a clean checkout

Run `./bin/check` normally. Its existing preparation phase copies the reference
bundle **from the execution's fixed source snapshot**, validates the receipt,
required PNGs/dimensions, file hashes and browser image, then stages it at the
existing `artifacts/icons/before/` path inside that execution. There is no dependency
on ignored local artifacts, another run, a remote artifact service or a baseline
build. Preparation does not render any images. The default origin is recorded as
`source:tests/visual-references/official-themes` with role `versioned-visual-reference`.

An explicitly selected `AUR_VISUAL_REFERENCES_DIR` is still possible. It must contain
the same complete manifest format, is recorded as an external input, and is copied
and validated. A legacy raw directory needs the reviewed inventory before it can
be used as an override. There is no silent fallback to it or to candidate images.

Missing data fails before npm installation with an actionable diagnostic naming
the bundle/required file and how to restore/select it. `preparationError` records
`VISUAL_REFERENCES_MISSING` or `VISUAL_REFERENCES_INVALID`; `accepted` stays false.
Empty inventories, empty PNGs, wrong hashes and incompatible images cannot bypass
the comparisons. Restoring versioned inputs is different from generating replacements.

The existing sequential browser phases remain unchanged: capture producers run
first at both viewports, then the remaining suite consumes those captures. All
comparisons/assertions remain; the existing tolerance of at most one pixel and one
channel unit is unchanged. No automatic reference update command is introduced.

### Baseline CI failure

The user supplied the following failure for baseline
`2a1a3b2593626136da32502fb278b8fe044a67f7`, CI execution
`20261204T201210Z-check-UMbJLg`:

```text
ENOENT: no such file or directory, stat '/visual'
verification-run.mjs:114
```

This is reported CI evidence, not a locally downloaded CI artifact. QA-001A expected
an external mount that a clean checkout did not provide. The versioned snapshot
input resolves that dependency; focused missing-input tests verify the explicit
diagnostic without rerunning the old full matrix.

## CI evidence and acceptance inspection

Full CI runs the same complete Docker entry point. Quick CI retains only the
evidence produced by its own execution. The artifact upload retains all
`artifacts/runs/`, including hidden snapshot files, original/staged references,
bundle inventory, manifest, command logs, seven APFs, distribution/install receipts,
sites, both browser JSON/HTML reports, comparison results, captures and failure
traces when present. Compatibility export receipts are also retained, without
duplicating the APF payloads. Upload occurs on success and failure for 14 days;
the artifact name includes GitHub revision and attempt. Downloaded evidence is not
an approved visual baseline and is not automatically reused in a later run.

For acceptance, inspect the run's manifest and results together. A prepared export
receipt and the mutable current alias are separate from verification acceptance;
see [execution finalization](verification-runs.md). Preserve original references
and run directories. Storage retention beyond the existing CI window, human visual
approval and any future deliberate reference revision remain separate decisions.

QA-001B validation uses a disposable clean local Git checkout of the reviewed
staged tree, with no `artifacts/` and no visual-input override. A temporary fixture
commit makes that tree a clean checkout; it is not the delivery commit. Record its
parent, tree, clean status, exact command and real timings beside the retained run.
Compare its tree with the delivery tree rather than changing its provenance.
The accepted manifest and final delivery record the actual results; no second
`test`/`pack` or independent build is needed for this task's acceptance.
