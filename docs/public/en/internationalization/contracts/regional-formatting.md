# Exact regional presentation (AUR-I18N-005)

Storage, editing and presentation are separate boundaries. Document values remain
exact canonical strings; existing editors, drafts, validators and backend exchange
contracts are unchanged. This API never parses regional input, changes a document,
converts currencies, infers a type from text or authorizes rounding.

## Public API

Import from `@alxarafe/ui-runtime`:

- `formatAurValue(value: string, locale: string, format: AurValueFormat): string`
  is pure and has no Angular dependency. Locale is mandatory; no OS default is used.
- `AurFormatter.format(value, format)` reads `AurI18n.locale()` reactively in
  templates and computations. `AurFormatter.value(valueOrCallback, formatOrCallback)`
  returns a computed readonly signal, following the `AurI18n.message` convention.
- `AurFormattedValue` (`aur-formatted-value`) has required `value` and `format`
  inputs, renders text only, and emits no events. Themes and external presentation
  renderers can use it without changing their canonical editors.

`AurI18n` still starts with language `en` and locale `en-GB`. Language and locale
setters remain independent. `provideAurI18n({ locale: 'es-ES' })` configures both
the local i18n instance and its formatter; child providers isolate them from their
parents. There is no second locale state, global mutable cache, implicit detection
or asynchronous request. Plain options are caller-owned; use a callback over a
signal when options change, rather than mutating objects in place.

```ts
// English presentation, independent of the active message language.
formatAurValue('18446744073709551615', 'en-GB', { kind: 'integer' });
// 18,446,744,073,709,551,615
formatAurValue('1234.5000', 'es-ES', { kind: 'decimal' });
// 1.234,5000 (Spanish regional presentation; canonical editing stays 1234.5000)
const formatter = inject(AurFormatter);
const amount = formatter.value('1234.5000', { kind: 'decimal' });
inject(AurI18n).setLocale('es-ES'); // amount() updates; setLanguage is independent.
```

```html
<aur-formatted-value
  [value]="'0.1250'"
  [format]="{ kind: 'percent', input: 'ratio' }"
/>
```

## Numeric options and precision

`AurValueFormat` is a discriminated union:

| Kind | Required semantics | Additional options |
| --- | --- | --- |
| `integer` | Canonical INTEGER text | `useGrouping`, `numberingSystem`, `minimumFractionDigits` |
| `decimal` | Canonical DECIMAL text | Numeric options plus `allowExponent` |
| `currency` | Explicit three-letter Intl currency code | Decimal options plus `currencyDisplay`: `symbol`, `narrowSymbol`, `code`, `name`; `precision`, `currencyPosition` |
| `percent` | `input: 'ratio'` or `'percentage'` | Decimal options |
| `date` | Gregorian DATE profile | `numberingSystem`, `month`: `2-digit`, `short`, `long` |
| `time` | Local TIME profile | `numberingSystem`, `hourCycle`: `h11`, `h12`, `h23`, `h24` |
| `datetime` | Offset-instant DATETIME profile and explicit zone policy | Date/clock options; see below |

Defaults are grouping enabled, exponent syntax disabled, no requested numeric
padding, currency symbol, long Gregorian month and the explicit locale's hour cycle.
`minimumFractionDigits` is padding only, an integer from 0 through 100. No maximum
fraction, significant-digit, compact/scientific-notation or rounding option is
exposed. Unknown options, malformed locales, invalid currencies, ambiguous percent
semantics, absent datetime policies and invalid zones are programming errors.
The pure API requires one primitive locale string, not an Intl locale-preference
array; it never silently chooses one element from an array.

INTEGER uses BigInt, including all 4096-character admitted inputs. Negative zero
is retained separately. Plus signs and redundant integer leading zeros are lexical
editing details, not required presentation padding. Document strings never change.

DECIMAL retains the represented fractional scale after an explicitly allowed
exponent is applied, including trailing zeros and negative zero. Only the bounded
exponent metadata is converted to Number, never the decimal value. Modern Intl
accepts exact mathematical strings. AUR explicitly sets minimum and maximum
fractions to the required scale, then decodes the resulting localized numeric parts
and verifies the exact value, scale and negative sign. Older engines which coerce
strings to Number, produce infinity or otherwise lose precision fail this check
and return the original canonical string.

