# Controlled presence presentation (AUR-THEME-PRESENCE-001)

## Unit A: contract and resolution

This unit adds the optional `ThemeDefinition.components.presence` entry,
`PresencePresentation`, `PresencePresentationContext`, `PresenceState`,
`PresenceAction`, `PresenceActionPresentation` and the reusable neutral
`AurPresencePresentation`. The packaged Default exports
`DefaultPresencePresentation` and registers that same implementation.
The public resolver uses `resolveComponent('presence')`: active entry, then
Default entry, then the neutral runtime component. The existing three frame
contracts, fourteen mandatory artifacts and thirteen editor keys remain unchanged.
Valid omission is silent. Supplied presence entries must be enumerable own data
properties referring to compiled standalone components with a `context` input,
`focus` and `reconcile` methods. An optional `activeAction` must be a method.
Admission checks structure, not arbitrary behavior or accessibility.

**Scope of Unit A:** registration, resolution and the reusable display component.
Unit B supplies the guarded outlet and immutable context admission; Unit C
integrates the existing hosts, as described below. Unit D will verify external
installed-APF consumption and complete acceptance. Registration alone does not
establish host lifetime guarantees.

## Context and responsibility

The host supplies an opaque editor binding identity, existing EditorAccess,
semantic state, translated state label, an ordered list of available actions
with translated labels and accessible names, and a guarded `request` callback.
The presentation renders this projection and requests an action by its semantic
identity only. It does not derive validation, infer a slot from an empty string,
choose document values or store a second editable state. `request` returns true
only on intent admission, not on validation, acceptance or persistence. It must
be captured at the originating interaction, including deferred interactions.

| State | Meaning |
| --- | --- |
| `absent` | Absent input |
| `null` | Explicit null value |
| `draft` | Raw editing text, including an empty draft |
| `present` | Present value, including explicit empty text |
| `unknown` | Existing ENUM unknown-value classification |

| Action | Host mapping |
| --- | --- |
| `unset` | `{ kind: 'absent' }` |
| `set-null` | `{ kind: 'value', value: null }` |
| `empty-text` | `{ kind: 'value', value: '' }` |

The legacy scalar selector must not expose or admit `unset`. Readonly, disabled,
selector busy and retired identities retain existing restrictions. Required or
non-nullable validation constraints must not remove currently allowed correction
paths. Selecting an explicit null/empty choice value remains a value edit, not a
presence operation. No automatic transition to a manufactured present value exists.

`focus(action)` reports actual focus; optional `activeAction()` identifies the
currently focused action for replacement. `reconcile()` restores the current
controlled presentation after a rejected observation; the native neutral buttons
have no local selection to restore. A custom presentation with local selection or
popup state must reconcile its own display. Rendering and reconciliation must not
request an edit. CSS selectors used inside the neutral implementation are private.

## Unit B: controlled outlet and admission

`AurPresencePresentationOutlet` is exported by the runtime and facade. It receives
one host-produced context through its required `context` input and resolves
`components.presence` independently of the value editor. It mounts the resolved
component with a guarded context. Unit C connects the existing DocumentInput host.

The outlet copies and freezes the display projection (access, feedback references,
actions and labels), retaining opaque binding and callback references. Unknown
states/actions, duplicate action IDs and malformed contexts reject. A request
identifies an action only; the gate checks both the originating projection and the
latest host projection. It uses the existing EditorLifecycle and document-editor
retirement mechanism, not a second document model. The binding, field ID, mounted
implementation and action epoch must still match. An action removed and later
re-added retires its previous epoch. Effective disabled/readonly transitions retire
the affected action epoch; ordinary values, state captions, feedback and language
updates do not. Unknown, unavailable, blocked, retired or destroyed requests never
reach the host. A currently valid request invokes the latest host callback once;
its boolean result means admission, not validation. Host rejection and rejected
requests within the current mount schedule reconciliation without emitting edits.
Callbacks must be captured at origin, not obtained from a newer projection when
queued work executes. Owners must still replace manual binding identities when
otherwise invisible functional lifetimes change.

A stable mount receives updated context without replacing the component. A new
binding, field ID or resolved implementation replaces it. The outlet attempts to
restore the same enabled action on presentation replacement within the same binding
when the old component reports its active action and no other element has taken
focus. A native node already retained by a parent can use a previously captured
logical action, without consulting private presentation selectors. It does not choose a different action or invent a focus role when the
original action is unavailable. Focus across arbitrary detached external markup,
local popup state and full host-level reveal are not guaranteed by this unit;
real browser and host integration evidence belongs to Units C/D. Reconciliation
is scoped to the current mount; old callbacks cannot reconcile a new mount.

