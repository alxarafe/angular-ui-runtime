# Isolated verification executions (AUR-QA-OPTIMIZATION-001A)

## Focused unit suites (AUR-QA-FOCUSED-001)

Use `./bin/test` without arguments for the existing complete unit suite. To run
only named Node suites during development, pass one or more exact file stems:

```bash
./bin/test form
./bin/test form-slots form-actions-presentation
./bin/test verification-run verification-launcher verification-focused
```

A stem identifies `tests/<stem>.test.mjs` in the fixed source snapshot. Missing,
invalid or duplicate stems fail preparation; wildcards, paths and Node options
are not accepted. The launcher passes the selection as separate arguments, and
preparation records `parameters.testScope` (`all` or `focused`), `testSuites` and,
for a valid focused selection, `testFiles`. The focused command recompiles the
existing Angular test project, then runs exactly those files. Dependency installation,
Docker isolation and the complete source snapshot remain unchanged. No argument
changes `./bin/check`, and `test` runs never set `accepted: true`.

Select all suites relevant to changed behavior and affected shared boundaries;
file selection is explicit, not dependency inference. The full `check` remains
necessary at the authorized final acceptance milestone.

## Execution contract, version 1

Every `bin/run` task creates a unique `artifacts/runs/<UTC>-<task>-<random>/`
directory. Existing wrappers, image digests, dependency locks and test assertions
remain authoritative. There is no automatic result reuse, persistent dependency
cache, new image, parallel execution or publication step.

The directory contains:

- `manifest.json`: schema version 1, run/task identity, Git provenance, snapshot
  inventory, environment, parameters, command results, durations and evidence hashes.
- `source/`: the fixed source snapshot, including scripts, browser configuration,
  lockfiles, tracked files and nonignored untracked regular files. Tracked deletions
  remain deletions. Git internals and generated artifacts are excluded.
- `external/`: separately identified, copied external inputs and their hashes.
- `artifacts/`: this execution's APFs, sites, reports, captures and other outputs.
- `logs/`: command stdout/stderr. Commands record exact top-level argument arrays,
  working directories, environment versions, exit codes/signals and elapsed time.
  Nested npm/build commands remain visible in those logs and in the snapshotted scripts.

Snapshot hashing occurs **after copying**, over sorted relative paths, modes, sizes
and SHA-256 values. The recorded Git revision/status describes capture provenance;
it is not a claim that a dirty working tree was a Git commit. Capture is a file-copy
interval, not a transaction locking the live repository. All subsequent containers
use that same snapshot, mounted read-only, including the browser runner. They copy
it into disposable writable workspaces; no later phase rereads live source files.
Source/external integrity is checked before/after commands and at finalization.
Symlink source/evidence entries are rejected; external inputs are dereferenced and
copied into regular evidence files.

Each command records its declared artifact inputs and changed/generated files.
Declared inputs are a conservative input inventory, not a system-call access trace.
Final output and log inventories contain hashes of real bytes. These hashes never
stand in for command execution or successful assertions. Between-command artifact
changes, changed external inputs, modified logs and final output changes reject
successful finalization. Hashes are integrity/provenance checks, not signatures or
protection against a malicious actor rewriting the whole evidence directory.

## Status and atomic finalization

The launcher creates an `incomplete`, nonaccepted bootstrap marker before starting
Docker. Manifest updates use a temporary file followed by rename on the same
filesystem. A reader sees either the previous complete JSON document or the new one.

Terminal outcomes are:

| Status | Meaning |
| --- | --- |
| `success` | All required commands completed successfully and integrity checks passed. |
| `failure` | A command, integrity check, required result check or compatibility export failed. |
| `interrupted` | A handled INT/TERM or recorded command interruption ended the execution. |
| `incomplete` | Execution did not reach all required successful commands, or could not finalize. |

`accepted: true` is reserved for a successful **complete `check`**, requiring both
Chromium result sets and matching archive hashes for the complete distribution inventory. `test`, `pack`,
formatting and preview never claim full acceptance. An `endedAt` also closes a
finalized incomplete execution; commands are not resumed into it. Missing/truncated
JSON, a bootstrap marker or a run without terminal evidence is never acceptance.

INT/TERM stops only this invocation's named container. The command runner forwards
the signal to its own process group, including nested tools. SIGKILL, daemon/host
loss or a failed finalization container can leave incomplete evidence. No automatic
recovery converts that state to success. Partial artifacts are retained for diagnosis.
Preview normally ends as interrupted when stopped; it is not acceptance.

Validation is committed before compatibility export activation. The terminal
manifest's `export.status: 'prepared'` records verified export bytes and their
directory; it does not claim that the mutable `exports/current` alias selects it.
That pointer is activated last, only after rereading the producer's persisted
successful terminal manifest. A failed terminal write cannot publish an incomplete
producer. A handled activation failure rolls back aliases and records failure.
Manifest rename and compatibility pointer rename are separate filesystem commits,
not a multi-file transaction: hard loss after validation commits can leave a valid
successful run with a prepared but unselected export. Inspect the pointer/export
receipt to establish activation. No automatic retry or acceptance is inferred from
an orphan prepared export. Cancellation remains active during the finalization
container; it cannot undo verification evidence already committed before the signal.

## Reference inputs and visual evidence

`check` uses the versioned historical bundle in
`tests/visual-references/official-themes/`. Preparation copies it from the fixed
source snapshot into `external/icons/before/` and the run's `artifacts/icons/before/`.
Its manifest records capture provenance and hashes; validation requires every
declared file and all 20 real comparison PNGs, correct dimensions and the pinned
browser image. The execution records role `versioned-visual-reference`, the
snapshot-relative origin and bundle receipt. No ignored artifact directory or
network download supplies the default references. See [policy and provenance](verification-policy.md).

