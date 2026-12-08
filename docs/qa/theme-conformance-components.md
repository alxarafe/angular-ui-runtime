# External component conformance (AUR-THEME-CONFORMANCE-001D)

## D1: presence and typed menus

The installed-APF `component-conformance` scenario extends the independent B/C
artifact/editor theme with the existing consumer-authored presence, menu and
menu-overflow implementations. It does not import Default presentation classes
or mount the neutral presentations as its replacement. The base theme without
those three entries is the independent fallback comparison. The QA fixture
owns only its document value, menu definitions, link policy and event logs.

`component-conformance.spec.mjs` exercises both public provider paths in desktop
and mobile Chromium. It checks all three ports mounted together, named-region
placement and overflow, exact document edits and presence operations, disabled
entries, native link cancellation, Escape/focus, logical menu focus across
replacement, editor identity and rejection of captured menu/overflow requests
after retirement and reactivation. Existing dedicated presence and menu suites
remain required; this integration does not replace their exhaustive assertions.

No new runtime port, action registry, production theme or visual baseline is
introduced. D2/D3 and the later whole-theme scenario remain separate. This
record defines the candidate checks, not a claim that they have already passed.

## D2: form and grid frames

The `component-conformance&frames` scenario extends D1 with eight independent
ports: `form`, `formBody`, `formTabs`, `formSection`, `formGroup`, `formActions`,
`listGrid` and `detailGrid`. It reuses the six existing external form fixtures
and introduces two consumer-owned projecting grid frames. The cumulative
catalog retains the B/C artifacts, editors and controls and D1's three ports.
Only the eight new entries differ from the D1 comparison theme. The remaining
grid body, query, pagination, action and feedback ports intentionally fall back
until D3. The tests verify resolver identity and mounted markup, retained slot,
field and cell nodes, native form/tab semantics, scoped actions, exact edit
channels, list selection, typed-path reveal, read-only propagation, and action
callback retirement across frame replacement. Both installed provider paths
are exercised on desktop and mobile.

The runtime-owned field help paragraph and empty form/tab/section/group
messages identified in A remain residual fixed presentation leaves. This
fixture includes help and an empty group without replacing either through DOM
selectors or theme-specific CSS. Their existence limits any claim of complete
markup substitution; they are not failures of the eight public port contracts.
Any new production presentation contract for these leaves requires separate
scope approval. This is a candidate conformance record; passing browser
results and whole-theme acceptance are separate evidence.

## D3: list/detail grids and feedback

The `component-conformance&grid-ports&aggregate-feedback=1&summary-probes=1`
scenario extends the D2 theme with the six independent grid presentations and
both independent feedback presentations, reused from the prior grid/feedback
integration fixtures. The comparison theme keeps D1/D2, the B/C artifacts,
editors and both optional-control representations unchanged and omits only the
eight D3 ports. The application-specific rating request resolves to the
existing consumer-owned numeric control in both themes. The scenario mounts
the established list, detail and document probes inside the independent shell.
The older fixture theme registrations remain available to their controls; they
are not used as sources of visual implementations in the cumulative catalog.

`grid-port-conformance.spec.mjs` verifies resolver identity and mounted markup,
query/apply/page/selection channels, exact keyed cell edits and row actions,
passive feedback anchors, typed-path summary reveal, retained editors and
logical focus, rejection of captured callbacks during replacement and after
reactivation, and admission of fresh intents. The two installed provider paths
and desktop/mobile Chromium are covered. Dedicated port tests remain required.
All nineteen component keys are now registered in the candidate cumulative
theme. This does not yet prove simultaneous mounting of the complete public
catalog, icon independence or visual differentiation; E–H address those
claims. No runtime source, public contract or distributed package is changed.
