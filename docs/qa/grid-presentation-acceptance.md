# Grid presentation acceptance (AUR-THEME-GRID-001I)

This scope covers the six independent grid presentation ports implemented in
AUR-THEME-GRID-001, not a new grid engine or a visual redesign. Acceptance of a
particular source snapshot requires a successful full verification run; this
page records the scope and evidence requirements, not an executed result.

| Port | Specialized contract | Neutral presentation |
| --- | --- | --- |
| `listQuery` | [Query](../public/en/composition/contracts/list-query-presentation.md) | Retained query controls and Apply |
| `listGridBody` | [List body](../public/en/composition/contracts/list-grid-body-presentation.md) | Semantic table |
| `listPagination` | [Pagination](../public/en/composition/contracts/list-pagination-presentation.md) | Previous/Next and status |
| `detailGridBody` | [Detail body](../public/en/composition/contracts/detail-grid-body-presentation.md) | Semantic table with retained placements |
| `detailRowActions` | [Detail actions](../public/en/composition/contracts/detail-actions-presentation.md) | Native row action buttons |
| `detailCollectionActions` | [Detail actions](../public/en/composition/contracts/detail-actions-presentation.md) | Native Add button |

Each port is independently optional; active theme, Default and neutral resolution
remain separate from the projecting grid frames and fourteen mandatory artifacts.
The Default package registers the neutral implementations; external themes may
replace any subset. Private outlets, gates and fragment owners are not consumer
APIs. The public APF runtime entry and the facade remain the supported import
boundaries. The QA external components are not distributed theme packages.

The existing functional [grid contract](../public/en/composition/contracts/grid-composition.md) remains
in force: application-owned query/page policy and values, exact scalar/draft
semantics, stable keys, typed paths, controlled events, effective permissions,
localized labels/feedback and no optimistic application updates. Detail placement
retains real field and row-action views across supported body changes. Focus is
logical for replaced surfaces and native for retained editors when appropriate;
reveal uses retained identities rather than body markup. A theme must preserve
all capabilities it replaces, including accessible names and keyboard interaction.

## Acceptance coverage

- Retention prototype and production fragments: `grid-retention`,
  `detail-grid-fragments` and `detail-grid-body-presentation` browser specs;
  transfer, destruction, key reuse, exact drafts, cursor and focus.
- Independent ports: `list-query-presentation`, `list-pagination-presentation`,
  `list-grid-body-presentation` and `detail-actions-presentation` specs, together
  with the corresponding Node suites for admission, resolution and callback
  lifetime. The `detail-grid-cell-focus` Node suite and `detail-grid-reveal`
  browser spec verify logical typed-path reveal.
- Combined ports: [grid integration](grid-integration.md) exercises all six
  overrides together in installed APF, including partial fallback, independent
  controlled events, optional controls, language changes and document feedback.
- Regression: existing grid, list ports, editor, form, FormSlot, feedback,
  registry and distribution checks remain part of the complete verification.

Run `./bin/check` once on the final reviewed source state, following the
[verification policy](verification-policy.md). The run must include formatting,
TypeScript, Node tests, the seven APF archives (runtime, facade and five themes),
installed consumer and registry matrices, and Chromium desktop/mobile with
versioned visual references. Inspect the successful accepted manifest, source
snapshot and command results, package distribution receipt, browser reports and
capture/comparison evidence together. Preserve actual source provenance and any
reported intentional skips; a missing or failed check is not acceptance.
Independent byte-for-byte reproduction would require separate authorization and
independent builds; it is not asserted by this functional acceptance.

## Deliberate limits

No query engine, transport, remote/cross-page selection, virtualization, column
visibility/configuration, drag-and-drop, resize, spreadsheet editing, hierarchy,
new business actions or consumer changes are introduced. Feedback summary
presentation, complete external theme conformance, official visual redesign,
accessibility certification and publication remain separate tasks. No package
version, dependency, lockfile or visual reference is changed for this milestone.
