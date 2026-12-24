# Retained list query presentation (AUR-THEME-GRID-001B)

`ThemeComponents.listQuery` is an optional standalone compiled presentation resolved
independently through active theme, Default and neutral `AurListQueryPresentation`.
It must declare a `context` input, exactly one unconditional catch-all projection,
and implement `focusApply()` and `activeApply()` for its own Apply control.

The immutable context contains the list ID, translated group label, effective Apply
caption, enabled flag and `request()`. No query data, document state, column metadata,
backend semantics or mutable view resource is transferred to the presentation. It
provides a named accessible group, projects the retained controls exactly once and
provides one explicit keyboard-accessible Apply action, respecting the enabled flag.
It may change the layout and positioning of the controls but may not independently
edit, instantiate, suppress, interpret or submit them. Native buttons use `type=button`.
An explicit empty caption is preserved as in the original ListQuery contract; the
consumer remains responsible for an accessible override.

The grid owns the keyed control views and uses their existing `presentationOnly`
field outlet and `queryChange` path. `request()` admits the existing explicit
`queryApply` event with the current immutable input values, including disabled and
readonly controls. It does not interpret, fetch, sort or page. The unchanged
`applyQuery()` imperative method remains available. A callback captured at the
originating interaction is rejected after presentation retirement, observed query
removal, list identity or ordered input identity/kind change, observed interaction
lock transition or owner destruction. Equivalent refreshes and value/label changes
retain admission and use current host values. This is host-local lifecycle admission,
not a security boundary or an application authorization policy.

Replacing only the query presentation retains the projected control views. The
outlet restores native retained-node focus or logical Apply focus after replacement
when no other element has claimed focus. Removing a query legitimately retires its
controls. Existing renderer replacement rules still apply. The private neutral
flex sizing handoff is not a public CSS token or theme contract. External themes
must not depend on it. Pager, list body, selection and DetailGrid are unchanged.

Focused unit and installed-APF tests cover registry admission, fallback, retained
controls, exact values, focus and stale callback rejection. Combined presentation
acceptance remains pending the final GRID-001 milestone.
