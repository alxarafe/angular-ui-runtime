# Controlled contextual action presentation (AUR-THEME-FORM-001A)

`ThemeDefinition.components.formActions` is an optional non-projecting standalone
presentation resolved independently through active theme, Default and neutral
`AurFormActionsPresentation`. It receives a `context` input and implements
`focus(id)` and `activeAction()`. Default registers the neutral component. The
fourteen mandatory artifacts and thirteen editor keys are unchanged.

The immutable context contains an opaque group identity, translated accessible
label, ordered effective `ContextAction` entries and `request(id): boolean`.
A request is an admission result, not a business execution or save result.
Presentations capture the callback at the originating interaction and never call
application handlers directly. They preserve labels, disabled flags, order and
keyboard accessibility. Native action buttons are `type="button"`.

`FormComposition` supplies separate root, tab and section groups using the current
`composeForm` result. The host checks membership, effective enabled state, visibility,
scope and presentation lifetime before forwarding the existing `actionSelected`
string ID. Hidden tab/section actions cannot activate. Readonly continues to restrict
fields, not independently enabled actions. Changes of labels/order retain admitted
identities; observed removal, disabled/hidden transitions, scope or implementation
replacement retire affected callbacks. Removed scopes do not become valid again.
The input contract still requires new references for updates. No guarantee is made
for changes that were never observed by the host or its admission boundary.

The outlet retains the presentation instance when only effective context changes.
On replacement it restores focus to the same enabled logical action in the same
scope only when focus has not moved elsewhere. It does not own fields, grids,
FormSlots, form state, validation or application authorization.

Unit coverage exercises registry admission, resolution and callback lifetimes.
Installed APF browser acceptance (including structural replacement and retained
focus) remains pending FORM-001F. This port is integrated only in forms; grid and
menu actions remain under their existing contracts. No shared cross-host API is
claimed.

## MVP action icon hint

`ContextAction.icon` optionally specifies an official semantic icon identity. The
neutral presentation combines the artwork with the unchanged action label. The
icon is display metadata only: it is not inferred from an action ID or caption
and does not change action admission. Defaults without an icon catalog retain text.
