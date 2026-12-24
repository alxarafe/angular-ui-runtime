# Presentation family specialization (001G2A candidate)

The architectural requirement is not a particular dependency-injection design.
Reuse the single existing ThemeRegistry and ThemeResolver. Specialization must
be declarative, optional and resolved at the highest useful family boundary.
No member lists, per-member theme registration, or mandatory configuration are
permitted. New family members inherit the common definition. A type and an exact
instance can specialize the same slot. Preserve other inherited slots rather
than replacing the whole family configuration.

## First implemented candidate: the retained field frame

A theme may opt into a projecting frame for its existing field editor. The
following is a configuration example, with application-supplied standalone
components:

```ts
const theme: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
    fieldFrame: {
        common: CorporateFieldFrame,
        types: { 'field.PASSWORD': SecretFrame },
        instances: { customer_name: CustomerNameFrame },
    },
};
```

All three entries are optional. `common` applies to every member that consumes
this family slot, including a future semantic type; `types` uses the existing
artifact identity (or `control.<controlId>` for an optional control).
`instances` uses the exact application-owned renderer `context.id`, or
`PasswordField.inputId`, in the owning theme injector. It is not a field-path
suffix, a CSS selector, or the potentially repeated catalogue `field.id`.
An application that needs distinct instances must provide distinct presentation
identities; keyed grid cells already have independently scoped renderer IDs.
The runtime does not search by label, row position or inferred business name.

For this one slot, resolve active instance, active type, active common, then
repeat the same order in Default. Missing entries retain their fallback. A
component template is an atomic structural slot: the runtime does not merge
arbitrary Angular templates or mutate class prototypes. Existing artifacts,
editor, presence, feedback and CSS resolution are independent and unchanged.

A frame is a compiled standalone component with exactly one catch-all
projection (`<ng-content />`), without inputs or outputs. It may add structure
and presentation behavior around the retained editor; it must not omit,
conditionally destroy, or duplicate the projection. It does not receive
values, edit requests, document paths or a credential context. As with other
trusted theme components, code that can inspect the browser DOM is not a
security isolation boundary.

`FormFieldOutlet` is the shared owner for declarative forms, manual `aur-field`,
editable detail cells and list query fields. `PasswordField` uses the same
retained-frame helper without changing its dedicated value-free contract. A
frame change must retain the existing editor root, native input, exact draft,
caret, focus and admitted event channels when the underlying editor is itself
unchanged. Returning to an unspecialized theme removes the frame, not the
editor. No official theme registers this optional slot: ordinary paths have
no additional HTML element or frame component. The extra Angular anchor is
internal. The existing editor replacement policy remains authoritative if
another presentation slot actually changes its renderer.

## Acceptance and remaining work

The installed-package probe must verify all eleven ordinary artifact types,
PASSWORD, a newly mounted field, type/instance precedence, omission, live
switching, scalar and lossless event counts, exact data, retained native
identity, selection, focus and password consumption. Registry tests must
verify a previously unknown type key, sparse Default fallback, injector
isolation, immutable snapshots and rejection of invalid projection contracts.
Keep the historical integrated captures unchanged. No reference regeneration.

This increment is deliberately one structural slot, not a claim that arbitrary
field behavior is already inherited. It wraps the existing editor; it does not
separately replace the label, control, help or feedback regions. Audit direct
public selector/advanced host routes, local scoped overrides without creating
a new theme, and the other presentation families before closing 001G2/G3.
Reuse this same sparse resolution and retained ownership where appropriate;
do not add unrelated ports or a second registration system. Document actual
implemented scope separately from these pending requirements.

## Local specialization without creating a theme (001G2B candidate)

Use the same sparse configuration in Angular component or route providers only
when needed. For example:

```ts
providers: [provideFieldFrame({ instances: { customer_name: CustomerNameFrame } })];
```

This changes the exact renderer identity in that injector's subtree. One
provider per injector; no new theme, registry or resolver is created. The consuming owner reads the optional inherited dependency
from its own injector. With no provider the previous theme lookup is unchanged.

Resolve nearest local scope first (instance, type, common), then its ancestors,
then the active theme and Default. A missing entry falls through; a nearer
common entry intentionally supersedes a more distant type or instance entry.
The configuration is snapshotted at provider creation; theme changes do not
replace local overrides. Use distinct renderer identities within a scope when
only one repeated business field is to be specialized. The local provider
specializes the same atomic projecting frame, not arbitrary business behavior.