Currency does not perform exchange or choose a currency from locale/language.
Its usual minor units may add padding, but cannot remove source precision:
JPY `1.1234` retains four fractional digits; EUR `1` may display `1.00`; KWD `1.2`
may display `1.200`. Currency codes accepted by Intl need not be current currencies.

Currency `precision` is an additional non-negative integer (default zero) on top of
Intl's currency minor units. For EUR, `precision: 2` pads to at least four decimals;
for JPY it pads to at least two. The effective displayed scale is the maximum of
the significant fractional scale (excluding trailing zeros), `minimumFractionDigits`
and minor units plus `precision`. Thus EUR `2000.0000` displays two decimal places
by default, or four with `precision: 2`. Excess significant digits remain visible;
no rounding or mutation of the stored string occurs. A requested currency scale
over 100 is a configuration error. DECIMAL and percent formatting retain their
existing represented-scale semantics.

`currencyPosition` defaults to `auto` (the locale's complete Intl pattern).
`before` and `after` place the currency label logically before or after the numeric
magnitude, retaining the sign, localized digits and separators. Existing matching
Intl placement is preserved; a relocated label uses nonbreaking spacing. Logical
order is distinct from physical placement in bidirectional text. Theme editors can
choose physical control placement independently. These options format values only;
editor validation and persistence are unchanged.

Percent `ratio` applies the exact decimal shift of two places (0.1250 → 12.50 %).
`percentage` already expresses a percentage (12.50 → 12.50 %); its Intl operand
is adjusted exactly before formatting. Both conversions use decimal digits and
bounded exponent arithmetic, with no floating-point multiplication.

## Temporal profiles and zones

DATE is a civil Gregorian date in years 0001..9999. It is assembled with explicit
UTC setters (including `setUTCFullYear`, avoiding the Date constructor's 1900
interpretation of years below 100). Locale does not move the civil day. TIME is a
clock without a zone, anchored to an internal fixed civil day and formatted in UTC.
Neither uses the machine's zone or native browser date/time input presentation.

The current DATETIME profile requires `Z` or an explicit offset up to ±14:00.
There is no zone-free DATETIME profile or document zone ID to infer. Callers must
choose one of:

```ts
{ kind: 'datetime', zone: 'preserve-offset' }
{ kind: 'datetime', zone: 'convert', timeZone: 'Europe/Madrid' }
```

Preservation formats the original civil date/clock and appends the original technical
offset token. Conversion computes the exact instant from the existing 100 ns tick
representation, then uses the explicitly named IANA zone or UTC, including its DST
rules and an Intl offset label. A conversion whose resulting civil year lies outside
0001..9999 returns the original. No machine zone or implicit UTC conversion is used.

Intl.DateTimeFormat supplies calendar order, punctuation, hour cycle, day periods,
digits and offset labels. Its native fractional-second option is limited to 1..3.
AUR retains the original 1..7 fraction digits separately and substitutes the full
localized fraction into the corresponding `formatToParts` slot. Date holds only
the exactly representable whole milliseconds within the admitted year range, never
the original sub-millisecond precision. If the necessary fractional slot is absent
or unsupported, AUR returns the canonical value instead of truncating it. Gregorian
calendar is explicit even when the locale carries another calendar extension.
Internal offset-label or parts capabilities that are absent also select canonical
fallback; a requested hour cycle must be honored. Invalid consumer zone identifiers
still reject as configuration errors. Engines must provide baseline Intl support.
Repeated local hours are disambiguated by the source offset. A clock falling in an
IANA spring gap is not parsed as a wall time in that zone: its explicit source offset
already defines the instant. Conversion displays the corresponding valid local clock.

## Resource bounds and fallback

Numeric admission reuses AUR's 4096-character input and ±4096 exponent work policy.
Expansion is checked before allocation and bounded to 8192 digits. Localized numeric
scale is limited to 100 and may be lower on older Intl implementations. Unsupported
scales, numerical magnitudes, numbering systems, locales or exact textual-number
capabilities return the original string unchanged. Invalid canonical values and raw
drafts also pass through unchanged; this is presentation, not a validity certificate.
Temporal inputs have their existing fixed size limits. Unknown valid locales do
not fall through to the host's default locale. Intl-supported regional variants use
Intl's normal explicit-locale negotiation. ICU punctuation, spacing, names and zone
history may vary across environments; AUR verifies numeric exactness rather than
assuming one ICU version's strings. No dependency or polyfill is installed.

## Components and compatibility

`GridColumn.valueFormat?: AurValueFormat` explicitly opts a column into formatting.
ListGrid formats display text only. Optional `GridRow.displayValues` provides
consumer text per immediate field, with priority even for empty strings. No names,
labels or values are inspected to infer semantic types.

`GridColumn.money` is an alternative to `valueFormat` for monetary display. It
accepts the shared money options with a fixed currency code or `currency: { field:
'currency' }`, referring to an immediate own property of each row's `values` (the
currency property need not be a visible column). The normal currency minor units,
additional `precision`, `currencyPosition` and `currencyDisplay` use the shared
monetary profile. Do not combine `money` and `valueFormat` on one column.
An absent, null, malformed or unrepresentable referenced currency leaves the
canonical text unformatted; the list never guesses a currency, validates an amount,
converts it or changes row identity. `displayValues` remains the explicit override.