An explicit `AUR_VISUAL_REFERENCES_DIR` override remains available for an external
bundle in the same manifest format. It is printed, copied, validated and recorded
as `external-visual-reference`; there is no fallback to another directory. Missing
or invalid inputs produce `VISUAL_REFERENCES_MISSING`/`VISUAL_REFERENCES_INVALID`
and a persisted `preparationError` before dependency installation. Comparisons are
never skipped. No references are regenerated, repaired, replaced or approved by
preparation. Hashes identify supplied bytes, not human visual approval.

Chromium first runs `optional-themes.spec.mjs` in both existing viewport projects,
then the remaining suite in both projects. Every existing test runs once, with
unchanged assertions and the existing intentional duplicate-comparison skip.
`results-captures.json`/`report-captures/` and `results.json`/`report/` are separate;
the visual comparator therefore consumes captures from its own execution.

## APF export and consumer compatibility

Internal scripts keep `/artifacts` and their existing archive names. The launcher
mounts only the current execution's artifact directory there. `pack`, `check` and
other successful package-producing tasks retain normal root-level archive lookup:

```text
artifacts/<exact-package-name-version>.tgz
  -> exports/current/<exact-package-name-version>.tgz
```

Completed exports are copied into `artifacts/exports/<run-id>/`. An atomically
replaced `exports/current` pointer selects a complete export directory. Each
`export.json` entry retains its producer run and hash. Partial theme exports retain
other files from the preceding export with their original producer identities;
this composite export is **not** a combined acceptance result. Imported package
inputs are not relabelled as generated outputs. Existing regular root exports are
preserved under `exports/legacy-<run-id>/` before their aliases are installed.
Failed/interrupted/incomplete runs never export packages.

`aur-showcase` can keep its existing exact-filename and SHA-256 checks and its
default mount of this repository's `artifacts/`. It is not modified or executed.
Consumers needing a permanently fixed export can select an immutable export
directory through their existing `AUR_ARTIFACTS_DIR`. Consumers should not read a
multi-file bundle across a concurrent switch of the compatibility alias. This task
adds no parallel execution; future concurrent export coordination is separate work.

Standalone `theme-pack`, `theme-default` and `distribution-check` require package
inputs. By default they select the current completed compatibility export, resolve
its physical directory once and print that choice. Alternatively, explicitly set
`AUR_INPUT_ARTIFACTS_DIR` to an archive directory (including a legacy export or a
previous run's `artifacts/`). Required exact archives are copied and hashed as
external inputs before execution; unrelated artifacts/reports are never inherited.
This consumes package bytes, not previous successful test results. No other task
implicitly imports prior APFs. A missing selected export reports an error.

`format` also formats a disposable copy of the snapshot. It records changed bytes
under `artifacts/formatted/` and `format-changes.json`, checks that live target files
still match their captured inputs, then applies those changes to the repository.
It is the sole intentional source-writing task; its input snapshot stays unchanged.
Do not edit the same target files concurrently with formatting.

## Review, CI and remaining limits

Use the execution path printed by the command, not legacy shared testbed paths.
CI uploads `artifacts/runs/` and compatibility export receipts on success or failure,
including hidden files, retaining snapshots, reference inputs, logs, APFs,
distribution evidence and both browser reports for the existing 14-day period.
Missing references remain visible failures/incomplete evidence, not green CI.
Previous execution directories and existing historical evidence are never cleaned
by a subsequent task. Storage growth requires an explicit future retention policy.

Follow AGENTS.md and the [verification policy](verification-policy.md): focused
tests during development and one applicable complete `./bin/check` of the final
state. It includes Node tests and packaging; no redundant `test`/`pack` is required.
Review valid existing evidence before repeating checks. Reproducibility still requires
two independent builds with identical recorded inputs/provenance. Neither a copied
archive nor two manifests from one build constitutes that check. No automatic
evidence reuse, visual approval, publication, cross-browser certification or
functional AUR change is introduced.

Regression coverage: `tests/verification-run.test.mjs` exercises independent runs,
fixed source/external copies, tampering, command failures, cancellation, incomplete
results, false acceptance prevention and retained legacy/current exports in Docker.
Final review additionally reproduced a terminal-write EACCES that previously
published an incomplete producer, and a dangling symlink silently omitted from the
snapshot. Regression cases cover both corrections and the persisted-producer gate.
`tests/verification-launcher.test.mjs` models cancellation during a long finalizer
using deterministic command stand-ins inside Docker, without a nested daemon.
The original late-cancellation failure is retained in
`artifacts/reviews/qa-001a-1a9a1d0/late-cancel-before.log`.

## Focused browser execution (AUR-QA-BROWSER-001)

```bash
./bin/browser-test menu-popup-review --project=mobile --grep "legacy opt-ins"
```

The qualified suites are `menu-popup-review`, `common-actions`,
`menu-presentations`, `vintage-typed-menus`, `menus` and `i18n-components`.
They run without input captures
from other suites. The launcher accepts an exact
suite stem, optional `--project=desktop` or `--project=mobile`, and optional
`--grep` followed by a Playwright expression. Other options and suites are rejected
until their capture dependencies are qualified. The run builds fresh APF packages
and the existing testbed from its frozen snapshot, then executes the selected
browser cases in the pinned browser container. It retains reports and package
integrity evidence without updating package export aliases or setting `accepted`.
Explicit compatibility exports of focused browser runs are rejected. Interrupted
runs retain available evidence without acceptance or export.
Full `check` remains unchanged and required for final acceptance.