## Direct field entry points (001G2C candidate)

The public `ChoiceSelector` consumes the same frame slot when mounted directly,
using `choice-selector` as its type and its exact `context.id`. Its existing
owned editor is projected into the optional frame; feedback remains with the
selector. When mounted through `FormFieldOutlet`, the outer field already
resolves its artifact or optional-control type, and the selector does not frame
it a second time.

The advanced `AurEditorPresentationOutlet` uses its existing editor key. A
single surface supplies its exact access ID. With multiple surfaces (or none),
there is no inferred instance identity; applications can supply an exact
`frameId` only if they need an instance specialization for the whole editor.
Common and type fallback still work without it. Functional field owners mark
internal presentation outlets as already framed; this is an internal ownership
binding, not consumer configuration or an inherited suppression of unrelated
fields. No frame component or extra HTML element is mounted by default.

These entry points reuse the same resolver, local override snapshots and
retained-root helper. The static selector needs only an internal container
anchor; it does not register another family, provider or service. The browser
probe checks exact selection, paging, editing, node identity and focus, and
ensures that an ambiguous composite never selects a specialization by an
arbitrary surface name. The public renderer attachment outlet is a subordinate presentation leaf, not
a second functional field owner. Independent presentation slots and other
families remain to be audited; a projecting frame is still one atomic slot.

## Independent projecting slots (001G2D candidate)

The general declaration is `presentationFamilies`. Each key identifies one
independent atomic projecting slot, not a component name catalogue. The two
consuming slots implemented here are `fieldFrame` and `panel`:

```ts
const theme: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-corporate',
    presentationFamilies: {
        fieldFrame: {
            common: CorporateFieldFrame,
            types: { 'field.PASSWORD': SecretFrame },
        },
        panel: { common: CorporatePanel },
    },
};
```

Use a single `providePresentationFamilies({ ... })` per local injector to
specialize any combination of slots. The existing `fieldFrame` declaration and
`provideFieldFrame` remain shorthand for the same slot and same optional DI
token. Do not mix the two provider forms in one injector. The registry rejects
conflicting declarations of `fieldFrame` in both forms; its normalized snapshot
exposes the same immutable field definition through both names.

The single resolver selects independently for each slot: local instance, type,
common, then ancestor scopes, active theme and Default. A nearer specialization
of one slot never masks another slot. A nearer common entry within the same
slot still supersedes more distant type and instance entries as in 001G2B.
No configuration is required for an owner to use its original presentation.
Unknown keys are admissible for future projecting slots but have no effect
without a consuming owner.

`ThemePanelOutlet` resolves the `panel` slot (type `panel`, optional exact
`presentationId`) before the existing panel artifact. The specialized panel is
itself the projecting presentation; no wrapper is added around the old panel.
The outlet retains its existing owned view and focus restoration. When no slot
matches, existing artifact resolution and styling remain unchanged. The opted-in
projecting panel uses the active theme's scope class on the outlet host.
The installed probe tests the same identity in field and panel slots, a local
panel override inheriting the theme's field definition, and live replacement
with retained input, exact draft, selection and focus.

This generalizes cumulative inheritance across independent **projecting** slots.
It does not merge Angular templates, give every region a new frame, or allow
value-bearing ports to bypass their existing input/output and ownership
contracts. Other families and their non-projecting structural ports still
require the transversal audit. Do not add a slot without a demonstrated use.

## Shared outer surfaces (001G3A candidate)

`presentationFamilies.surface` is the common projecting presentation of
`ThemePanelOutlet`, `FormComposition`, `ListGrid` and `DetailGrid`. Configure
it once; these existing owners resolve the same slot instead of requiring
separate registrations. The form and both grid kinds already share `FormFrame`.
Their type keys are `form`, `listGrid` and `detailGrid`; the panel uses `panel`.
Form and grid instance keys are their existing definition/context IDs. Panels
use their optional `presentationId` as before. Each ID must be exact within its
scope. For example:

```ts
presentationFamilies: {
    surface: {
        common: CorporateSurface,
        types: { listGrid: CompactSurface },
        instances: { invoices: InvoiceSurface },
    },
}
```

A specialized surface replaces the projecting frame itself. It is not a second
wrapper around the original form or grid frame. Its no-input/no-output contract
is the same as the field frame. The functional form, accessible heading,
retained editors, grid selection, rows and request gates remain owned by their
existing hosts. When no surface matches, the original typed `components.form`,
`components.listGrid` and `components.detailGrid` selection and `context` binding
remain intact; panels retain the original artifact resolution. Themes can still
use the typed ports when they need presentation context.

