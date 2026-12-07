# List pagination presentation (AUR-THEME-GRID-001C)

`ThemeComponents.listPagination` is an optional non-projecting component port
resolved from the active theme, Default, then `AurListPaginationPresentation`.
It is independent of `listGrid` and `listQuery`. Omission is compatible with
existing themes. The runtime validates a standalone compiled component with a
`context` input, no content slots and `focus`/`activeDirection` methods.

## Ownership

`ListGrid` retains `ListPaging`, `ListPageChange`, validation, safe integer
arithmetic, boundary rules, exact offsets and application-controlled availability.
The presentation receives a frozen context with grid identity, translated region,
summary and action labels, effective per-direction availability and a
`request(direction)` callback. It receives no transport, data source, row state
or raw paging arithmetic. Requests do not advance the grid optimistically.
`regionalCounts` and unknown-total handling remain with the grid.

The presentation owns markup, navigation semantics, native buttons, layout and
logical previous/next focus. It must not infer availability from row count or
translate labels again. Disabled actions must be inaccessible to normal activation;
the runtime also rejects synthetic and stale requests.

## Lifetimes

Equivalent paging snapshots and label-only changes retain the component and the
admission token. Changes to the paging snapshot (offset, page size, total or
application availability) or effective availability retire earlier callbacks.
Replacing the implementation, changing the grid identity, observing removal or
destroying the owner also retires callbacks. Admission refreshes current state
synchronously before emission. The final ListGrid handler still checks current
availability and locks. An admitted request returns true, not a promise of page
acceptance or loading success.

On presentation replacement, the outlet restores only the same logical direction
for the same grid when it remains enabled and focus has not moved elsewhere.
Query controls and row nodes are not owned by pagination. Focus and state need not
survive removal of the paging capability or a change of grid identity.

## Verification

Focused registry/gate tests and existing list-port tests cover ownership,
validation, lifecycle and limits. An independent installed-APF testbed theme uses
a summary above reordered navigation controls. Browser probes cover theme changes,
logical focus, node identity outside the pager, explicit events and stale callbacks.
Full distribution and composition acceptance remains part of GRID-001I.
