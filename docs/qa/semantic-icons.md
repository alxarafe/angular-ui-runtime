# Semantic icon acceptance

This procedure verifies [AUR-THEME-ICONS-001](../public/en/themes/contracts/semantic-icons.md), not a
theme redesign, completed functional-surface integration or WCAG certification.
Run all installation, compilation, browser and hash checks in ephemeral Docker.
Follow the [verification policy](verification-policy.md). A normal final acceptance
uses `./bin/check`, which includes Node tests and packaging. For an explicitly
required byte-reproducibility comparison, retain that pack inventory and perform
a second independent `./bin/pack` without changing source files, staging status,
lockfiles or toolchain inputs. That second build proves a separate guarantee.

## Acceptance mapping

| Case                      | Expected result                                                                          | Evidence                                                                          |
| ------------------------- | ---------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| A Default                 | 53 official identities resolve and have real distinct reference drawings                 | Unit catalog/completeness checks and browser catalog screenshot/paths             |
| B CSS-only                | Omitted icon map falls back individually without warnings                                | Resolver tests and browser theme switch                                           |
| C One substitution        | Only save changes; other names retain Default                                            | Facade and partial-theme browser checks                                           |
| D Partial collection      | Missing entries independently resolve in Default                                         | Unit resolution matrix and browser save/edit                                      |
| E Full collection         | All 53 entries use supplied components                                                   | Browser full-theme fixture                                                        |
| F External identifiers    | Qualified names resolve only in active/Default scope                                     | Grammar, unknown/unrelated-theme units and browser external renderers             |
| G Technologies            | Same contract supports SVG, PNG, WebP, original font, CSS and Angular content            | Installed fixture plus actual image/font requests                                 |
| H Unknown                 | Explicit failure, not a generic icon                                                     | Unit errors and negative APF bootstrap fixture                                    |
| I Incorrect configuration | Unsafe maps/keys, incompatible components and incomplete explicit Default reject         | Unit/facade negative matrices                                                     |
| J Injectors               | Snapshots, selection and failures remain independent                                     | Unit/facade siblings/children and two browser islands                             |
| K Outside shell           | Public icon consumes its injector and inherited CSS                                      | Entire icon fixture has no theme shell                                            |
| L Theme/language          | Graphical and translated-label updates preserve document/DOM/focus/caret                 | Browser session/state/save references and validation/intent counters              |
| M Accessibility           | Meaningful names, decorative exclusion and no icon keyboard stop                         | Role/name/ARIA snapshot and native Tab checks; missing/blank label/mode negatives |
| N Failures                | Bounded active/Default attempts, visible text or empty decoration, immutable diagnostics | Successive, duplicate-type, queued-retired and changed-name browser probes        |
| O CSS                     | Independent relative sizing/currentColor and forced-colors stroke                        | Real computed styles in two scopes; system-adjusted SVG color                     |
| P APF                     | Public facade/advanced providers and subpath assets work after archive installation      | Disposable testbed and registry consumer builds                                   |
| Q No functional events    | No document mutation, validation rerun, intent, focus/caret loss                         | Browser references/counters plus the unchanged historical functional suite        |

Authoritative source probes: [unit/type fixtures](../../tests/icons.test.mjs),
[browser matrix](../../tests/browser/specs/icons.spec.mjs),
[installed renderers](../../apps/testbed/src/icons.ts) and
[facade tests](../../packages/aur/tests/providers.test.mjs).

The numerical historical screenshot comparison covers five themes, two viewports
and both viewport/full-page captures (20 images) once. Its duplicate mobile-project
invocation is intentionally skipped; this is not omitted mobile coverage. The
comparison records all changed pixels and channel differences. An at-most-one
pixel/channel difference is accepted only as the historical rounding-level sample,
not permission to replace reference images or overlook a significant change.

## Artifacts and reproducibility

Generated QA evidence is excluded from all packages:

- `artifacts/icons/catalog-{desktop,mobile}.png` and corresponding name/path JSON.
- `artifacts/icons/accessibility-{desktop,mobile}.json`.
- `artifacts/icons/official-visual-comparison.json`.
- `artifacts/icons/sizes-before.json`, `sizes-after.json` and
  `reproducibility-and-size.json`.
- Browser results/traces and check/matrix logs.

The normal historical comparison uses the preserved, hash-inventoried bundle in
`tests/visual-references/official-themes/`, copied from the fixed source snapshot.
No images are generated or updated during preparation. Its original capture
metadata and pending human visual approval remain intact.

For a separately authorized fresh before comparison, archive the clean baseline into an isolated
container workspace and build its own archives and installed consumers. Preserve
its conformance metadata along with PNGs; do not build a baseline app against new
runtime archives. Do not edit an external reference repository or the reference
images. Record the baseline revision and source fingerprint.

`scripts/icon-size.mjs` measures the seven archives and actual installed registry
consumer JS (raw/gzip/Brotli). `scripts/icon-acceptance.mjs` compares two same-source
inventories, recomputes final archive SHA-256/SHA-512 SRI and records deltas against
the retained clean baseline. Invoke these inside the pinned Node container with
the task's artifacts mounted at `/artifacts`; they add no dependencies or packages.
Conformance files embed source provenance, so changes to source/status between
packs are not a valid reproducibility comparison. Bundle measurements do not prove
individual-icon tree shaking or predict arbitrary application bundle sizes.

## Limits

The drawings are original functional reference art; each final theme identity
still needs its own visual proposal/approval. Metadata validation does not certify
arbitrary renderer code, graphics or accessibility. Raster/font/CSS detection is
not universal, and renderers must cancel obsolete work on same-type context updates.
The suite covers Chromium desktop/mobile configurations and selected forced-colors
and keyboard behavior; it is not every browser/assistive technology or full WCAG.
Menus, editors, presence, forms, grids and feedback retain their current textual
presentation and contracts; their future integration remains pending.
