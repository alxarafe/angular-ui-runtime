# Integrating AUR with an AI coding assistant

This is a consumer guide, not a specification for generating a new UI engine.
Use the installed public Angular Package Format (APF) declarations and the
linked contracts as the authority for signatures. Do not infer an API from a
private implementation, screenshot, historical proposal or another UI library.

## 1. Establish the exact distribution

For an isolated consumer kit, verify `KIT-SHA256SUMS` and `SHA256SUMS` and retain `DOCUMENTATION-COMMIT` and `DISTRIBUTION-AUTHORITY`. Repository-only examples, design and historical QA links may not be present in the kit; consult the repository at the recorded documentation revision when needed. The installed archives and included public contracts remain the consumer API authority.

All eight packages of the first public beta `0.9.0-beta.1` are available on npm. Public archive integrity and strict standard/minimal installations were verified; this is not 1.0 acceptance.

| Package | Current version |
| --- | --- |
| `@alxarafe/aur` | `0.9.0-beta.1` |
| `@alxarafe/aur-minimal` | `0.9.0-beta.1` |
| `@alxarafe/ui-runtime` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-default` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-alternative` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-cyberpunk` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-vintage` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-high-contrast` | `0.9.0-beta.1` |

Use a compatible Angular 22 application. The repository builds with Docker;
see [installation](getting-started.md) and [distribution](contracts/aur-distribution.md).
Obtain the eight archives from one identified build, verify their checksums and
retain the source commit and lockfile. Choose the standard facade for all five themes, or the minimal facade for Default and selected additional themes. For local archives include the entire required dependency closure from the same distribution.
For example, with all eight verified archives in an otherwise empty vendor directory:

```bash
npm install --strict-peer-deps ./vendor/aur/*.tgz
```

Run this in the consumer's Node/npm environment, not the runtime checkout.
Do not bypass peers, silently change pins or use source aliases. For normal consumption, prefer the published registry distribution:

```bash
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

For a selective installation use `@alxarafe/aur-minimal@0.9.0-beta.1` instead and declare desired additional themes by their exact version. Retain the consumer lockfile and verify the actual installed versions.

See the [consumer toolchain guide](consumer-toolchain.md) for verified historical
configurations and conditional strict-resolution workarounds.

## 2. Bootstrap and select themes

Use the facade as the normal public import root. The standard facade reexports the four additional official definitions and CSS paths. With the minimal facade, declare additional themes directly and import from their own public roots.

```ts
import { provideAur, ALTERNATIVE_THEME, CYBERPUNK_THEME, VINTAGE_THEME, HIGH_CONTRAST_THEME } from '@alxarafe/aur';

export const providers = [
    provideAur({ themes: [ALTERNATIVE_THEME, CYBERPUNK_THEME, VINTAGE_THEME, HIGH_CONTRAST_THEME] }),
];
```

Use these providers in the application configuration. Do not also register
`provideThemeRuntime` in the same injector. Load global CSS in this order:

```css
@import '@alxarafe/aur/theme.css';
@import '@alxarafe/aur/alternative.css';
@import '@alxarafe/aur/cyberpunk.css';
@import '@alxarafe/aur/vintage.css';
@import '@alxarafe/aur/high-contrast.css';
```

Consumer CSS follows these imports. Do not modify official theme objects or
rely on their private selectors. Inject `ThemeService` and call `activate(id)`
with a registered theme ID. Inject `AurI18n` and call `setLanguage('es')` and
`setLocale('es-ES')` independently. These are live settings, not reasons to
recreate the document or page. The application owns preference persistence and
allowed choices. See [internationalization](internationalization-guide.md) and
[theme specialization](presentation-specialization-guide.md).

## 3. Choose the smallest composition

Start with the [form quickstart](form-quickstart.md) for a complete minimal
controlled form and the [field guide](field-configuration-guide.md) for field
artifacts and value policies. The retained [independent consumer](examples/independent-consumer/)
contains complete source, dependency locks and historical reproduction steps.
It demonstrates automatic, mixed and manual pages with installed public packages.
Its historical acceptance is not acceptance of a later release candidate. The
example source is repository-only and is intentionally absent from an isolated
consumer kit; use the inline guides and installed public types instead.

- Automatic: use `FormComposition` with a `FormDefinition`, typed paths and
  renderer contexts. Handle `fieldChange` and echo the exact value into the
  application-owned context. Use `ThemeScope` outside an existing themed shell.
- Mixed: use `FormSlot` with a declared slot in the form layout; honor its
  read-only context. Do not create a second field engine for projected content.
- Manual: use `SemanticField` (`aur-field`) with its public field definition and
  renderer context. Use `fieldEdit` for the lossless input channel when needed.
  The [manual page guide](manual-page-composition-guide.md) provides complete
  examples of each approach, including `PasswordField`.

For a manual login, use a native form and the separate `PasswordField` with an
accessible label and `autocomplete="current-password"`. Consume with `takeValue()`
according to the password contract and clear on cancellation. Never put secrets
in document state, generic action parameters, logs, diagnostics or persistence.
Authentication, authorization, session management and navigation belong to the
application. Use synthetic credentials in demonstrations.

## 4. Preserve document state and validation

For a business draft use `DocumentSession`, `bindDocumentEditor` and the public
intent adapters rather than a parallel mutable model. Bind the snapshot's
contexts, collection contexts where applicable and `editingIdentity`. Forward
applicable field and collection intents once. Preserve typed paths, stable row
keys, absence, null, raw editing inputs and exact numeric strings. Do not convert
large integers or exact decimals to JavaScript Number or parse formatted DOM text.

Use the same validation plan for editing and submission. A local ready result
is not authorization or persistence. Call `session.submit(plan)` under the
consumer's current permission policy and handle authoritative success, rejection,
conflict and readback using the documented session contract. Retain the draft on
rejection; permit correction and explicit retry only under the operation policy.
See [editor bindings](contracts/editor-bindings.md), [application validation](contracts/application-validation.md)
and [document state](contracts/document-state.md) for the actual signatures and
complete lifecycle examples.

## 5. Dispatch declarative business actions

Use named parameter bindings on the effective form action definition. For
example, an enabled `calculateTransport` action can declare a parameter named
`weight` with path `[{ kind: 'property', name: 'weight' }]` to an admitted
field. The complete shipment definition is in the [action contract](contracts/document-actions.md).
Resolve synchronously on the existing admitted `actionSelected` ID:

```ts
import { resolveDocumentAction } from '@alxarafe/aur';

// Inside the consumer handler; definition, actionId, session and plan are current.
const result = resolveDocumentAction({ definition, actionId, state: session.state, plan });
if (result.kind === 'ready') {
    // Dispatch result.intent.inputs through the consumer's registered operation.
} else {
    // Present the structured diagnostics; do not dispatch.
}
```

This fragment is not a transport implementation. The consumer maps the ID to an
allowed operation and correlates each attempt with the originating session,
document revision and request identity. Send only the declared exact inputs.
On success, apply returned draft edits through existing public state adapters;
for a persisted operation use the submission/readback lifecycle instead. On
rejection preserve the draft and present field/general feedback. Ignore stale
responses and prevent duplicate invocation according to the operation policy.
An unknown outcome is not proof that retry is safe. A related-record action uses
application navigation and the existing draft lifecycle, not an AUR router.

Use `resolveDetailGridAction` for admitted collection/row origins with current
context and stable keys. List action selections are identity-only; do not treat
them as document parameter intents. Do not invent inline list-row presentation
ports or a generic response engine. Required, nullable and deferred parameter
policies are specified in the action contract. The backend must independently
validate permissions and inputs.

## 6. Check ownership and limits

| Owner | Responsibility |
| --- | --- |
| Application | Definitions, data, effective permissions, business rules, transport, navigation, feedback policy and persistence |
| AUR | Semantic UI, editing contracts, local validation, action admission and public state utilities |
| Theme | Presentation through implemented public ports and tokens |
| Backend | Authoritative validation, authorization, operation execution and persistence |

Use [public API status](api-overview.md) and the [architecture](architecture/theme-presentation.md)
for supported capabilities. A proposed port or a private testbed component is not
an available public API. A CSS token or projecting frame is not proof of full
structural replacement. Do not introduce executable metadata, private imports,
consumer-specific runtime changes or automatic external calls. If a needed
capability is absent, record the gap and propose a separate upstream change.
The beta API may change before 1.0; do not promise stable API compatibility.

## 7. Independent acceptance before release

For the exact candidate, create a fresh Angular consumer outside the runtime
workspace using only public instructions, public declarations and the supplied
archives. An AI-assisted consumer must not inspect runtime source or borrow
private testbed implementation. Record its instructions, resulting source,
lockfile, package hashes, toolchain, build and browser evidence. Exercise:

- Automatic, mixed and manual pages, exact edits and read-only/disabled policy.
- Local validation, authoritative save success/rejection, correction/retry and cancellation.
- Parameterized lookup, stale response protection and related-record navigation.
- All five official themes, live language/locale changes, keyboard/focus and responsive layout.
- Masked ephemeral password entry and application-owned session/navigation.

Use [Showcase](https://github.com/alxarafe/aur-showcase) as a separate consumer
reference, not as a required runtime dependency. Record any unmet criteria and
report them rather than inventing APIs or weakening assertions. Historical
examples and successful compilation alone do not establish release acceptance,
visual approval or accessibility conformance. Final installed-consumer acceptance remains a release gate. Historical assisted
acceptance does not establish successful autonomous integration.

## Consumer presentation and document protection

Use the existing discard and navigation protection APIs rather than implementing
parallel session guards. Pass the browser target explicitly to
`protectBeforeUnload(session, window)` and dispose the returned cleanup on owner
destruction; omit the target during SSR.

For application-owned CSS, `--aur-*` tokens are optional overrides, not resolved
palette values. Follow the [consumer token examples](contracts/design-tokens.md#consumer-owned-components)
and review every supported theme visually, especially foreground/background
contrast. Passing functional browser tests does not establish visual acceptance.
