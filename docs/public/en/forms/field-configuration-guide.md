# Configure fields in automatic, mixed and manual pages

Use the [form quickstart](form-quickstart.md) to create the first form. The same
field definition and renderer context contracts are used in automatic forms and
independent `SemanticField` instances. Refer to the [form contract](contracts/form-composition.md)
and installed public TypeScript declarations for the full input shapes.

## Separate the field from its current context

```ts
import type { FormFieldDefinition, FieldRendererContext } from '@alxarafe/aur';

const field: FormFieldDefinition = {
    id: 'quantity',
    path: [{ kind: 'property', name: 'quantity' }],
    artifact: 'field.INTEGER',
};
const context: FieldRendererContext = {
    id: 'order-quantity',
    label: 'Exact quantity',
    value: '9007199254740993',
};
```

| Member | Responsibility |
| --- | --- |
| Catalogue `id` | Stable field identity within the form. |
| `path` | Typed business value address; use property and keyed row segments, not array positions or dotted strings. |
| `artifact` | Ordinary semantic field type, e.g. `field.STRING`, `field.INTEGER`, `field.DECIMAL`, `field.ENUM` or `field.BOOLEAN`. |
| Context `id` | Unique mounted renderer identity, including its accessible input/label association. |
| `label`, `value` | Consumer-owned accessible label and current exact scalar value. |
| `readOnly`, `disabled`, `excluded` | Effective permission/availability restrictions; `excluded` belongs to the field definition, not the value. |
| `help`, `feedback`, `invalid`, `describedBy` | Consumer-supplied feedback and accessible description; use the documented projection if editing a document. |
| `editingIdentity` | Logical lifetime of a manually controlled field. Retain on ordinary edits, replace on logical record replacement. Document-backed fields obtain it from the adapter. |

For automatic composition, map the context under the field's catalogue ID in
`FormComposition.contexts`. For manual composition bind both objects directly:

```html
<aur-field [field]="field" [context]="context" (fieldChange)="change($event)" />
```

The consumer updates the controlled snapshot in response. Never use a visual
control's identity or enabled state as the sole business authorization check.

## Choose the value channel and semantic type

- Scalar controlled mode: use `value` and consume `fieldChange`.
- Lossless editing: opt into `documentInput` and consume `fieldEdit` instead.
  Preserve `EditingInput` exactly, including `{ kind: 'absent' }`,
  `{ kind: 'value', value: null }`, empty text and `{ kind: 'raw', text: '1e-' }`.
- Exact integer/decimal values are strings. Do not round-trip them through
  JavaScript `Number` or replace canonical values with localized text.
- For a document-backed form, declare the semantic validation definition in the
  separate validation plan and use `bindDocumentEditor`. Do not infer validation
  from the renderer, choice labels or HTML input attributes. See
  [document validation](contracts/document-validation.md), [integer validation](contracts/integer-validation.md),
  [decimal validation](contracts/decimal-validation.md) and [regional formatting](../internationalization/contracts/regional-formatting.md).

A finite choice list can use an ordinary `field.ENUM` and `choices` or the typed
`selector` context with distinct values and labels. For paging, the application
owns the data source and handles `fieldPage`; honor busy and available directions.
Do not treat the current page as the full validation domain. For an optional
control, use `kind: 'control'` and `controlId` in the catalogue, and a compatible
`context.control.domain`. Register a semantic definition and compatible renderer
through the existing public provider/registry. The [verified priority example (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/src/main.ts)
contains a complete consumer-owned registration and scalar handler. It does not
modify an official theme. See the [optional-controls contract](../themes/contracts/optional-controls.md)
and [lossless editor bindings](contracts/editor-bindings.md).

## Layout, interaction and permissions

The optional `FormLayout` arranges known field/collection paths into tabs,
sections and groups. It references declared action and slot IDs. It does not
invent permissions or create a second field state. For a mixed page, place an
application-owned `FormSlot` in its declared group; consume its `readOnly` context.
Keep native forms separate and use explicit button types where appropriate.
For manual fields echo current context and permission snapshots, not just initial
values. When using `bindDocumentEditor`, also bind its root editing identity to
`FormComposition`, and refresh after edits and save/discard transitions. Handle
`fieldTouched`, `fieldPage`, feedback and focus according to the existing public
contracts. Ordinary context replacement does not authorize stale intent replay.

## Passwords are a separate contract

`PasswordField` is public and themed, but deliberately not an ordinary
`FieldArtifact`, optional control or document field. Use `aur-password-field`
with `inputId`, `label`, `required`, `disabled` and the appropriate `autocomplete`
mode. Explicitly consume through `takeValue()` before disabling, or cancel with
`clear()`. Never put the secret in shared state, logs or diagnostic events.
There is no declarative PASSWORD field or show/hide action in the current public
contract. See [password entry](contracts/password-field.md) for the native and
security limits. Authentication remains application-owned.

The [runnable independent example](form-quickstart.md#run-the-verified-independent-example)
provides the exact compiled source for automatic scalar fields, a document-backed
mixed form, retained manual drafts, settings, password and an application-owned
optional control. The [acceptance report (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md)
separates those verified examples from other documented APIs and pending work.
