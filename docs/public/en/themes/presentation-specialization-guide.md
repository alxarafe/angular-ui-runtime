# Specialize presentation families

Use the existing application theme setup. Ordinary components need no extra
configuration. CSS tokens are the simplest way to change common visual
properties; projecting specialization is useful when the structure of the
frame itself must change.

## One definition for a family

Define a standalone component with exactly one unqualified content projection.
It must not declare inputs or outputs. For example:

```ts
import { Component } from '@angular/core';

@Component({
    selector: 'app-field-frame',
    standalone: true,
    template: '<section><ng-content /></section>',
})
export class CorporateFieldFrame {}
```

Register only the differences. Assuming `SecretFrame`, `CustomerNameFrame` and
`CorporateSurface` are application-defined standalone projecting components:

```ts
import { provideAur, type ThemeDefinition } from '@alxarafe/aur';

const corporate: ThemeDefinition = {
    id: 'corporate',
    cssClass: 'theme-default',
    presentationFamilies: {
        fieldFrame: {
            common: CorporateFieldFrame,
            types: { 'field.PASSWORD': SecretFrame },
            instances: { customer_name: CustomerNameFrame },
        },
        surface: { common: CorporateSurface },
    },
};

// Include this in the existing application bootstrap providers (once).
const providers = [provideAur({ themes: [corporate] })];
```

This example reuses Default's loaded CSS; an independent custom palette can use
its own CSS class and stylesheet. Activate `corporate` with the existing
injected `ThemeService.activate('corporate')`. `fieldFrame` is optional and
applies to the field owner, including PASSWORD, without per-field registration.
The `surface` slot applies to projecting panels and form/grid frames.
All five official themes keep their existing configurations.

## Limit a change to an application scope

```ts
import { providePresentationFamilies } from '@alxarafe/aur';

// In the component or route providers:
const providers = [
    providePresentationFamilies({
        fieldFrame: { instances: { customer_name: CustomerNameFrame } },
    }),
];
```

No additional theme is required. This example matches the exact renderer
`context.id`, not merely a database column name. For PASSWORD use `inputId`.
For a form or grid surface use its definition/context ID, and for a panel
supply `presentationId` only if an exact instance is needed. Distinct scopes
can reuse names without affecting each other. Do not register another AUR
runtime to achieve a local visual change.

The nearest local scope wins, followed by its ancestors, the active theme and
Default. Within a slot, instance overrides type, which overrides common.
Independent slots retain their inherited definitions. A panel tries its
specific slot before its parent `surface` in each scope. Existing
`fieldFrame`/`provideFieldFrame` shorthand remains available.

For native action captions use [action faces](../composition/action-presentation-specialization.md).
[Navigation faces](../navigation/navigation-presentation-specialization.md) inherit the
same general action slot, with independent navigation-only specialization.
[Passive text and feedback faces](../feedback/feedback-presentation-specialization.md)
share one passive mount with actions, while keeping their own semantic owners.

The frame does not receive values or execute business requests. Its projection
must remain mounted exactly once. For more detailed replacement use the
existing typed presentation contracts; this guide does not claim that every
inner region or controlled port has a common structural family override.
See the [contract](contracts/presentation-family-specialization.md) and
[remaining acceptance work (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).


## Replace the controlled editor, not just its frame (001G4A candidate)

Use the existing typed `EditorPresentation` contract for a deeper replacement
of the controlled value presentation. A common component must handle the
supported surface kinds, use the guarded observations and implement the focus
and reconciliation contract. It may delegate to `AurEditorValuePresentation`.

```ts
presentationFamilies: {
    fieldFrame: { common: CorporateFieldFrame },
    editor: {
        common: CorporateEditor,
        types: { 'field.INTEGER': ExactIntegerEditor },
        instances: { customer_name: CustomerEditor },
    },
}
```

The two regions resolve independently. The older `editors` map remains a type
specialization within its theme. The same optional local provider accepts the
`editor` slot. This does not apply the value-bearing editor contract to PASSWORD
or change the native credential boundary. See [controlled editors](../forms/contracts/editor-presentations.md)
and the [family contract](contracts/presentation-family-specialization.md#controlled-value-editor-family-001g4a-candidate).
