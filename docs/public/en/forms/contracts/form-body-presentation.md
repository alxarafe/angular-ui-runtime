# Retained form body presentation (AUR-THEME-FORM-001D)

`ThemeComponents.formBody` is an optional standalone compiled presentation resolved
through the active theme, Default and neutral `AurFormBodyPresentation`.
It declares a `context` input and exactly one unconditional catch-all projection.
Its context contains only the form ID, label and runtime-provided `headingId`.
It must render the visible accessible label with that ID exactly once, and project
all retained content exactly once. It may change the heading and interior layout,
including responsive styles, but cannot create or own a second native form,
instantiate fields or controls from document metadata, or suppress projected content.

The runtime retains the native named form, prevents native submission, and owns
placement, view state, actions, validation, editor bindings, collections and slots.
The body is independent of the existing external `form` frame and the individual
`formTabs`, `formSection`, `formGroup` and `formActions` presentations. The fallback
field group uses `formGroup` with a distinct form-scoped ID and the existing translated
label (`fields` or `additionalFields`). Unplaced collections and empty-form messages
retain their existing placement and semantics. No new layout or document inputs
are introduced. Changing only a presentation retains the original projected views.

A body must not introduce its own actionable controls or independent navigation
state. Such behavior belongs to the existing controlled ports or application slots.
The outlet restores retained-node focus when the implementation changes, without
claiming focus moved independently. Combined frame/body/tab/section/group/editor
replacement, reveal and external APF acceptance remain pending FORM-001E/F.
