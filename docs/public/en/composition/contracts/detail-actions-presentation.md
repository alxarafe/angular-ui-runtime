# Detail grid action presentations

AUR-THEME-GRID-001E separates row and collection actions without changing the
functional `DetailGridContext` or `DetailGridChange` contracts. The existing
`detailGrid` frame, table, cell editors and row/collection feedback remain in
place. `detailRowActions` and `detailCollectionActions` resolve independently
through active theme, Default and neutral fallback. Both are optional standalone,
non-projecting components implementing `DetailActionsPresentation` through the
public runtime APF entry.

The runtime supplies the immutable `DetailActionsPresentationContext`: opaque
scope identity, localized group label, ordered actions with semantic ID,
localized visible caption, accessible name and effective enabled state, plus
`request(id)`. Row groups may expose `remove`, `move-up`, `move-down`;
collection groups may expose `add`. Absent capabilities are omitted, not inferred
from position or labels. Disabled, read-only and boundary conditions are
computed by the runtime. An empty action group has no mounted presentation.

Presentations own markup, accessible interaction and appearance, not row order,
mutation, data access, navigation or authorization. The current callback returns
true only for an admitted intention, not application acceptance. The runtime
rechecks current capabilities and translates requests through the existing
`add`, `remove` and `step` methods, including the typed collection path and stable
row key. The consumer alone applies the emitted change. Values, editors, row
feedback and document state are not supplied to the action port.

The private outlet retires callbacks when scope identity, ordered row identities,
effective action capabilities or resolved implementation changes, and on
unmount/destruction. Label-only refresh does not retire an otherwise current
callback. Implementations must capture callbacks from the originating context
and must not substitute a newer callback for a delayed intent. `focus(id)` and
`activeAction()` identify logical action targets without private DOM coupling;
restoration only occurs for surviving enabled targets of the same scope when
focus has not moved elsewhere. The neutral implementation uses native buttons
with the previous captions and accessible names.

Focused tests cover registration/fallback, immutable context and stale admission,
exact keyed intents, row ordering and boundaries, and installed-APF desktop/mobile
replacement of the two ports independently. Existing grid and feedback behavior
remains a regression requirement. The alternative action list is a private QA
consumer, not a distributed theme. [Detail body presentation](detail-grid-body-presentation.md)
retains cell and row-action views independently of these action ports. See the
[combined integration scenario (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-integration.md) and
[acceptance scope (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-presentation-acceptance.md) for combined coverage and
final evidence requirements.

The neutral buttons use `AurActionHint` with the localized short caption;
row-specific accessible names remain unchanged. Other action presentations and
consumers can import the standalone directive from the public APF entry and bind
`[aurActionHint]` to their localized label. The directive is a visual supplement,
not a replacement for accessible button text or `aria-label`. It uses inherited
visual tokens and the browser's manual popover top layer to escape grid clipping,
with native `title` as a fallback in browsers without Popover support. Hover and
keyboard focus open the hint after a short delay; Escape, activation, leaving the
trigger/hint, scrolling, resizing and destruction dismiss it. Touch hover is not
emulated. No action is executed by the hint.
