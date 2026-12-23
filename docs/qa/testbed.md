# Browser QA testbed foundation (AUR-QA-001)

`apps/testbed/` is a permanent repository-local Angular 22 QA fixture. It is private,
non-distributed and backend-independent. It imports only `@alxarafe/ui-runtime`
public exports from the generated, installed APF archive. It does not implement
planned 1.0 features or replace consumer integration tests.

## Reproduce the checks

From the repository root, with Docker Engine and Bash:

```sh
./bin/check
```

This includes the Node suite and APF packaging. Use focused Docker tests during
development; follow the [verification policy](verification-policy.md) before
repeating acceptance. Historical command/result lists below remain historical.
Visual references are versioned in `tests/visual-references/official-themes/` and
validated/copied from the execution's fixed snapshot, including on clean CI.

No host Node, npm, Angular CLI or Playwright installation is needed. All npm installs,
builds, servers and browsers run in ephemeral containers as the host user's UID/GID.
No named volumes or repository node_modules are created. The first run downloads
images and dependencies. Browser execution is fixed to Linux amd64, including on
hosts that need Docker's amd64 emulation; captures on other architectures are not
interchangeable visual references.

`./bin/check` first runs the existing immutable Node 24.22.2/npm 11.19.1 image for
library install, strict checks, unit/type contracts, production APF build, package
verification and the independent disposable Angular consumer. Its lock-regression
checks remain mandatory and unchanged. `scripts/testbed.mjs` then copies only the
QA app into a temporary workspace, runs its independent `npm ci`, installs the same
actual `.tgz` with lockfile resolution enabled and verifies locked dependency
preservation and the installed package's real path. Angular compiles that installed
package into a standalone production build. No library source aliases or symlinks
are used. Static build output is copied to `artifacts/testbed/site/`.

A second container copies only `tests/browser/`, installs its lockfile with `npm ci`
and serves the compiled static site on container-local loopback. Playwright is
exactly `1.58.2`; the matching official image is:

```text
mcr.microsoft.com/playwright:v1.58.2-noble@sha256:65cefd09a5e943921ecd3a6e5414c603db2eb161e9eb48f2e2ccc63486dc7dc0
```

