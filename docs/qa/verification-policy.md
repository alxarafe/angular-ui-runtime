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

## Historical visual bundle

The repository versions `tests/visual-references/official-themes/`, including
`manifest.json`, all 28 retained PNGs and the ten original evidence JSON files.
Twenty PNGs are the existing numerical comparison inputs: five themes, two
viewports, viewport/full-page. The additional native-control captures and original
metadata are retained for provenance. No pixels or original metadata were edited.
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

These are historical regression samples, **not approved production theme visuals**.
Original metadata continues to say `pending human review`. Adding an inventory
does not manufacture historical evidence, recapture screenshots or grant approval.
The manifest records every retained file's size and SHA-256, source and environment.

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

CI runs the same complete Docker entry point. Its artifact upload retains all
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
