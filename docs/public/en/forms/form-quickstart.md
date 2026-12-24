# Create a form with AUR

Start with an Angular application and the installed public package. See
[installation and providers](../getting-started/getting-started.md). AUR owns semantic presentation
and event admission; your application owns values, permissions, validation policy,
navigation and persistence. You do not need ARP or a custom theme.

## 1. Declare fields and bind values

A simple controlled form needs a catalogue, a map of renderer contexts and a
handler that updates the application value. The following is the automatic-form
portion of the [verified example (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/src/main.ts),
expanded into a minimal component for readability:

```ts
import { Component, computed, signal } from '@angular/core';
import {
    FormComposition,
    ThemeScope,
    type FieldValue,
    type FormDefinition,
} from '@alxarafe/aur';

@Component({
    selector: 'app-customer',
    imports: [ThemeScope, FormComposition],
    template: `
        <aur-theme-scope>
            <aur-form [definition]="definition" [contexts]="contexts()"
                (fieldChange)="name.set($event.value)" />
        </aur-theme-scope>
    `,
})
export class CustomerForm {
    readonly name = signal<FieldValue>('Initial name');
    readonly definition: FormDefinition = {
        id: 'customer',
        label: 'Customer',
        fields: [{ id: 'name', path: [{ kind: 'property', name: 'name' }], artifact: 'field.STRING' }],
    };
    readonly contexts = computed(() => ({
        name: { id: 'customer-name', label: 'Customer name', value: this.name() },
    }));
}
```

Without a layout, AUR composes eligible fields using its default placement.
The event carries the field catalogue ID, typed path and exact scalar value.
Echo the new value into the current context. Inside an existing themed shell,
there is no need for another `ThemeScope`.

## 2. Choose the editing model

Use a scalar controlled form for simple inputs or immediate preferences. Use
`DocumentSession` and `bindDocumentEditor` when the screen needs lossless drafts,
validation, keyed collections, submission, authoritative acceptance and discard.
Declare a validation plan separately from the form catalogue and pass the root
`editingIdentity` with the field and collection contexts. Forward each applicable
intent exactly once using the documented adapters. See the [editor bindings](contracts/editor-bindings.md)
and [application validation](contracts/application-validation.md).

An action selection is not a save authorization. The consumer must check current
permissions, call `session.submit(plan)` and handle the result. A ready submission
still requires server validation and authoritative handling. Do not publish a
successful save merely because an action callback was admitted.

For an exact DECIMAL field, keep canonical values as strings (for example,
`1234.50`). A localized editor with locale `es-ES` accepts the regional decimal
separator (for example, `1234,50`); browser tests must enter localized text but
assert canonical values in document state and submission. Language and locale
are independent. See [regional formatting](../internationalization/contracts/regional-formatting.md)
and [decimal validation](contracts/decimal-validation.md).

## 3. Extend or compose manually

Use `FormSlot` for application content inside a declarative layout, honoring its
provided `readOnly` context. Use `SemanticField` (`aur-field`) for an independently
placed field. Use `PasswordField` for ephemeral password entry, outside the ordinary
document state; never put the password in a draft or diagnostic. See the [manual
page guide](../composition/manual-page-composition-guide.md) and [field configuration guide](field-configuration-guide.md).

## Run the verified independent example

This section requires the repository checkout. An isolated consumer kit omits
the historical example source and QA reports; the inline form above and public
contracts remain available without them.

The complete [consumer source (repository reference)](https://github.com/alxarafe/angular-ui-runtime/tree/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/examples/independent-consumer/) is retained as a
small disposable documentation/QA example, not built by the runtime workspace or
shipped as an AUR package. It uses the public facade, installed APF archives and
the five unchanged official theme definitions, plus an application-owned optional
control. Its fixtures are synthetic. The source and locked dependency files are
preserved byte-for-byte from the independent acceptance on 16 December 2026.

The historical runner deliberately requires the exact verified clean AUR commit
and an example directory outside that checkout. To reproduce the recorded result,
from a checkout containing this guide (with the historical commit available), use
Git, Python 3, Bash, Docker and internet access for the initial toolchain setup:

```bash
BASE=65120233950c04f35ce20d4aedcadde49473032e
REPLAY=$(mktemp -d)
cp -a docs/examples/independent-consumer "$REPLAY/consumer"
git worktree add --detach "$REPLAY/runtime" "$BASE"
(cd "$REPLAY/runtime" && python3 "$REPLAY/consumer/check.py")
```

The historical runner builds the original seven packages and verifies source provenance, installs
those exact archives using strict peer dependencies and the locked toolchain,
compiles the standalone Angular consumer, and exercises four Chromium scenarios
in desktop and mobile configurations. It needs no host Node.js or npm. Expected
historical result: eight passing tests. Evidence remains in the temporary runtime
worktree under `artifacts/diagnostics/AUR-CTR-09-ACCEPTANCE-004-*`. Retain the
worktree until evidence review is complete. These commands reproduce the old
acceptance, not verify the current HEAD or a published release.

See the [acceptance report (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md) for tested scope,
limitations and provenance. This historical replay does not establish registry availability or autonomous Showcase startup. For the published beta, see [Getting started](../getting-started/getting-started.md).
