# Specialize navigation captions

Navigation faces extend the existing passive action-face contract. Native
buttons, anchors and summary elements keep their roles, keyboard behavior,
accessible names, focus, disabled/selected state and admitted requests.
Do not replace a native control just to customize its caption.

One general `actionFace` definition reaches ordinary actions and navigation.
A separate `navigationFace` entry specializes navigation without changing
ordinary actions. The existing resolver tries `navigationFace` then `actionFace`
within each local, active-theme or Default scope. Within each slot, an exact
instance takes priority over type and common. Missing definitions fall back
without requiring a second registration, service or provider.

```ts
presentationFamilies: {
    actionFace: { common: CorporateFace },
    navigationFace: {
        types: { tab: TabFace },
        instances: {
            [actionFaceId('menu-activation', 'main-menu', 'customers')]: CustomerFace,
        },
    },
}
```

All entries are optional. `CorporateFace`, `TabFace` and `CustomerFace` are
application-supplied standalone components with exactly one unconditional
`<ng-content />`, no inputs or outputs. Use passive phrasing content; preserve
all projected text, and never insert a focusable or interactive element inside
a native trigger. `actionFaceId` is the same public exact-key helper used for
ordinary actions. A local `providePresentationFamilies` declaration uses the
same rules. A nearer general action face can override a more distant specific
navigation face; a local navigation-only entry cannot override an ordinary
button face in the same or another scope.

## Identities and coverage

| Type | Owner | Member |
| --- | --- | --- |
| `tab` | Tabs presentation `context.id` | Logical tab ID |
| `menu-activation` | Menu `context.id` | Item ID |
| `menu-disclosure` | Menu `context.id` | Item ID |
| `menu-compact` | Cyberpunk typed primary menu `context.id` | `toggle` |
| `menu-overflow` | No stable owner in existing contract | `toggle` or `close` |
| `navigation-activation` | No stable owner in legacy navigation contract | Item ID |
| `navigation-disclosure` | No stable owner in legacy navigation contract | Item ID |

Legacy navigation and overflow inherit common/type and local definitions, not
an invented globally unique identity. For exact instances, use a typed menu
with an explicit menu ID or a manual component with an explicit identity. The
Default, Alternative and High Contrast paths share the neutral implementations.
Cyberpunk and HAL NR/1 retain their structural presenters; they connect their
native caption regions to the same directive. Cyberpunk's decorative SVG,
rotation, icons and label containers remain with its existing presenter.
Shell-owned layout/disclosure chrome and noninteractive titles are not this
family. An external complete presenter may opt in to this same contract; the
runtime does not traverse arbitrary application DOM.

```html
<button role="tab" type="button" [attr.aria-selected]="selected()" (click)="select()">
    <ng-container *aurActionFace="['tab', 'custom-tabs', 'overview']; navigation: true">
        Overview
    </ng-container>
</button>
```

The `navigation: true` microsyntax selects the child slot and its parent. It
uses the same `AurActionFace` directive, not a second directive. It is not a
replacement for the full tab/list keyboard policy shown here only as an
illustration of the caption region. Existing typed ports and artifact overrides
remain authoritative for whole presentations. The no-specialization case adds
no HTML element; only an internal Angular template anchor is present.

## Configure navigation interaction

Interaction policies are independent of caption specialization. A theme author
can declare `navigationPolicies: { transient: { closeOnTerminalActivation: false } }`
in a `ThemeDefinition`. Omitted properties inherit independently through
`interactionPolicyBase`, technical Default and runtime defaults.

Consumers can set `interactionMode: 'transient'` or `'permanent'` on typed menu
placements and root items. The `aur-menu-presentation-outlet` also accepts
`interactionMode` and a sparse `interactionPolicy` input with application precedence.
Legacy standalone navigation opts in through `interactionMode`; legacy shell
navigation uses `navigationPlacement` with `region` and `interactionMode`.
Explicit typed `menus`, including an empty array, take precedence. Omission
preserves legacy behavior; switching paths does not guarantee focus continuity.

Theme authors use the optional `interactionItem(path)`, `interactionRoots()`,
`dismissContainer(reason)` and `containerFocusFallback()` ports as applicable.
Use the controlled context `dismissContainerOnEscape()` for wrapper Escape.
The runtime owns admission, lifetime and focus coordination. Do not emit
business intents during dismissal or register competing outside listeners.

See the [interaction policy contract](../themes/contracts/theme-interaction-policies.md)
and [acceptance record (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/aur-nav-dismissal-001f.md) for precise boundaries.