For calculated or standalone values, pass a resolved monetary profile's `format`
to `AurFormattedValue` or `AurFormatter`; calculations remain consumer-owned.

DetailGrid preserves its canonical editor. For explicitly formatted read-only
cells it adds a separate regional text surface. Without a consumer override,
absent/null/raw document slots do not gain a formatted value. An own `displayValues`
entry explicitly supplies a literal read-only presentation independently of
`valueFormat` and the underlying slot type, including boolean, null, absent, raw and
empty values. It is not parsed or formatted, and an empty string remains empty.
Admission checks all own string-keyed entries, including non-enumerable entries.
For a lossless DECIMAL editor with a document monetary binding, no additional
regional text is appended: the editor already owns the monetary presentation.
This also prevents unresolved document currencies from displaying stale column
metadata. An explicit consumer `displayValues` override retains priority.
Editable cells stay canonical. Neither regional nor custom display text feeds back
into field intents, values, comparison, sorting, paging or filtering.

A detail column may explicitly declare `displayOnly: true` for a calculated or
projected value. The runtime renders one formatted text surface instead of an
editor, including the accessible cell name and existing help/feedback. This
option is independent of temporary document locks and makes the column read-only
for all cell edit, touch and paging intents. The value retains the same stable
cell reveal target, without an additional sequential tab stop. Unresolved
monetary bindings and raw/absent slots never gain a guessed currency; an explicit
`displayValues` entry still takes precedence. The default editor path remains
unchanged when the option is omitted. Calculations remain consumer-owned.

`ListGrid.regionalCounts` defaults to false. When enabled it formats selection and
paging integers with the shared locale; plural selection still uses the original
numeric count. Other existing message parameters and feedback count captions retain
their established language-only/string contracts. Applications can use AurFormatter
for their own counters. Existing theme editors and native date/time controls are
intentionally unchanged. No producer must add formatting metadata to keep working.

Locale updates read presentation signals only. They neither replace component or
session identities nor validate, submit, emit intents, request data, change revision,
dirty state, drafts, focus, selection or pending-save state. Keeping the same rows
and keys preserves grid identity; consumers must not sort by formatted strings.

## Evidence

