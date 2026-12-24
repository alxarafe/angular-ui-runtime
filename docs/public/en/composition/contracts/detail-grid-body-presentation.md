# Detail grid body presentation

AUR-THEME-GRID-001F2 adds the optional `ThemeComponents.detailGridBody`
port independently of the collection frame, row actions and collection actions.
Resolution is active theme, Default, then the neutral table. It accepts a
standalone component with a `context` input, `focusRegion()` and `activeRegion()`;
it has no projection slots. Use `AurDetailGridPlacement` for every provided
placement, including the row feedback/actions placement. A body can use native
HTML tables, cards or another accessible structure without reading field values.

`DetailGridBodyContext` contains immutable collection/row/column presentation
metadata and opaque runtime-issued placement objects. Use `row.key` and
`cell.columnId` for keyed iteration; do not reconstruct, retain for later use,
clone or move placement objects between different body mounts. Each provided
placement must be mounted exactly once; fabricated, foreign, retired or
duplicate placements are rejected. The presentation must preserve supplied
row/column order, make each field and its feedback accessible, preserve the
region's supplied label and described-by reference, and implement logical
region focus. The neutral body is still a semantic table. The APF QA fixture
exercises an independent card body, not a distributed theme.

The runtime retains the cell and row-action/feedback embedded views when the
body implementation changes. It owns the original templates and current
contexts, typed collection and cell identities, exact drafts, editing and
structural intent admission, validation messages and action lifetimes. No
editor factory, document model or business data is delegated to the body.
The retained native focused node is restored only if focus has not moved
elsewhere; text selection is preserved. The region has a logical focus port
because its native node is replaced. Collection actions remain outside the body.

In an unchanged body implementation, use stable keyed anchors and update their
placement inputs; conditionally destroying and recreating an anchor is not a
retained transfer. A body must not omit/offscreen-virtualize supplied placements,
and does not own lazy mounting, editing or sorting policy. Placement completeness
is checked after rendering; this is not certification of arbitrary external
component behavior, accessibility or performance.

GRID-001G resolves collection reveal through `focusRegion()` and row/cell reveal
through the runtime-owned fragment identity and registered field outlet. The
registration travels with the retained embedded view; it is released on actual
view destruction, not structural transfer. Row reveal tries current columns in
runtime order, skipping disabled or unfocusable targets. Unknown or removed paths
return false. The field outlet owns focus of its own editor, including a lossless
draft next to a disabled primary chooser. Successful reveal scrolls the actual
focused control into view even if it already had focus. No body-specific DOM
selectors or theme-provided cell focus callbacks are required. GRID-001H covers
combined external presentation in the [installed-APF scenario (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-integration.md).
Final evidence is governed by the [acceptance scope (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-presentation-acceptance.md).

The optional [neutral grid layout tokens](../../themes/contracts/design-tokens.md#neutral-grid-body-layout-aur-theme-grid-sizing-001)
provide inherited sizing and cell wrapping for the built-in body. Independent
body implementations remain free to choose their own representation.

## Compact table presentation

Optional `numeric` column metadata reflects numeric artifacts or explicit numeric
formatting, without exposing field definitions or raw values. The neutral table
aligns those headings at the inline end and uses the browser-native horizontal
scrollbar. It retains its focusable region and all keyed placements.
