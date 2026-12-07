# Grid cell retention feasibility (AUR-THEME-GRID-001A)

Private installed-APF testbed probe, not a public presentation contract. The
experiment uses the existing public `AurEditorPresentationOutlet` with exact
INTEGER/DECIMAL text surfaces and Angular view-container anchors. It detaches
keyed embedded views before destroying the table/card layout, then inserts the
same views into the replacement layout. Native table markup must remain valid.
The two layouts do not share row/cell wrappers. Cell model ownership remains in
the test consumer. Focus restoration is confined to the same surviving DOM node.

The `grid-retention` scenario and `grid-retention.spec.mjs` check repeated layout
replacement, actual editor and cell node identity, exact drafts and caret,
keyed reordering, event counts, no focus stealing, retirement and new instances
for reused keys. These are development checks in both Chromium viewports.

The probe does not exercise the internal `FormFieldOutlet` or all `DetailGrid`
editing, presence, selector, validation, reveal and event-lifetime semantics.
It does not certify performance, nested scopes or public target admission.
Those obligations remain for later grid integration and complete acceptance.
No runtime code, public API, package dependencies or versions change. The probe
must pass before committing to a production retention mechanism.
