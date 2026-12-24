# Compose manual, automatic and mixed pages

Use the existing AUR bootstrap providers and installed theme styles described in
[Getting started](../getting-started/getting-started.md). All examples use the public facade;
advanced consumers can import the same runtime APIs from `@alxarafe/ui-runtime`.
No ARP service, new theme or duplicate runtime is required. Start with the
[form quickstart](../forms/form-quickstart.md) and [field configuration guide](../forms/field-configuration-guide.md)
for a complete runnable consumer example.

## Manual page with a controlled semantic field

The page owns layout, values, events and navigation. `ThemeScope` supplies the
active theme without a shell. `SemanticField` uses the ordinary shared field
host; the catalogue ID and typed path describe the business field, while the
renderer `context.id` identifies this exact mounted presentation.

```ts
import { Component, computed, signal } from '@angular/core';
import {
    SemanticField,
    ThemeScope,
    type FieldRendererContext,
    type FieldValue,
    type FormFieldChange,
    type FormFieldDefinition,
} from '@alxarafe/aur';

@Component({
    imports: [ThemeScope, SemanticField],
    template: `
        <aur-theme-scope>
            <h1>Customer</h1>
            <aur-field [field]="field" [context]="context()" (fieldChange)="change($event)" />
        </aur-theme-scope>
    `,
})
export class CustomerPage {
    readonly value = signal<FieldValue>('');
    readonly field: FormFieldDefinition = {
        id: 'name',
        path: [{ kind: 'property', name: 'name' }],
        artifact: 'field.STRING',
    };
    readonly context = computed<FieldRendererContext>(() => ({
        id: 'customer_name',
        label: 'Customer name',
        value: this.value(),
    }));
    change(event: FormFieldChange): void {
        this.value.set(event.value);
    }
}
```

Inside an already themed shell, a second `ThemeScope` is unnecessary. Supply
new context snapshots as values and permissions change. Give mounted controls
unique exact renderer IDs. The scope does not create another theme service.

