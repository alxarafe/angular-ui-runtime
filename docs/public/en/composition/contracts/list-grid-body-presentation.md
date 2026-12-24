# List body presentation (AUR-THEME-GRID-001D2)

`ThemeComponents.listGridBody` is an optional non-projecting standalone component
port, independent of `listGrid` (the projecting frame), `listQuery` and
`listPagination`. Resolution follows active theme, Default, then the neutral
`AurListGridBodyPresentation`. Default explicitly registers the same neutral
implementation. Existing themes need not register this port.

The public `ListGridBodyPresentation` receives a required `context` input of
`ListGridBodyPresentationContext`. The context contains the immutable ordered
columns and rows with effective display strings, translated captions and accessible
row labels, selection and anchor state, and effective capabilities. Keys are opaque
stable identities. Do not treat them as display labels, array indices or selectors.
The context deliberately excludes raw application values, field definitions and
page arithmetic. It does not own application data or transport.

A presentation owns its layout, native events and accessible controls. It renders
rows in the supplied logical order; it must not independently sort or filter them.
Use `request` for semantic `activate`, `select`, `range` and `step` intents. A step
carries the source keyed control and direction; ListGrid determines the next row,
range and focus before emitting the existing application events. `request` reports
admission to the runtime, not consumer acceptance or a guarantee of emission at a
boundary. Do not optimistically update selection. Use `selected(key)` to reconcile
native checkbox state after a request, including rejected edits. The runtime checks
current capability, visible key and intent shape. Observed changes in ordered view,
page identity, capability or mount retire old request callbacks; component identity
is retained across ordinary state changes. A destroyed outlet cannot admit intents.

`focus(target)` returns whether the requested logical region, row, selection control
or activation control received focus. `activeTarget()` identifies only a target
currently focused within the presentation. On structural replacement the outlet
restores that logical target when the list binding and target remain valid and focus
has not moved elsewhere. It does not promise DOM-node identity across different
presentations. Within a stable presentation, track rows by key and cells by column
ID. No theme may inspect another presentation's private DOM.

The installed-APF QA fixture supplies independent cards using only public exports.
It is not a distributed theme. The neutral semantic table remains unchanged in
purpose. Existing list events, query, pagination, additive ranges and outside-page
selection retain their functional contracts. DetailGrid, editable-cell retention,
feedback ports, virtualization, sorting engines and visual approval are separate
work. Automated tests are not a complete accessibility conformance audit.

The optional [neutral grid layout tokens](../../themes/contracts/design-tokens.md#neutral-grid-body-layout-aur-theme-grid-sizing-001)
provide inherited sizing and cell wrapping for the built-in body. Independent
body implementations remain free to choose their own representation.

## Numeric presentation

The optional `numeric` flag on projected column and cell metadata is derived from
explicit numeric or monetary formatting, not from field names or values. The neutral
body aligns these captions and values at the inline end. Other presentations may
choose their own alignment. Selection and activation remain separate channels.
