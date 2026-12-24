# Interactive feedback summary presentation (AUR-THEME-FEEDBACK-001E/F)

## Optional independent port

`ThemeDefinition.components.feedbackSummary` selects a standalone,
non-projecting component with a public `context` signal input, no outputs,
and `focus(id)` and `activeAction()` methods on its prototype. Resolution is
active theme, packaged or supplied Default, then
`AurFeedbackSummaryPresentation`. Default registers and exports this neutral
implementation as `DefaultFeedbackSummaryPresentation`. Omission is valid.
Registration checks structural shape, not behavioral conformance.

## Immutable view and admission

The runtime supplies localized heading, error and deferred group labels,
count headings, empty text, ordered display items, optional first-invalid
control and busy state. Items preserve duplicates and semantic source; no
raw paths, document state, reveal callback, validation or editing authority
is exposed. Item IDs are ordinal within the current feedback snapshot, not
persistent document identities. The same snapshot retains its IDs across
language changes. Root items and items without a reveal port are text only.
The first-invalid control is present only with errors and a reveal port;
without an error path it is disabled. Deferred items can be revealed
individually but do not participate in first-invalid navigation.

`request(id)` returns true only for an admitted, forwarded request; it says
nothing about successful navigation or actual focus. The per-summary gate
refreshes effective state at invocation, rejects unknown and unavailable
IDs, busy state, stale feedback/reveal snapshots, retired implementations
and destroyed owners. Translated labels alone do not retire actions. Input
arrays and entries retain their existing readonly contract. Integrating hosts
must refresh admission on state changes, including busy transitions, and
retire the gate on destruction. The existing summary remains responsible for
canonical typed paths, deduplication, asynchronous navigation and actual focus.

## Accessibility and integration

The runtime owns the outer region, accessible name, busy attribute, explicit
return focus and single status announcement. The presentation owns visible
headings, groups, messages and native action controls. It must not duplicate
status live regions, infer raw path labels, suppress feedback or execute
navigation itself. Busy actions remain focusable with aria-disabled as in the
original summary, while requests are rejected by the runtime. Logical focus
methods identify actual focused controls by current action ID and return true
only on actual focus. IDs may be used for focus restoration only within the
same feedback/reveal snapshot; do not steal independently moved focus.

`FeedbackSummary` connects the port through a private outlet, retaining its
public inputs and methods. It continues to work without a configured theme
registry through the neutral representation. The host refreshes admission on
both busy transitions, including operations that settle before a render.
The outer region and status node survive presentation replacement. The
neutral presentation owns the panel border and padding; the status region remains
outside the replaceable interactive subtree. Unit G delegates its passive contents
to `feedbackMessages` with scope `summary-status`, keeping the single runtime-owned
atomic status region and its lifetime. On a replacement during navigation, logical
focus restoration is deferred until the operation settles, and only occurs
for the same snapshot if focus has not moved independently. Successful reveal
wins. Translation and same-type theme refresh preserve the mounted component.

Unit F exercises external installed-APF presentation, actual typed navigation,
logical focus, stale requests and status ownership. This is not a final visual
or accessibility-conformance acceptance.