This digest pins Linux amd64 browser binaries and system libraries/fonts, including
Chromium revision 1208. The image contains Node 24.13.0/npm 11.6.2 for the browser
runner; Angular builds stay on the original Node image. No browser download or
unpinned npx command runs during validation. The matching package/image version
follows [Playwright's official Docker guidance](https://playwright.dev/docs/docker).
Only Chromium is exercised; bundled Firefox and WebKit are not tested.

`./bin/check` is the authoritative entry point: its shell workflow runs both
containers and fails if either phase fails. The internal root `npm run check`
prepares the site but is not a substitute for that Docker entry point.

## Scenarios and evidence limits

The two theme identities `default` and `qa-alternative` are **synthetic fixtures**.
They are not production default/alternative themes and do not establish
visual acceptance of external applications or the five AUR themes in the
1.0 contract. There is one installed ThemeRegistry/ThemeService/ThemeResolver,
provided by `provideThemeRuntime`; testbed outlets only instantiate resolved
components and bind public input/output names.

The default registers all 14 existing artifact keys. A generic field probe fills
all 11 renderer slots to test registration, not to claim 11 semantic widgets exist.
Browser scenarios exercise a string-backed exact decimal input, BOOLEAN checkbox,
disabled/read-only controls, shell, navigation and panel. The alternative overrides
panel and decimal renderer; shell, navigation and other fields use default fallback.
Fixture-owned signals preserve emitted string/boolean values during replacement;
this is not the future document editing engine.

Three original smoke scenarios run at each viewport (six tests): initialization/registration
and default bindings; override switching plus unknown-ID fallback and retained
emitted values; keyboard activation/focus and responsive layout reachability.
Console errors, uncaught page errors, failed requests and HTTP errors fail every
test. Playwright disposes each page/context and closes its web server when the
suite ends; Docker removes the container.

Two independent-composition scenarios (`?scenario=composition`, four more
cases) use the public structural ports in the
[composition contract](../public/en/themes/contracts/theme-composition-v1.md). They check projection
identity, named-region relocation/catch-all, structural and panel-only replacement,
CSS-only retention, navigation updates/intent, native links and retained-node focus.
The focus regression checks panel-only and simultaneous shell/panel replacement,
no duplicate focus calls, application focus selected during mounting, and destroyed
views without logical-focus mapping.
Components/data are synthetic. Candidate full-page captures are in
`artifacts/testbed/composition/{desktop,mobile}/port-{default,alternate}.png`.

Viewports are exactly 1280×800 and 390×844 at deviceScaleFactor 1. Mobile uses Chromium
mobile/touch emulation, not a physical device. Locale en-GB, timezone UTC, light
scheme, reduced motion, system fonts from the pinned image and fixed fixture data
avoid external fonts/network data and timing-dependent content. Screenshots disable
animations. Tests check PNG dimensions, horizontal overflow and viewport reachability;
they do not prove absence of every visual/accessibility defect.

## Artifacts

Every successful complete run writes outside the package:

- `artifacts/testbed/build-evidence.json`: archive SHA-256, app lockfile SHA-256,
  installed package path, version, Node version and preserved dependency count.
- `artifacts/testbed/results.json` and `report/index.html`: browser results and HTML
  report; failed tests retain traces and failure captures under `test-results/`.
- `artifacts/testbed/browser-desktop.json` and `browser-mobile.json`: actual Chromium
  version and viewport metadata, explicitly marking visual approval as false.
- `artifacts/testbed/screenshots/{desktop,mobile}-{default,alternative}.png`: exact
  viewport captures (four images). `*-full.png` companions show below-fold content.
- `artifacts/testbed/site/`: the compiled static QA app, for inspection only.

The paths above are relative to the execution's artifact root:
`artifacts/runs/<run-id>/artifacts/`. Subsequent runs use independent directories;
pair images with the same run's manifest/results/build metadata. The capture-producer
phase additionally writes `results-captures.json` and `report-captures/`. CI retains
the complete execution evidence for 14 days, named by commit and run attempt,
including failure reports when available. See the [execution contract](verification-runs.md)
for fixed snapshots, final status and external reference inputs. `artifacts/` is ignored by
git. Package verification rejects app, test, script, screenshot and artifact paths,
development dependencies and browser-tool dependencies in the published manifest.
Both the QA app and browser runner have private manifests and independent lockfiles.

## Human visual inspection (no automatic baseline approval)

1. Run `./bin/check` and confirm the complete applicable Chromium suite and earlier phases passed.
   Preserve the revision, tarball digest, image digest, actual browser version,
   results and screenshots together. Passing assertions alone are insufficient.
2. Open all four viewport captures at 100% size and their full-page companions.
   Review text legibility, focus, labels, spacing, borders, contrast, overflow,
   overlap, clipping and the visibly identified synthetic theme states. Scrollable
   below-fold content must remain reachable; it is not automatically a defect.
3. Inspect the live fixture using the Docker-only command:

   ```sh
   ./bin/testbed
   ```

   This rebuilds/reinstalls the actual package and serves the production build at
   `http://127.0.0.1:4173` until Ctrl+C. Only this explicit preview publishes a port,
   bound to host loopback. The container and dependencies disappear on exit.
   Use browser viewport tools at both sizes, Tab/Shift+Tab/Enter, text input,
   checkbox changes and theme/fallback buttons. A local browser is only a manual
   inspection client; the reproducible automated run uses container Chromium.
   Open `/?scenario=composition` to inspect independent ports, relocated tools,
   catch-all projection and state/focus retention at both sizes.
4. Record findings with reviewer identity, date, revision, browser/environment,
   image paths, defects and rationale. Initial status is **pending human review**.
   This task creates candidate captures, not approved baselines and no screenshot
   equality acceptance test. No review is automatically inferred from green tests.
5. Approval/version-controlled baselines need an explicit reviewed follow-up with
   documented scope. Never update references or weaken assertions merely to pass.
   Synthetic-fixture approval still cannot approve production reference themes.

## Remaining coverage

The `/default-theme/` fixture also registers four actual optional APF packages.
Ten further cases cover five themes at both viewports; see
[optional-theme evidence, differences and retained-node focus](optional-theme-extraction.md).
Captures/provenance are in `artifacts/testbed/optional-themes/`. These are candidate
references, not automatically approved visuals or completed 1.0 acceptance.

The original separately built `/default-theme/` slice added two Chromium cases
for the default package's mappings, representative native edits, projection,
fallback and control reachability, isolated from the synthetic fixture stylesheet.
See [original extraction evidence](default-theme-extraction.md); the optional-theme
follow-up above extends this page without approving any reference-theme visuals.

Installed-browser evidence below covers the implemented field/document validation,
forms, grids and document-state scenarios. Complete editors, backend/consumer parity,
hidden-tab error reveal, submission/save/discard/navigation engine, domain adapters,
optimistic concurrency, cross-browser/device coverage, a complete accessibility audit
and approved visual regression baselines remain absent. The
[acceptance matrix](../contracts/ui-runtime-v1-acceptance.md) records only this
foundation's verified evidence; the 1.0 release gate remains open.

## Neutral navigation consumer

`/default-theme/?scenario=navigation&mode=spa` is repository-only QA, compiled
against installed public runtime/theme archives. Modes `native`, `observe`, `late`
and `reject` exercise optional callbacks, ineffective late cancellation and
consumer rejection. The fixture's History API policy belongs entirely to the
consumer; no Angular Router or production route/control is added.

Six scenarios per viewport (12 additional cases, 34 total) check native document
navigation, query/fragments/external hrefs, SPA Back/Forward and Enter, modifiers,
auxiliary/context gestures, new-tab/download, labels/order/disabled/actions and
repeated five-theme switches without document, node, value or focus loss. The
external HTTP destination is supplied deterministically by Playwright; runtime
components, native events and the package engine are real. A fixture-only server
endpoint supplies a real attachment for download verification.

Inspect `artifacts/testbed/navigation/{desktop,mobile}/native-gestures.json` and
`consumer.png` with the main results and package digests. Linux Chromium tests
Meta as a modifier, not a physical macOS Cmd/browser/system-menu interaction.
Check copyable URLs, keyboard behavior and actual context-menu UX manually on
supported deployment browsers. All captures still require human approval.

## Optional-control rating probe

`/?scenario=rating` remains one internal scenario with multiple independent fields
under the same control ID. See the [optional-control contract](../public/en/themes/contracts/optional-controls.md)
for exact per-instance domains, presentation capabilities and fallback order.
Fourteen Chromium cases at the two viewports (48 total including the existing
suite) cover simultaneous scales, null/zero, nullable/nonnullable editing, pointer
and keyboard events, blocked handlers, three-star fallback, exact large integers,
retained fixture state and focus scoped to the active outlet. Captures are in
`artifacts/testbed/rating/`; human approval remains pending. No forms or document
editing engine is implemented by this QA fixture.


## Form composition technical scenario

`/default-theme/?scenario=form` consumes the installed public `FormComposition`
and `composeForm` API rather than copying placement/navigation logic into QA.
Ten form scenarios at each viewport provide twenty browser cases (68 total). They cover
absent layouts, invalid/duplicate references, exclusions and accessible fallback,
root/tab/section actions, empty/action-only containers, tab keyboard navigation,
collapse, exact application-owned values, read-only event suppression, controlled
visual state, external reveal and combined frame/field focus replacement. The five
unchanged packaged themes and an optional QA frame use the same registry/resolver.
Captures are in `artifacts/testbed/forms/`, pending human review. See the
[implemented boundaries and remaining FORM/STATE/GRID work](../public/en/forms/contracts/form-composition.md).


AUR-FORM-001-R1 adds optional-field probes to the same form scenario via “Show optional
fields”; the legacy fixture starts unchanged. Three score fields share the same
optional ID with distinct domains/presentation; large exact strings and a boolean
probe also mount through the public form host. Alt+R/Alt+D update Quality presentation/
domain, and Alt+T changes theme without first moving focus. The registered QA themes
reuse existing optional rating controls; no widget is published. Diagnostic evidence
is available only through a private QA memory hook reading public composition results;
protected IDs/paths and diagnostic codes are absent from DOM/ARIA/hidden markup.
Full-page optional captures use `artifacts/testbed/forms/*-optional.png`. Future
multiple detail collections are now exercised by the grid scenario below; STATE
remains future work.

## Grid composition technical scenario

`/default-theme/?scenario=grid` mounts public `ListGrid`, `DetailGrid` through
`FormComposition`, a neutral header and two independently identified collections.
The fixture alone applies immutable input updates; the runtime emits intents.
Alt+T cycles the five packaged themes and an optional grid frame while retaining
focus. Controls exercise empty/single/multiple lists, read-only/disabled modes and
explicit versus fallback collection placement. Columns include exact INTEGER and
DECIMAL, optional rating controls and disabled cells. No application backend or
document-state engine is included.

`tests/browser/specs/grid.spec.mjs` runs at desktop/mobile sizes and captures
`artifacts/testbed/grids/{theme}-{viewport}.png`. See the
[grid contract](../public/en/composition/contracts/grid-composition.md) for the public API, exact-value
guarantees, form integration, error hooks and pending acceptance. Captures are
review candidates; no approved release baseline is claimed.

## Document validation aggregation technical scenario

`/default-theme/?scenario=document-validation` mounts the public `FormComposition`
over one parent `DocumentState` containing a header, a nested customer object and two
independently identified detail collections. The fixture calls only the public
`validateDocument` export with a separate declarative plan and renders an
application-owned summary of aggregate state, local issues, deferred server checks
and typed field paths. It does not store validation on STATE or implement submission,
confirmation or backend error mapping.

`tests/browser/specs/document-validation.spec.mjs` runs at desktop/mobile sizes. It
starts from a clean pending document, produces an invalid nested row path and an
invalid header field outside the collection, retains the server-pattern check while
another field is invalid, adds/removes/reorders rows without changing keyed path
identity, cycles all five packaged themes plus the structural frame, and finally
restores original values to a clean but still pending document. Dirty state and
validation remain independent throughout. Captures are not an approved visual
baseline.

## Document submission and recovery

AUR-STATE-SAVE-001 adds `/default-theme/?scenario=document-save` using only installed
public APF exports. `document-save.spec.mjs` exercises the synthetic adapter's invalid
submission guard, pending checks, in-flight edit/duplicate locks, exact keyed drafts,
theme switching, validation/transport/conflict feedback, stale attempts and locked
committed/uncertain/incomplete acceptance with authoritative recovery. Desktop and
mobile cases run in the normal Docker Chromium workflow. No external application,
HTTP call, persistence, discard/route guard or visual certification is introduced.

## Integrated MVP composition

`/default-theme/?scenario=integrated` combines the installed public shell/menu ports,
a three-tab editor, retained custom content, shared document feedback/session and a
separate controlled list view. It reuses the existing private editor/list fixtures;
no permanent demo, API expansion or backend is added. See the scoped
[acceptance matrix, execution evidence and remaining MVP gaps](integrated-mvp.md).
That report distinguishes actual verification from missing/out-of-scope behavior;
it is not a release-readiness declaration.
