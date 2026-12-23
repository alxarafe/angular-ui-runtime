# Reactive internationalization

AUR-I18N-002 introduces optional, native internationalization infrastructure.
AUR-I18N-003 completes English and Spanish catalog coverage for runtime component
presentation and all five supplied themes. AUR-I18N-004 adds semantic validation,
diagnostic and feedback-binding messages. Exact values and consumer-owned strings
remain unchanged. AUR-I18N-005 adds explicit [regional presentation](regional-formatting.md)
using the independent locale signal. There is no automatic persistence.

## Public API and defaults

Import `AurI18n`, `provideAurI18n`, `AurCatalog`, `AurMessage`,
`AurMessageDescriptor`, `AurMessageParameters`, `AurPluralCategory`,
`AurI18nOptions`, `AUR_EN_CATALOG` and `AUR_ES_CATALOG` from
`@alxarafe/ui-runtime`. Themes and applications must not import repository source
paths. Angular remains a peer dependency; no translation package is required.

`AurI18n` is provided in the application root. Existing applications need no new
providers. Its readonly `language` and `locale` signals initially contain `en`
and `en-GB`. `setLanguage(tag)` and `setLocale(tag)` are independent: neither
setter changes the other signal, even when the locale was not configured.

```ts
const i18n = inject(AurI18n);
const greeting = i18n.message({
    id: 'aur.i18n.greeting',
    parameters: { name: 'Ada' },
});
i18n.setLanguage('es'); // greeting() becomes "Hola, Ada."
i18n.setLocale('es-ES');
```

`translate(descriptor)` reads signals, so calls in templates or `computed` are
reactive. A previously returned string is a snapshot. `message(descriptor)`
returns a computed readonly signal. Pass `message(() => descriptor)` when the
descriptor itself depends on signals. Plain descriptor objects remain caller-owned;
replace them reactively rather than mutating them in place.

## Configuration and isolation

```ts
providers: provideAurI18n({ language: 'es-MX', locale: 'en-GB' });
```

Use these providers at an application or child injector boundary to create an
independent instance. Without local providers, children inherit their parent's
service. Language, locale and catalog changes do not cross independent instances.
There is no global mutable registry. Configuration catalogs are copied when the
provider is created; their contents cannot subsequently be altered by the caller.

Tags are validated with `Intl.getCanonicalLocales`. Locale retains the canonical
tag, including Unicode extensions. Language uses `Intl.Locale.baseName` (language,
script and region, without extensions). Invalid tags throw before state changes;
a valid tag without a catalog is allowed. No locale is guessed from the browser.

## Catalog ownership, namespaces and precedence

```ts
const catalog: AurCatalog = {
    id: 'application.en',
    namespace: 'application.orders',
    language: 'en',
    messages: {
        welcome: 'Welcome, {name}.',
        selected: { one: '{count} order', other: '{count} orders' },
    },
};
i18n.registerCatalog(catalog);
```

Registration IDs identify owners and are unique within an instance. A catalog
contains one namespace and one language; use separate IDs for each language.
Namespaces, IDs and local keys consist of dot-separated segments starting with an
ASCII letter, followed by ASCII letters, digits, underscores or hyphens. The full
message ID is `namespace + '.' + localKey`. Runtime messages use `aur.*`; themes,
external components and applications should use their own namespaces.

`registerCatalog` adds a new registration. `updateCatalog` requires an existing
ID and replaces the entire registration, including its language and namespace.
To extend partially, register a separate layer containing only additional keys.
Replacement removes omitted keys from that registration. There is no removal API
in this phase. Messages and plural branches are defensively copied and frozen.

Priority defaults to zero and must be a safe integer. Built-in catalogs have
priority -100. For the same full message ID and normalized language:

- Disjoint keys coexist and provide partial extensions.
- Equal-priority overlapping keys always fail, even with an override declaration.
- A higher-priority layer wins only when its `overrides` explicitly lists the
  overlapping local key. Otherwise the collision fails.
- Override entries must be unique and name a message supplied by that layer.
- A declaration may precede the lower layer; resolution is independent of
  registration or import order. Collision checks also apply when lower layers
  are registered later.

For example, an application can override a representative runtime greeting with
`namespace: 'aur'`, `messages: { 'i18n.greeting': 'Welcome, {name}.' }`,
`priority: 10`, and `overrides: ['i18n.greeting']`.