`tests/value-format.test.mjs` measures real textual-number precision, grouping,
non-Latin numbering, extreme bounds, currency units, both percent meanings, temporal
profiles, DST, injector isolation, simulated legacy Intl precision loss and independent
host timezones. The installed-APF regional fixture exercises all five themes on
desktop/mobile, retains all element references, focus/caret, canonical inputs,
session/save snapshots, validation-read counters, functional outputs and requests
through en-GB, es-ES, hi-IN and ar-EG. Follow the
[verification policy (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/verification-policy.md): focused tests and applicable
final `./bin/check`, exclusively in the repository's ephemeral Docker workflow.

Standards: [ECMA-402 exact mathematical values](https://tc39.es/ecma402/#sec-tointlmathematicalvalue)
and [DateTimeFormat](https://tc39.es/ecma402/#datetimeformat-objects). Supported
Node and Chromium behavior is measured by the tests, rather than inferred from
TypeScript's narrower numeric overload declarations.

## Final contractual and precision review

Review of `1d26b30` against `main` reproduced three defects before correction:
DetailGrid suppressed explicit custom read-only text without format metadata or
for non-string slots; custom display admission ignored non-enumerable entries;
and unavailable internal temporal Intl capabilities could throw instead of returning
the original value. Regression tests cover each case. The fixes preserve canonical
editors and functional state and add no new public options or document metadata.
Locale validation also rejects non-string inputs consistently with its public type.

Additional independent cases cross-check negative zero, exponent scale, high-precision
currency and ratio/percentage equivalence in four locales and four numbering systems,
including astral digits. Separate UTC instant anchors verify leap-day, month/year and
offset rollovers, DST gaps/overlaps and seven fractional digits. Extreme-input probes
check bounded operands before Intl calls. The APF browser fixture now verifies actual
list/detail formatted output and explicit custom null/absent/raw/empty presentations,
along with unchanged list values/paging, canonical inputs, DOM, focus, selection,
validation reads, subscriptions, requests and pending saves across the five themes.

## Consumer integration evidence (AUR-I18N-006)

See the [consumer guide](../internationalization-guide.md) for executable public-API
patterns and the [readiness audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-readiness.md) for
consolidated coverage and accepted limits. External adapters, French examples and
asynchronous transport remain consumer-owned; this consolidation adds no API.

## Monetary profile (AUR-MONEY-001B)

`createAurMoneyProfile(options, policy)` resolves a known currency into a regional
currency format and an existing `DecimalFieldDefinition`. Both use the same minor
unit resolver. A fixed currency is supplied explicitly; an application may also
resolve a currency from its document before calling this function. This does not
introduce a MONEY artifact, editor, document value type or currency selector.

```ts
const price = createAurMoneyProfile(
    { currency: 'EUR', precision: 2, currencyPosition: 'after' },
    { required: true, nullable: false, allowExponent: false },
);
// price.scale === 4
// price.definition is an ordinary DECIMAL definition with constraints.scale === 4.
// price.format can be used in AurFormattedValue or a grid column.
```

The monetary `precision` is additional fractional places, not DECIMAL's total
significant digit constraint. The latter remains available in `policy.constraints`.
A separate scale constraint is rejected rather than silently overriding the
currency-derived scale. DECIMAL validation uses normalized mathematical scale:
trailing zeroes are accepted and the original exact string is retained. Nonzero
fractional digits beyond the scale are invalid; there is no automatic rounding.
Formatting remains lossless even for a value that does not pass validation.
Presence, nullability, bounds and exponent policy remain DECIMAL responsibilities.
The profile accepts Intl currency codes, which do not by themselves prove that a
currency is currently in circulation. The caller owns currency eligibility and
re-resolution when a document's currency changes; no amount conversion occurs.

## Document currency source (AUR-MONEY-001C)

`resolveAurMoneyProfile(options, policy, document)` accepts either a fixed currency
code or a typed absolute `ValuePath` pointing to an existing currency field.
Pass the current editing snapshot (for example `session.state.current`):

```ts
const resolution = resolveAurMoneyProfile(
    { currency: { path: [{ kind: 'property', name: 'currency' }] }, precision: 2 },
    { required: true, nullable: false, allowExponent: false },
    session.state.current,
);
if (resolution.kind === 'resolved') {
    // Use resolution.profile.definition and resolution.profile.format together.
}
```

A row reference uses its stable key rather than a positional index. A missing
path, non-field target, absent value, raw edit, null or malformed code yields an
explicit unresolved result. No fallback currency is applied. A raw currency
edit must be resolved by the application before a profile can be derived.
Re-resolve after changes to the current document; this function is a pure
snapshot projection, not a subscription. Existing amounts remain untouched and
must be revalidated against the resolved profile. Currency eligibility, option
loading and transport remain consumer-owned. This step does not yet bind a
MONEY editor or dynamically update an existing document validation plan.
