# Consumer internationalization guide

AUR-I18N-006 consolidates the existing public API. English and Spanish are the
official languages. Other languages belong to consumers; French below is a partial
QA example, not a distributed catalog. Start with the
[internationalization contract](contracts/internationalization.md) for admission,
precedence and fallback rules, and [regional formatting](contracts/regional-formatting.md)
for exactness and temporal policies.

## Configure language and locale

Import `provideAurI18n`, `AurI18n` and `AurFormatter` from
`@alxarafe/ui-runtime`. Add `...provideAurI18n({ language: 'es', locale: 'en-GB' })`
to application providers. Without configuration the defaults are `en` and `en-GB`.
Call `setLanguage('en')` to change messages and independently `setLocale('es-ES')`
to change regional presentation. English/es-ES, Spanish/en-GB, French/fr-FR and
English/hi-IN are supported combinations; neither setter changes the other.

## Add languages, extensions and overrides

Supply `catalogs` in the provider options for initial registration, or call
`registerCatalog(catalog)` after bootstrap. `updateCatalog` replaces an existing
registration completely. A minimal consumer-owned catalog is:

```ts
import type { AurCatalog } from '@alxarafe/ui-runtime';

const french: AurCatalog = {
    id: 'consumer.fr',
    namespace: 'consumer',
    language: 'fr',
    messages: {
        label: 'Commande {name}',
        selected: { one: '{count} commande', other: '{count} commandes' },
    },
};
```

This shape is compiled and exercised by `apps/testbed/src/external-i18n.ts` against
the installed APF. Initial French registration and zero/two plural operands are
also tested in `tests/i18n.test.mjs`. Resolve `consumer.label` with named parameters
and `consumer.selected` with a numeric `count`. Parameters are interpolated once;
putting a message ID in a parameter does not translate it recursively. This is a
small named-parameter/cardinal-plural contract, not ICU MessageFormat.

Partial catalogs fall back per key to English. Extensions should own separate
namespaces and registration IDs. To override an overlapping local key, provide a
higher safe-integer `priority` and explicitly list that key in `overrides`. Equal
priority collisions fail. Registration order does not decide the winner. Failed
registration publishes no keys. The French probe overrides its action caption and
adds an independent `extension` namespace. The APF browser test also registers
`aur.grid.next` as "Page suivante" in a consumer-owned partial French `aur` catalog;
the previous-page caption still falls back to English. This happens after package
installation, without rebuilding AUR. Use the same registration API for other `aur` keys.

## Load catalogs asynchronously

Keep transport outside AUR: await a consumer-owned promise, validate through
`registerCatalog`, and handle rejection in the consumer UI. Existing message
signals update when registration succeeds. Selecting French before the request
finishes displays English fallbacks; failure leaves those fallbacks intact.

Capture the requested language in the request/catalog, rather than reading the
current language when the request completes. Registering an old response must not
call `setLanguage`: the user's latest selection stays authoritative. Deduplicate
registration IDs, cache successful requests, and implement cancellation/retries in
the consumer. Registration is atomic per catalog, not across several catalogs.
The deferred APF probe explicitly resolves or rejects a promise and exercises a
French response arriving after Spanish and English selections, without network
services or timing-dependent sleeps.

## Consumer labels and external translation systems

Treat the external system as the single source of language. An Angular `effect`
can read its language signal and call `i18n.setLanguage(sourceLanguage())`.
For observable APIs, subscribe once and unsubscribe on destruction. Configure
locale from a separate preference. Avoid a reciprocal subscription that writes AUR
language changes back into the external source. The compiled probe demonstrates
this one-way bridge and counts writes to detect synchronization loops.

ngx-translate or Transloco can conceptually supply that source signal or stream;
the consumer adapter maps their language notifications to `setLanguage` and their
translated labels to AUR inputs. Neither library is required or installed. This
verifies the adapter boundary, not a certification of either third-party library.

Labels, menu items, actions, help, projected text and custom display values are
final consumer strings. Recompute their input objects/strings when the external
system changes; do not use language as a view key. The probe translates its own
label, menu and action simultaneously with AUR presentation. Never send a resolved
string through a second translation pass.

## Validation, feedback and external messages

Keep validation results and binding snapshots stable across language changes.
Render their semantic alternatives as described in the
[validation/feedback contract](contracts/internationalization.md#semantic-validation-and-feedback-aur-i18n-004).
Do not rerun validators or bind the session because language changed.

External messages are literal unless the producer supplies `messageDescriptor`.
`i18n.feedback({ message: 'aur.i18n.greeting' })` retains that exact literal.
An explicit descriptor opts into semantic resolution, including named parameters,
plurals and fallback. Keep the compatibility English `message` alongside it.
Do not render both semantic and legacy alternatives. Codes are classification
values, not translation identifiers.

## Regional and custom components

Use `AurFormatter.value` for reactive exact INTEGER, DECIMAL, currency, percent,
DATE, TIME and DATETIME presentation, or `AurFormattedValue` in templates. Explicit
currency, percent input semantics and DATETIME zone policy are mandatory. Use
`formatAurValue` outside Angular with an explicit locale. Custom consumer text can
be supplied through grid `displayValues`, including an intentionally empty string.
Never parse this presentation back into editor or document values.

An external renderer can inject `AurI18n` and `AurFormatter`, register its own
namespace, and retain the signals returned by `message` and `value`. The APF probe
keeps the extension and its DOM mounted while its catalog and locale change.
Use only package exports; no repository source imports. The regional scenario
combines a form, dirty DocumentSession/raw draft, validation, selected/paged grid
and pending save. The existing menu/feedback scenes cover their richer interaction
contracts without creating another application. Preserve the existing
[form composition](../forms/contracts/form-composition.md),
[editor binding](../forms/contracts/editor-bindings.md) and
[grid composition](../composition/contracts/grid-composition.md) contracts when adapting labels.
External themes follow [theme package integration](../themes/contracts/theme-package-v1.md#internationalization);
semantic producers retain the [document validation](../forms/contracts/document-validation.md)
and [scalar validation](../forms/contracts/scalar-validation.md) contracts.

## Isolation and limitations

Configure `provideAurI18n` at each independent application or child injector
boundary. Without local providers children inherit the parent instance. The probe
includes an independently configured Spanish/en-GB child; catalog and language
changes in its parent do not affect it. Unit tests also cover independent roots.
Destroy consumer effects/subscriptions with their owner.

Consumers own document `lang`/`dir`, persistence, request ordering, translations,
accessible names for custom labels, fonts and remote errors. AUR supplies no HTTP
loader, automatic detection, regional input parsing, arbitrary exception
translation, currency conversion or extra official languages. Browser-owned
controls/dialogs and Intl/ICU punctuation, locale data and zone history are host
responsibilities. Unsupported exact formatting falls back to canonical strings;
see the regional contract for resource bounds and capability requirements.
