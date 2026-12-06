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

**Scope:** registration, resolution and the reusable display component only.
DocumentInput, DocumentControl, ChoiceSelector and their existing markup and
intent paths are unchanged. Registering a presence replacement does not yet
replace those hosts' UI. Unit B will implement the guarded outlet and immutable
context admission; Unit C will integrate the existing hosts; Unit D will verify
external installed-APF consumption and acceptance. No host lifetime guarantee
is claimed from this unit's registration tests.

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

| Action | Host mapping in the future integration |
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

## Evidence and remaining acceptance

Unit A adds registration, fallback, malformed-contract and legacy-frame
compatibility tests, plus a packaged Default resolution assertion. The tests
are distinct from the lifecycle, permissions, focus restoration, exact input,
single-channel, locale and independent replacement checks required by Units B–D.
No runtime version, package manifest, dependency or reference image changes are
part of Unit A. Follow the repository verification policy for focused Docker
checks and final complete acceptance.