All registration and replacement operations validate the resulting registry before
publishing a change. Failed changes leave previous translations intact. An
existing message signal reacts to successful registration and updates. Configuration
rejects duplicate IDs, including built-in IDs; override built-ins using a separate
registration ID rather than replacing their registration implicitly.

## Fallback

Resolution checks the full message ID in this order:

1. Exact normalized language variant, such as `es-MX`.
2. Base language, such as `es` (script-specific intermediate fallbacks are not added).
3. English (`en`).
4. The descriptor's explicit English `fallback`, if supplied.
5. The deterministic marker `[full.message.id]`.

Duplicate candidates are skipped. Catalog priority is evaluated within each
language; an English override never outranks an available Spanish translation.
Fallback is per message, so partial catalogs work. English source strings are
never translation identifiers. Invalid semantic IDs throw instead of rendering a
marker. An intentionally empty translation or fallback remains empty.

## Parameters and plurals

Parameters are named string, number or boolean values. `{name}` placeholders may
be reordered and repeated. Unicode values pass through unchanged. Missing named
parameters remain visibly unresolved (`{name}`); inherited properties are ignored.
Substitution is one pass, so parameter contents are not recursively interpreted.
There is no code evaluation, HTML parsing or sanitization bypass. Render results
through Angular text interpolation; consumers remain responsible for any explicit
HTML sinks they introduce.

A plural message is an object requiring `other` and optionally containing `zero`,
`one`, `two`, `few`, and `many`. Unknown categories or non-string branches fail
registration. The descriptor's finite numeric `count` is the cardinal plural
operand and is also interpolated as `{count}`, taking precedence over a parameter
of that name. Missing count selects `other`; missing selected category also uses
`other`. Counts and numeric parameters use ordinary string conversion, not regional
number formatting. Negative and fractional finite counts are accepted by
`Intl.PluralRules`; non-finite plural counts throw.

Rules use the language of the catalog that actually supplied the message, not the
active locale or the originally requested language. Thus an Arabic request falling
back to an English message uses English plural rules. The explicit English text
fallback is a plain string, not an ICU expression or plural object.

```ts
const text = i18n.message({ id: 'application.orders.selected', count: 2 });
```

## External integration and responsibilities

A consumer can call `setLanguage` when its own translation system changes and
independently call `setLocale` when regional preferences change. Its own labels,
help, server messages and projected content remain final strings managed by the
consumer. AUR does not reinterpret these strings as keys or translate opaque
values. External systems may also supply AUR catalogs through the public API.

The runtime owns catalog validation, deterministic resolution and reactive state.
The consumer owns synchronization, loading/order of asynchronous requests,
application text, document `lang`/`dir`, persistence and locale preferences. This
phase adds no async loading, automatic language detection or persistence.

Changing these signals does not activate a theme, change component identities or
emit document edits. Runtime components and themes read translations in place,
preserving focus, component instances and visual state. The repository-local
`/default-theme/?scenario=i18n` APF probe demonstrates translation changes while retaining its
component-owned draft, input DOM and focus without i18n providers.

## Verification

