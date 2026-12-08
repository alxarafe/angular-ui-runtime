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
