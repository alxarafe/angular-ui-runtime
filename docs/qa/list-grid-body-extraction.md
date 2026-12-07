# AUR-THEME-GRID-001D1: neutral body extraction

This intermediate unit moves ListGrid's existing native table to an internal
standalone `ListGridBody`. The host remains responsible for formatting, translated
labels, row order, effective capabilities, selection, the anchor and all public
intents. The body receives a frozen display model and reports keyed gestures.
Its selection getter reconciles the native checkbox with the current controlled
state after an intent, including consumer rejection.

The body owns native event handling and maps keyboard targets to `row`,
`selection` or `activation`. The runtime computes an adjacent key in the supplied
logical order and calls the body's logical `focus` method before emitting the
range. It no longer inspects siblings, tags or row DOM. Keys are compared as
opaque strings, not interpolated into selectors. Within the neutral body,
Angular retains keyed rows and cells. Query, pagination, status and DetailGrid
remain unchanged. The native table, caption, column headers, accessible action
names, scroll region and existing event semantics are retained.

There is deliberately no new public APF export or theme registration in D1.
D2 must introduce and validate the replaceable body presentation contract,
including independent resolution, mount/admission lifetime, focus restoration
and a genuinely non-tabular external presentation. D1 alone does not establish
that alternative bodies preserve logical focus or reject retired callbacks.

Focused verification: existing grid and list-port unit/browser suites, query
and pagination regressions, the immutable display-model test and a browser
probe for all three keyboard focus kinds, boundaries, reorder and opaque keys.
Full distribution and composition acceptance remains a later milestone.