Unit tests cover defaults, independent locale, normalization, fallback, partial
catalogs, dynamic updates, atomic collisions, overrides, snapshots, interpolation,
English/Spanish/Arabic plurals, fallback plural rules and injector isolation.
The browser probe verifies the root-provided service through the installed APF
package. Existing disposable consumers and regression suites remain unchanged.
Follow the [verification policy (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/verification-policy.md): focused Docker tests
and applicable final `./bin/check`, which includes the Node suite and packaging.

## Data boundary guarantees

Message maps, plural branches and parameter maps are read as own data properties,
including non-enumerable properties. Symbol keys and accessors are rejected before
publication (or before interpolation for parameters); getters are not invoked.
Snapshots of message maps and plural branches have null prototypes, so inherited
properties cannot supply plural categories or retain mutable hidden references.
Parameters must contain only primitive strings, numbers or booleans. Objects and
functions are rejected rather than coerced through user-defined `toString` methods.
Placeholder names follow `[A-Za-z_][A-Za-z0-9_]*`; own `__proto__`, `constructor`
and `toString` parameters are ordinary data, while inherited properties are ignored.
Replacement values such as `$&` and `$1` remain literal.

Message data contracts live in a framework-independent module. Pure validators
can use `import type { AurMessageDescriptor } from '@alxarafe/ui-runtime'` without
loading Angular at runtime; they must not inject or call the translation service.
The descriptor carries data only, and presentation resolves it later. Existing
validation and feedback contracts accept optional semantic descriptors as described below.

The APF browser probe also includes an external component that registers its own
English namespace and loads a Spanish catalog after the active language changes.
This verifies late fallback replacement through public APIs without modifying a
theme package or recreating the editor component.

Selecting a plural category for a supplied count requires language data supported
by the host's `Intl.PluralRules`. Resolution throws explicitly when those rules
are unavailable instead of silently using the host's default language. This check
runs only when plural rules are actually needed: importing AUR, registering valid
catalog data, plain-string translation and selecting `other` without a count do
not require that language's plural data. A valid active language without a catalog
still uses the normal fallback chain. Applications targeting additional plural
languages must ensure deployment environments include the corresponding Intl data.

## Component and theme coverage (AUR-I18N-003)

Both built-in catalogs now contain 192 keys: 89 original component/theme presentation keys,
two infrastructure examples, 93 validation/diagnostic/binding keys and one opt-in
regional selection summary key, plus two unplaced-field group legends, one field clear label,
two compact list summary keys and two application-validation feedback keys.
Key, plural-branch and named-parameter parity are checked automatically. See the
[coverage audit and exceptions (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-components.md).

The runtime catalogs include shared `aur.value.*` states and `aur.menu.*`,
`aur.form.*`, `aur.grid.*`, `aur.editor.*`, `aur.feedback.*` presentation messages.
Theme-only meanings use `aur.theme.default.*` and `aur.theme.cyberpunk.*`. The
Alternative and High Contrast remain CSS-only and inherit Default's translated
presentations. Vintage inherits translated Default artifacts where it has no
override. All password presentations receive the consumer-translated label in
their value-free context. Keeping these messages in the runtime's default catalogs avoids a new
provider requirement or a registration side effect when a theme is selected.
Themes inject `AurI18n` exclusively from the runtime's public APF entry point.

Explicit consumer labels, action captions, empty labels, query apply labels,
messages and projected content remain final strings. They are never treated as
translation keys. Updating such inputs preserves the renderer type and DOM.
`FeedbackSummary.label` retains its existing English input default and string
contract; its unbound visual default is translated. An explicit binding wins even
when it equals the original English default. Its `labelPath` callback also retains
priority. Feedback bodies without descriptors remain literal. Bodies with explicit
descriptors are resolved at presentation, along with headings, source captions,
wrappers and navigation result text.

For example, after `i18n.setLanguage('es')`, register a regional extension:

```ts
i18n.registerCatalog({
    id: 'application.es-MX',
    namespace: 'aur',
    language: 'es-MX',
    messages: { 'grid.next': 'Página siguiente de resultados' },
});
i18n.setLanguage('es-MX');
```

This late regional key updates already mounted pagers. To override an existing
key in the same language, supply a higher priority and an explicit `overrides`
list as described above. No theme, document session or component needs rebuilding.
Do not use a language key as a component/view identity.

### Intentionally empty presentation overrides

Optional `emptyLabel` and `applyLabel` captions and grid row/collection messages
accept any string, including empty or whitespace-only strings. For captions, only
omission selects the translated default; empty messages display no feedback. Required
identities and accessible table/column/row/query-input labels remain nonempty.
Optional layout tab/section/group headings also preserve an explicit empty string;
only an absent label falls back to its ID. Generated action-group names use the
complete generic "Actions"/"Acciones" message when a heading is blank, without
exposing its ID or producing a dangling grammatical fragment. Explicitly blank
FeedbackSummary labels keep their existing priority. Consumers remain responsible
for meaningful accessible names where they deliberately suppress captions.

## Semantic validation and feedback (AUR-I18N-004)

`ValidationIssue`, `DefinitionDiagnostic`, `PatternDiagnostic`,
`DocumentStructureDiagnostic`, `DocumentSaveIssue` and `EditorFeedback` accept
`messageDescriptor?: AurMessageDescriptor`. AUR producers supply explicit, stable
semantic IDs, parameters when needed, and English fallbacks. Codes are classification
tokens, not catalog keys: INTEGER, DECIMAL and temporal minimum failures have
different message IDs even though all use code `minimum`. English strings are
never searched to discover a translation. The existing `source`, `code`, `path`,
`message`, state, precedence and issue ordering retain their meanings and values.

Validators create immutable message data and English `message` strings. They do
not import Angular, inject services, read a language, maintain a catalog registry
or resolve translations. Pure validation runs without Angular even through document
validation and definition prevalidation. Pattern validation does not invoke a regex
engine to construct descriptors. Parameters are ordinary exact primitive values;
no document values, bounds, private pattern sources or row keys are regionally
formatted. Existing messages deliberately do not expose bounds or field values.

`AurFeedbackMessage` is a data-only presentation contract containing `message`,
optional `messageDescriptor` and optional `source`. `AurI18n.feedback(item)` resolves
the descriptor once (or retains the literal message), then formats an optional
source using the existing source and wrapper catalogs. The body is a parameter,
never recursively translated. Internal source tokens are `local`, `application`,
`server`, `deferred`, `definition`; only their displayed captions change language.

Bindings preserve each descriptor and code in `EditorFeedback`. Field contexts,
grid rows and detail collections add optional `feedbackMessages` arrays, preserving
individual semantic messages through aggregation and local-error visibility policy.
When present, this array is the semantic alternative to `feedback` or `message`;
an empty array intentionally renders no messages. Existing string arrays and joined
English strings remain available for pure and legacy consumers. Do not copy resolved
strings back into descriptors or render both alternatives. Root/object feedback is
retained in the aggregate snapshot for `FeedbackSummary`; no object editor or new
object validation rules are introduced. Deferred checks retain their technical
reason/path contract; the binding attaches the semantic pending message. Detailed
pattern diagnostic descriptors remain available in validation results.

Form field hosts, selectors, detail grids and `FeedbackSummary` resolve semantic
messages reactively. Retain the binding snapshot and change `AurI18n.language`;
do not rerun `bindDocumentEditor` because of a language change. Navigation status
retains its semantic ID, so a failed reveal can change language without another
reveal. Language/catalog updates never submit, validate, request server confirmation,
edit a session, advance revision, mark dirty, emit intents or replace components.
Existing focus, drafts, errors and pending save state are preserved.

### Generated row labels

`GridRow.labelDescriptor?: AurMessageDescriptor` explicitly identifies semantic
labels. `bindDocumentEditor` preserves its English `Row {key}` output and attaches
`aur.grid.generatedRow` with the exact key as a parameter. Presentation resolves
it to `Fila {key}` in Spanish; keys and event targets are never translated.
`DocumentBindingOptions.collections[id].rowLabel?: (row: DocumentRow) => string`
supplies a literal consumer label and suppresses the generated descriptor. A literal
label equal to `Row {key}` remains literal. There is no text-based origin inference.
Accessible grid row labels retain their existing nonempty admission requirement;
empty labels are still allowed only at boundaries that already permit them (for
example optional captions and field labels). Direct grid producers opt in explicitly
with `labelDescriptor`; without it, their label always remains literal. A producer
replacing a generated label with consumer text must omit its generated descriptor.

### External producers and compatibility

External server/adapter/application messages remain literal by default, including
messages whose codes match AUR codes or whose bodies resemble message IDs. Only
an explicitly supplied descriptor opts into translation. External descriptors use
the ordinary catalog, parameter, plural and fallback contract. Save rejection
snapshots copy and freeze descriptor/parameter data, retaining it through bindings.
They read the named descriptor members even when non-enumerable or inherited,
and normalize own parameter copies to enumerable data so JSON round trips retain
the same meaning, plural count and exact values. Inherited parameter entries are
still ignored, as in ordinary interpolation; parameter accessors remain unsupported
and are never invoked by snapshot copying.
No translation service or language dependency is added to `DocumentSession`.

All additions are optional for external and legacy producers. Existing consumers
can continue reading English strings. AUR-produced issues now have an additional
enumerable `messageDescriptor` member; feedback also retains optional codes, and
binding contexts contain semantic alternatives and generated label descriptors.
Consequently JSON serialization, exact object-key assertions, deep equality against
old expected literals and snapshots of whole results observably include more data.
Update those expectations or explicitly project the legacy fields. Do not hide
semantic data in non-enumerable properties: spread, aggregation and serialization
must preserve it. Successful validation envelopes and descriptor-free external
save issues keep their previous shapes. Descriptors are data, not cached language
strings, and no versions or dependencies change.

See the [validation and feedback audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-feedback.md) for
coverage, verification and the residual-text classification.

## Consumer integration evidence (AUR-I18N-006)

See the [consumer guide](../internationalization-guide.md) for executable public-API
patterns and the [readiness audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-readiness.md) for
consolidated coverage and accepted limits. External adapters, French examples and
asynchronous transport remain consumer-owned; this consolidation adds no API.