## Unit C: host integration

DocumentInput projects the existing state classification, localized labels,
restrictions and action catalogue into the independent presence outlet. Its
presence-only use in DocumentControl and its use by ChoiceSelector retain the
same existing editChange path. ChoiceSelector retains its scalar/lossless output
adaptation; a legacy selector omits Unset and cannot request it. All three
operations use the original exact EditingInput mapping above. Required and
nullable validation policy is unchanged. No presence representation owns the
value editor, choices, raw draft, document session or validation engine.

The host uses the same document binding identity as the value presentation.
Private host channel provenance retires captured presence requests on observed
scalar/lossless transitions, including still-available actions, without changing
the shared binding or remounting the value presentation. The gate continues to
check current access, action availability and document retirement. Changing
ordinary input values, captions or language does not retire presence requests.
No new public channel property or provider is introduced.

The neutral representation preserves the existing state captions, action order,
localized accessible names and button interaction. Browser checks of its actual
mounting, focus and visual compatibility are required; registration and Node
probes alone do not establish those guarantees.

## Unit D: installed-APF consumer acceptance

The installed-package editor-hosts fixture defines its own standalone presence
presentation using only the public runtime contract. Its presence-only theme
provides `components.presence` without overriding the value-editor catalogue or
frame/artifact registries. Its existing value-only theme omits presence and
therefore exercises packaged Default fallback. The fixture uses a separate
consumer-owned action layout and implements focus and reconciliation directly.

The browser suite covers both replacements independently, stable value and
presence nodes, same-action focus restoration, exact input and single-channel
intent for the three functional hosts, locale updates, permission transitions,
and callbacks captured before replacement or binding retirement. A synchronous
replacement-and-replay probe checks rejection before physical destruction.
These are acceptance scenarios, not claims that the current candidate has passed.

## Evidence and remaining acceptance

Unit A adds registration, fallback, malformed-contract and legacy-frame
compatibility tests, plus a packaged Default resolution assertion. The tests
are distinct from the lifecycle, permissions, focus restoration, exact input,
single-channel, locale and independent replacement checks required by Units B–D.
Unit B adds Node probes for immutable projections, action admission, refresh,
retirement, reconciliation and the compiled public outlet. DOM mounting and focus
behavior require browser evidence. Unit C adds host-level probes for exact slots,
explicit intent mapping, localization, channel retirement and restrictions, plus
installed-APF browser scenarios for lossless fields, optional controls and scalar/
lossless selectors. Unit D adds installed-APF external presence scenarios.
No runtime version, package manifest, dependency or reference image changes are
part of Units A–D. Complete acceptance requires a successful repository
verification run (`./bin/check`) and review of its generated manifest and browser
reports. The candidate must not be reported as accepted on static review alone.

## Compact neutral disclosure (DEFAULT-001D1A)

The neutral representation groups its existing actions in a native disclosure,
closed initially. The current localized state remains visible; the summary's
accessible name includes the field label and state. Opening and closing are
local presentation operations and do not request an edit. Action labels,
order, access checks and the guarded intent channel remain unchanged.
`focus(action)` opens the disclosure before attempting to focus an enabled
action; replacement can therefore restore action focus even when the new
presentation starts collapsed. Disclosure expansion itself is not a public
logical focus role. Custom presence implementations remain independent.


## Compact field clearing

`DocumentBindingOptions.compactPresence: true` opts a document into one user-facing
clear action. The binding derives `set-null` for nullable fields, `empty-text`
for non-nullable STRING/TEXT, and `none` otherwise. A consumer may override
`FieldRendererContext.clearAction` per field with `set-null`, `empty-text`, `unset`
or `none`. `unset` is never inferred and is not available in legacy scalar mode.
Without an explicit override or document opt-in, the existing technical presence
projection remains available for diagnostics and compatibility.

The host supplies at most one action in a compact context. The neutral
presentation renders a clear button with a translated accessible label. The
appearance can be replaced by a theme; the action gate still owns admission and
the document session still owns validation, including required and non-nullable
constraints. No action silently changes a saved value or transports a PATCH.