The existing `panel` slot is a specific child of `surface`: within each local,
active or Default layer, try `panel` first and then `surface`, with the usual
instance/type/common precedence within each. Exhaust both slots in the nearest
scope before considering a more distant scope. The same resolver accepts this
ordered slot ancestry; there is no second registry or provider. This preserves
existing panel configuration while allowing a general local surface to override
a distant panel. `fieldFrame` and other independent slots are unaffected.

The installed probe covers one common surface, a list type specialization,
an exact list instance, independent local panel specialization and live
replacement with retained form input, grid input, value, selection and focus.
See the [transversal audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md) for the actual
remaining structural gaps. The projecting surface contract does not replace
context-bearing inner regions, nor is it an automatic superclass for arbitrary
Angular components.

## Native action and navigation caption regions (001G3C candidate)

`actionFace` is the passive native action caption region. `navigationFace`
inherits it, resolving both through the existing ordered-slot resolver in each
scope. Ordinary actions resolve `actionFace` alone. The shared `AurActionFace`
directive selects navigation ancestry only when `navigation: true` is supplied.
See [action faces](../../composition/action-presentation-specialization.md) and
[navigation faces](../../navigation/navigation-presentation-specialization.md) for identity
and coverage. A face changes passive content only, not the native trigger,
selection, keyboard policy or request admission. Official theme registration
and CSS are unchanged; their specialized native captions opt into the shared
contract. The candidate requires installed APF and browser verification.


## Passive text and feedback (001G3D candidate)

The general `textFace` projecting slot is also the parent of `feedbackFace`.
Feedback message text, passive summary captions, and the full presence
state caption consume that ordered ancestry. Form help and empty-state text
consume `textFace` alone. Summary reveal and presence actions retain the
independent `actionFace` slot; their existing native triggers do not change.
`AurPassiveFace` and `AurActionFace` use one shared passive mount and the same
resolver. No service, registry, token or provider is added. Neither directive
owns stateful or interactive children. Compatible passive regions inherit
independently, and missing definitions render the original text with no HTML
wrapper. See the [feedback guide](../../feedback/feedback-presentation-specialization.md)
for exact keys, scope and identity limits. Whole typed feedback presentations
are still distinct; their context and admission contracts are not replaced by
an untyped projecting face. Installed acceptance is pending.


## Controlled value editor family (001G4A candidate)

The `editor` slot consumes the existing `EditorPresentation` contract, not the
projecting-frame contract. All `EDITOR_KEYS` share that typed context and the
existing `focus`, `reconcile` and observation gate. A theme or a local provider
can declare `presentationFamilies.editor` once, with optional `types` and
`instances`. The same snapshot validation used by `ThemeDefinition.editors`
checks the component. Unknown controlled editor type keys, including PASSWORD,
are rejected. Other slots keep their original projecting admission.

The old `editors[key]` map remains an explicit type specialization in its own
theme. In each scope, resolve instance, new family type, existing theme editor
key (if any), then common. Search local scopes nearest first, then active theme,
then Default. The neutral controlled editor remains the final fallback. The
unscoped `resolveEditor(key)` catalogue preserves its original source labels;
the actual outlet resolves using its own exact identity and inherited provider.
Both use the same family resolver. Default's compatibility map is generated
from `EDITOR_KEYS` and the existing shared component, not a second list of
members that must be maintained.

Functional hosts supply their original `context.id`; a direct single-surface
outlet uses the access ID, while a direct composite needs an explicit `frameId`
for exact instance selection. Do not select a composite by its first child ID.
Frame selection remains independent. A real controlled editor replacement may
replace its native nodes; the existing gate retires old callbacks and restores
logical focus. Values, draft text and business admission are still host-owned.
When no editor selection changes, the retained node behavior is unchanged.

PASSWORD retains its value-free presentation artifact and native secret input.
The common `fieldFrame` and visual roles apply to PASSWORD and ordinary fields,
but the value-bearing `editor` slot never receives password values. Query-only
scalar artifacts and delegated renderers continue to follow their existing
contracts; this typed slot does not give a presentation ownership of their
internal DOM. Further common value-free inner regions and whole typed grid/body
contracts remain explicit audit work. The 001G4A installed selection passed all 66 browser cases, including both
public entry points and desktop/mobile. Final cumulative unit, APF and browser
acceptance remains pending; see the transversal audit.
