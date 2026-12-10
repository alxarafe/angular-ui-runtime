# Retained form groups and sections (AUR-THEME-FORM-001B)

Optional `components.formGroup` and `components.formSection` resolve independently
through active theme, Default and neutral. Both require a standalone compiled
component, a `context` input and exactly one catch-all projection. Section
presentations additionally implement `focus()` and `activeToggle()` for their
own collapse control, never for a descendant field or nested section.

Groups receive an identity and label. Sections receive a scoped identity, label,
heading/content IDs, collapsible and collapsed state, and an explicit
`request(collapsed): boolean`. The runtime owns the retained content, the actual
hidden state and the controlled/local `FormViewState`. Presentations must project
once unconditionally, preserve accessible labels and relationships, and expose
native keyboard-operable controls. They may change layout and markup, but must
not duplicate or conditionally destroy projected content. A group projects a
stable content wrapper (`data-aur-form-group-content`) whose neutral display is
`contents`; styles can arrange its children without recreating them. The neutral
presentation places this wrapper in a wrapping flex layout. Ordinary fields
share the available row width with a preferred basis of `18rem`; the optional
`--aur-form-field-basis` token can change that basis (for example `100%` to
request a single column). Multiline TEXT fields, detail grids, slots and empty
group messages occupy a full row. The same wrapper and layout apply to unplaced
fields. This arrangement follows the actual available group width, not viewport
breakpoints, and does not change order, identity, validation or events. An
independent group presentation remains free to arrange its projected children
using its own layout.

Section requests are resolved against the current composition and selected tab
before changing state. Removed scopes, retired implementations, destroyed
outlets, hidden tabs and noncollapsible sections cannot admit old requests.
As with the action port, lifetime checks cover transitions observed by the host or
admission boundary. Requests for the already effective state are no-ops; controlled applications must
still echo view-state updates. Changing a label does not retire a binding.

The host retains fields, detail grids, actions and FormSlots within stable layout
identities. Group/section frame replacement does not intentionally recreate those
views. Logical toggle focus is restored only in a live, active binding when focus
has not moved elsewhere. Retained-node and simultaneous nested replacement
behavior require installed-APF browser acceptance (FORM-001F). Existing fallback
fields, tab semantics and public form inputs/outputs are unchanged.
