# Validation and feedback internationalization audit

> Historical phase audit. Current consolidated coverage is 187 keys per official
> language; see the [AUR-I18N-006 readiness audit](internationalization-readiness.md).

AUR-I18N-004 completes the validation, diagnostic and binding exceptions recorded
in [AUR-I18N-003](internationalization-components.md). English and Spanish catalogs
each contain **182 keys**, including **91 new keys**. All new messages are complete
strings; none needs plural selection. Existing plural messages retain their branches.
Catalog tests enforce exact key, placeholder and plural-branch parity.

## Producer and propagation inventory

| Producer | Coverage |
| --- | --- |
| Presence | Required property and explicit null rejection |
| BOOLEAN / exact text | Boolean slots and parameterized semantic type |
| INTEGER | Syntax, capacity, bounds, divisibility, input and constraint limits |
| DECIMAL | Syntax/exponent policy, bounds, precision, scale, divisibility and work limits |
| STRING / TEXT / Unicode | Scalar length, isolated surrogates, constraints and counters |
| ENUM / BINARY / UUID | Choices/catalogues, Base64 and UUID profiles |
| DATE / TIME / DATETIME | Temporal profiles, precision, bound declarations and violations |
| Patterns | Local mismatch, malformed metadata, server-only, unsupported syntax and source/prefix/repetition/input limits |
| Definition diagnostics | Required metadata, unsupported constraints, capacity and empty effective domains |
| Document structure | Every STATE node problem, request/root/plan shape, field/object/collection plans, row schemas, kind mismatch, missing/unknown properties, cycles and depth |
| Bindings | Deferred pending message, exact generated row labels, code/descriptor propagation and source-aware aggregates |
| Presentation | Fields, selectors, collection/row/cell feedback, aggregate root/object feedback, FeedbackSummary and retained navigation status |

The pure helpers produce explicit semantic IDs, frozen parameters and English
fallbacks. They contain no Angular dependency or active-language state. Existing
English messages and codes are preserved. No new bounds/value interpolation or
regional formatting is introduced. Deferred obligations without message text keep
their existing reason/path shape; their binding presentation has a descriptor.

## Verification

`tests/i18n-validation.test.mjs` covers all semantic field families, required/null
and type variants, numeric/temporal/text constraints, exact parameters, diagnostic
families, serialized descriptors, shared-code meanings, external literal/semantic
messages, nested objects, row/collection/cell propagation and visibility filtering.
It also tests late catalogs, language/key fallback, single-pass interpolation,
pending saves, detached external parameters and retained navigation results.
A separate Node process rejects Angular/service imports while executing field
and document validators. The existing pattern test rejects regex execution.

Validation metadata read counters detect actual validator execution, rather than
only checking that a wrapper was not called. Tests retain the same validation
result through English → Spanish → English and compare session/save references,
revision, dirty state, raw drafts, codes, paths, feedback and subscription events.
An adapter dispatch counter detects additional submissions during pending saves.

The installed APF browser fixture exercises the five themes on desktop and mobile,
actual summary reveal/focus, row labels, field/row/collection aggregates, source
captions, deferred checks, late catalogs and fallback. It compares all DOM element
identities, focused input/caret, root owner/session identity, full state/validation
snapshots and event counters. A field metadata getter counts validation reads;
network request observation detects additional requests during language changes.
The testbed remains repository-local and excluded from npm. Follow the
[verification policy](verification-policy.md): focused tests and applicable final
`./bin/check`, exclusively in ephemeral Docker containers.

## Residual-text classification

Searches cover message construction and assignment, feedback arrays, return strings,
template literals, generated row labels, templates, accessible names, theme HTML
and CSS content. All user-facing AUR-owned text in this scope has semantic metadata.

| Remaining text | Classification and reason |
| --- | --- |
| Exceptions in validator request/path admission, STATE, bindings, theme/form/grid/menu/selector admission | Developer programming diagnostics; thrown exceptions, not rendered validation issues |
| `required`, `minimum`, `server-pattern`, node kinds, source tokens, paths, row keys, DOM IDs/classes/ARIA tokens | Technical identifiers; remain stable |
| Exact decimal/integer/temporal/UUID/Base64/ENUM values, raw drafts and typed option values | Document values; never translated or regionally formatted |
| Server errors, adapter text, selector errors, query messages and consumer labels/help/actions/projected content without descriptors | External or consumer text; literal by default |
| English `message`, `feedback` and joined `message` compatibility projections, including `Row ` and pending-check text | Intentional English pure/legacy representations; semantic alternatives accompany generated presentation |
| Catalog strings in `validation/messages.ts` and `i18n/catalog-messages.ts` | Intended English/Spanish message data |
| Testbed labels, assertions and fixtures | Repository-local consumer scenarios, excluded from npm |
| Numeric suffixes, punctuation, separators and `—` | Nonlinguistic presentation |
| Native date/time popups and beforeunload dialogs | Browser-owned presentation |

There are no remaining user-facing AUR validation/diagnostic/binding exceptions.
There is no new object-rule engine, translator for arbitrary exception text,
asynchronous catalog loader or regional document-value formatter. Custom external
producers must supply descriptors explicitly. Direct readers of English compatibility
strings must opt into semantic presentation to react to language changes.

## Final contractual review

Review of `d7be815` against `main` found two related snapshot defects: object spread
discarded non-enumerable/inherited descriptor metadata, and non-enumerable own
parameters disappeared from JSON. Rejection snapshots now explicitly copy named
metadata and publish enumerable parameter copies, without invoking parameter
accessors or retaining parameter prototypes. Regression cases cover plural counts
(including zero), empty and parameterized fallbacks, hidden/inherited metadata,
exact Unicode/numeric text, JSON round trips and unchanged rejection state.

Additional regressions reject Angular imports while loading pure bindings, sessions
and grid admission as well as field/document validators; compare all 89 original
English validation/diagnostic templates with an independent fixture extracted from
`main`; preserve literal consumer row labels equal to the generated English label;
and check definition-diagnostic deduplication, blocked submissions and committed
reconciliation across languages. The Spanish pending-check caption now uses the
natural wording "Comprobación del servidor pendiente." Catalog counts remain 182
per language. Presentation metadata does not participate in validation precedence,
save eligibility, authoritative confirmation, topology reconciliation or the existing
source/code/path/English-message diagnostic deduplication predicate.