The scalar `fieldChange` and lossless `fieldEdit` channels are intentionally
separate. For lossless values opt into `context.documentInput`, consume
`fieldEdit` and echo its `input` back into the context. For a paged selector
supply the existing `selector` context and handle `fieldPage`; `fieldTouched`
can feed application interaction state. The [form contract](../forms/contracts/form-composition.md#independent-semantic-fields-aur-manual-composition-001b)
and [editor bindings](../forms/contracts/editor-bindings.md) specify the exact channels.
Use those contracts instead of coercing numbers, raw drafts, null or absence
through a new local editor engine. `readOnly`, disabled, exclusion and feedback
use the existing field contracts. The application remains responsible for
business validation, persistence and access policy.

If a manually controlled field is reused for a different logical record with the
same field ID and path, supply `context.editingIdentity` using the public
`createEditorBindingIdentity()` helper. Retain the token during ordinary edits
and theme/language/locale changes; replace it when the record is replaced.
For a document-backed manual field, use the field context derived by
`bindDocumentEditor` and retain its identity instead of inventing a second one.
Do not infer editing permission from a token. The parent still controls the
field definition, context and effective read-only state.

## Optional controls on manual pages

Use the same `SemanticField` and registry as an automatic form. An optional
control is an application/theme extension, not a built-in rating widget. Register
its semantic definition and ordered alternatives once using the existing
`provideThemeRuntime(themes, definitions)` configuration. The theme definitions
must provide compatible standalone renderers with `context` and `valueChange`;
see [optional controls](../themes/contracts/optional-controls.md) for registration,
capabilities and fallback. Never modify a packaged official theme from a consumer.
Use an application-owned theme definition or a separately supplied extension.

For example, assuming the application has registered its own `rating` control
with the semantic token `customer-rating`, use the following controlled snapshots:

```ts
const field: FormFieldDefinition = {
    id: 'rating',
    path: [{ kind: 'property', name: 'rating' }],
    kind: 'control',
    controlId: 'rating',
};
const context: FieldRendererContext = {
    id: 'manual-rating',
    label: 'Rating',
    value: '3',
    control: {
        domain: { semantic: 'customer-rating', values: [null, '0', '1', '2', '3'] },
    },
};
```

```html
<aur-field [field]="field" [context]="context" (fieldChange)="change($event)" />
```

Echo the emitted exact value into a new context snapshot; do not convert it to
Number or treat null as zero. To use the lossless channel, supply `documentInput`
and handle `fieldEdit` instead, echoing the exact `EditingInput`. Raw or absent
inputs use the neutral lossless fallback and remain editable even when a scalar
representation cannot express them. A domain describes representable values, not
business validation or authorization. See the
[lossless optional-control contract](../forms/contracts/editor-bindings.md#lossless-optional-controls-aur-editor-optional-001).
The rating renderers in the private testbed are QA fixtures, not package exports.

## Immediate application settings

A disclosure can remain entirely application-owned while its controls use AUR.
Keep its open state in the application and project `SemanticField` instances
into `ThemePanelOutlet`. For a fixed list with distinct labels and values, use
`field.ENUM` and the existing selector context with `previous: false`,
`next: false` and `clearAction: 'none'`. Supply the current allowed value and
handle `fieldChange` once. For example:

```ts
const field: FormFieldDefinition = {
    id: 'theme',
    path: [{ kind: 'property', name: 'theme' }],
    artifact: 'field.ENUM',
};
const context: FieldRendererContext = {
    id: 'settings-theme',
    label: 'Visual theme',
    value: 'default',
    selector: {
        options: [
            { value: 'default', label: 'Default' },
            { value: 'vintage', label: 'HAL NR/1' },
        ],
        previous: false,
        next: false,
    },
    clearAction: 'none',
};
```

This is an illustrative context snapshot. Derive a fresh snapshot from
`ThemeService.current()` and the application's allowed themes after each
change. Check the allowed ID before activation; the library does not own the
application's policy. `field.BOOLEAN` uses the ordinary scalar channel for
an immediate flag. Do not opt into a document session merely to edit a
preference. Language and locale remain separate application choices.

Use the existing panel/surface specialization for visual changes, not a second
settings presentation registry. The application may arrange the public field
hosts with an ordinary responsive layout; never style the private editor DOM.
The selector may show a disabled placeholder; it is not an allowed choice.
The installed settings probe and combined independent consumer have passed
focused Chromium checks. Actual Showcase composition and visual review remain
separate consumer acceptance. See the [acceptance report (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md).

## Password entry on an application-owned page

`PasswordField` is separate from ordinary document fields. Import it from the
same public package. For example, inside a **manual** native form (not inside
another `aur-form`):

```html
<form (submit)="submit($event, password)">
    <aur-password-field
        #password
        inputId="login-password"
        label="Password"
        [required]="true"
        autocomplete="current-password"
    />
    <button type="submit">Continue</button>
</form>
```

A demonstration handler can consume the input without storing or displaying it:

```ts
import { PasswordField } from '@alxarafe/aur';

submit(event: Event, password: PasswordField): void {
    event.preventDefault();
    // Synthetic demonstration only; no authentication is performed.
    if (password.takeValue() === undefined) return;
}
```

Use synthetic input only for this demonstration. A real application checks its
own submission policy, consumes the exact value before disabling the control,
and passes it directly to the intended authentication operation. Never place it
in document state, logs or diagnostic events. Clear on cancellation. See the
[password contract](../forms/contracts/password-field.md) for native validation,
consumption, focus, accessibility and security limits. AUR does not implement
login, logout or authentication policy.

## Automatic and mixed pages

Use `FormComposition` when a catalogue should drive field placement and actions.
For mixed pages, import `FormSlot` alongside `FormComposition` and place ordinary
Angular templates into the existing form layout. For example, an existing group
may declare `slots: [{ id: 'extension' }]` and the template can contain
application-owned content:

```html
<aur-form [definition]="definition" [contexts]="contexts" [layout]="layout">
    <ng-template aurFormSlot="extension" let-readOnly="readOnly">
        <app-extension [readOnly]="readOnly" />
    </ng-template>
</aur-form>
```

Here `app-extension`, the form definition, its contexts and its layout belong to
the consuming application. Use the existing [slot placement contract](../forms/contracts/form-composition.md#retained-application-content-aur-form-slots-001)
for group IDs, ordering and controlled state. Do not nest a second native form
in a form slot. Application content is retained by its existing owner, not
compiled from arbitrary HTML received from a backend.

An application can navigate between manual, automatic and mixed routes using
its own router and navigation policy. Theme/language/locale changes use the
existing services; application labels must be translated by their owner and
passed as updated contexts. Layout, validation and navigation rules are not
implied by a theme.

### Document-backed automatic and mixed pages

The document adapter is optional. For controlled scalar forms, provide the
catalogue and contexts directly and consume `fieldChange`. For a document-backed
form, derive a current `DocumentEditorSnapshot` with `bindDocumentEditor` and
bind its root editing identity as well as its contexts. The following is the
binding portion of an application-owned component; `editor()` is its reactive
snapshot and the handlers are supplied by the application:

```html
<aur-form
    [definition]="definition"
    [layout]="layout"
    [contexts]="editor().contexts"
    [collectionContexts]="editor().collectionContexts"
    [editingIdentity]="editor().editingIdentity"
    (fieldChange)="onFieldIntent($event)"
    (fieldEdit)="onFieldIntent($event)"
    (collectionChange)="onCollectionIntent($event)"
    (collectionEdit)="onCollectionIntent($event)"
    (actionSelected)="onAction($event)"
/>
```

Import `FormComposition` and, for document editing, `bindDocumentEditor`,
`applyDocumentFieldIntent` and `applyDocumentCollectionIntent` from the public
package. The adapters apply the corresponding field or collection edit to the
current `DocumentSession`; an add-row intent requires an application-prepared
row. The handlers must not coerce lossless inputs into scalar values or process
an edit twice. The application owns the query and interaction state for
`fieldPage`, `collectionPage`, `fieldTouched` and `collectionTouched` when used.
Refresh the binding after session or presentation changes. The same root identity
is retained by `presentDocumentEditor` if the application uses the opt-in feedback
projection.

For mixed pages, insert the `FormSlot` template described above inside this form.
Slot content must honor the supplied `readOnly` context and the application's
current permissions; arbitrary Angular content is not automatically a document
editor. The application owns its state and event handlers. For independently
composed manual fields, bind the corresponding field lifetime, not a replacement
for the document root token. See [editor bindings](../forms/contracts/editor-bindings.md)
for the complete channel and lifetime rules, and the
[document state contract](../forms/contracts/document-state.md) for validation, submission
and authoritative outcomes. Root action admission is not document submission;
use the session's submit protocol for saves and validate again on the server.

## Optional specialization

No additional configuration is needed for ordinary fields. Common CSS tokens
and the [family specialization guide](../themes/presentation-specialization-guide.md)
cover optional visual and structural changes. Use exact identities, including
`customer_name` in the first example, to specialize one field in one scope.
Do not register all field types to obtain a common appearance. Preserve
application state and the separate password contract.

## Acceptance status

Focused installed-package and independent consumer checks have now verified
representative automatic, mixed and manual composition, live theme/language/locale
changes, optional controls, current ownership and ephemeral password handling.
The [acceptance report (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md) identifies precisely
which scenarios were executed. Use the [verified independent example](../forms/form-quickstart.md#run-the-verified-independent-example)
to reproduce its historical acceptance. It is not a claim that every optional
control, complete accessibility, actual Showcase pages or the final release
have been accepted. Those remaining obligations are tracked in the
[manual composition register (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/architecture/manual-page-composition.md) and
[transversal audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).
