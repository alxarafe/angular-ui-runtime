# Internationalization readiness for 0.9.0 — AUR-I18N-006

## Scope and baseline

Baseline `05f1269` includes AUR-I18N-005 and its final correction `daacb33`.
The preceding infrastructure (`d6e119c`, `45b70b1`), component/theme coverage
(`3875bfc`, `b6c77d4`) and semantic feedback (`d7be815`, `3c1b7f5`) are integrated.
No standalone AUR-I18N-001 record is present in the tracked tree or named commit
history; its inventory concerns are reviewed through the later component and
feedback audits and their residual-text classifications. This is a historical
traceability limit, not evidence of a separate integration run.

This task changes consumer fixtures,
regression evidence and documentation only. No package version, dependency, public
API, DocumentSession, validation semantics or official catalog changes.

## Consolidated capabilities and API

English and Spanish have **190 matching keys each**, including runtime, five-theme,
validation, diagnostic and feedback messages. Earlier audits' 91/182 counts describe
their historical phase, not current coverage. The regional selection message added
by AUR-I18N-005, the two AUR-I18N-UNPLACED-001 legends and the two monetary
validation messages from AUR-MONEY-001E1 account for the current total. Parity tests compare keys, plural
branches and placeholders and resolve all messages with Unicode parameters.
Spanish uses complete messages, named parameters and cardinal plurals; the existing
Spanish server-pending wording is retained. English pure/legacy messages remain
compatibility projections, not keys inferred from their text.

The consolidated surface is `AurI18n`, `provideAurI18n`, catalog/message/descriptor
contracts and official catalogs; `AurFeedbackMessage`; `AurFormatter`,
`formatAurValue`, `AurFormattedValue` and `AurValueFormat`. Optional semantic
feedback/row descriptors and explicit grid formatting/custom displays retain their
existing contracts. There are no additions in this task.

## Integration evidence

| Concern | Executable evidence |
| --- | --- |
| Defaults, normalization, deterministic partial catalogs/overrides, atomic rejection, roots/children | `tests/i18n.test.mjs` |
| Initial consumer French, named parameters, French zero/two plurals, independent regional combinations | Added unit integration case in that suite |
| External language source, translated consumer label/menu/action, AUR English fallback, literal and explicit semantic external messages, no recursive translation | `external-i18n.spec.mjs` and compiled `external-i18n.ts` |
| Delayed French success/failure, English→French→Spanish→English during pending load, latest selection retained, retry and atomic invalid catalog rejection | Same deferred APF scenario; no remote loader dependency |
| Consumer-owned partial French AUR caption, English fallback, extension namespace, reactive formatter, mounted state and child isolation | Same installed-APF scenario |
| Form, dirty session/raw draft, validation, grid/paging, focus/caret, pending save, unchanged counters/requests/DOM | Reused regional scenario plus external integration assertions |
| Full menu interaction and state, grid selection, translated validation and navigation | Existing `i18n-components.spec.mjs`, grid/menu suites and feedback browser scenes |
| Exact INTEGER/DECIMAL, currency, percent, DATE/TIME/DATETIME and custom displays | `value-format.test.mjs`, `regional.spec.mjs` |
| Five theme APFs, desktop/mobile, accessible names/references and translated presentation | Existing i18n component/feedback/regional browser suites |
| Pure producers/formatters without Angular or global mutable registry; English compatibility | Unit import guards, descriptor fixtures, parity and original English-message regression suites |

All fixture AUR imports use `@alxarafe/ui-runtime`. The disposable testbed installs
built archives and verifies package paths and preserved lockfiles before Angular
compilation. French stays in repository-local fixtures excluded from npm. The
external extension is compiled into that consumer using installed APF exports;
it is not a newly published extension package. Third-party translator libraries
are represented by the minimal external source, not installed or certified.

## Cross-cutting audit and residual text

Review combines the [component/theme inventory](internationalization-components.md),
[semantic feedback inventory](internationalization-feedback.md) and
[precision review](../public/en/internationalization/contracts/regional-formatting.md#final-contractual-and-precision-review).
These remain the detailed authoritative evidence rather than duplicated contracts.
The consumer guide links the form, editor, grid, validation and extension boundaries
through their existing internationalization and regional contracts.

| Text class | Disposition |
| --- | --- |
| Runtime/theme user messages, including ARIA captions | English/Spanish catalogs and reactive descriptors; no known uncovered owned caption |
| Pure producer English messages and joined legacy projections | Deliberately retained for compatibility; presentation uses semantic alternatives |
| Consumer labels/menu/actions/help, external errors, projected content | Consumer responsibility; literal unless explicitly described |
| Document values, raw drafts, row keys, codes, IDs, roles and source tokens | Stable data/technical identifiers; never translated |
| Thrown admission/configuration exceptions | Developer diagnostics, outside rendered user-message contract |
| Symbols/separators and numeric duplicate-name suffixes | Nonlinguistic presentation |
| Testbed instructions and synthetic data | Consumer QA fixtures, not distributed UI text |
| Native input controls, unload dialogs, Intl names/punctuation | Browser/Intl ownership |

Numeric and temporal presentation retain exact canonical values or return them
unchanged when host capabilities cannot preserve precision. No locale input parsing,
value conversion, validation rerun or session edit is introduced. Accessible names
remain nonempty where required, translated ARIA references retain their IDs, and
explicit empty optional captions retain their documented priority. This is automated
coverage, not a new assistive-technology or visual certification.

## Disposition for 0.9

- **Blocking defects:** none identified by this consolidation; the required Docker
  validation gates passed.
- **Accepted 0.9 limits:** English/Spanish official catalogs; exact/base/English
  fallback; named parameters/cardinal plurals rather than ICU; no catalog removal;
  atomicity per registration; direct legacy-string readers retain English.
- **Consumer responsibilities:** third-party adapters, additional catalogs, loading,
  caching, retries, deduplication/cancellation, locale preferences, persistence,
  document language/direction, accessible custom labels and trusted HTML sinks.
- **Browser/Intl limits:** supported language/plural/numbering/zone data, ICU spelling
  and punctuation, browser-native controls and bounded exact-format capabilities.
  Canonical fallback is intentional; unsupported plural rules can reject counts.
- **Future improvements:** optional ecosystem adapter examples, broader accessibility
  and browser certification, further consumer language coverage. No significant
  functional expansion is required or implemented here.

The internationalization surface is ready for the planned 0.9 consolidation
within the accepted limits above. This does not certify the whole product or change
its declared prerelease versions. For later aur-showcase integration, consume the
built archives, adopt one authoritative language source, configure locale separately,
keep labels and transport in the application, and reuse the deferred French and
pending-state scenarios. No other repository was modified.

## Verification

Current verification follows the [verification policy](verification-policy.md):
focused Docker tests, applicable final `./bin/check`, and `git diff --check`.
The historical results below record the commands actually run at the time.
The full check also verifies formatting, production APF build, archive contents,
disposable Angular consumer, package compatibility and Chromium desktop/mobile QA.
Results: `./bin/test` passed all 410 unit/contract tests. `./bin/check` passed
lockfile installation, formatting, TypeScript, all 410 unit/contract tests, production
runtime and five-theme builds, package verification, disposable consumer build,
six compatibility combinations, five expected historical peer rejections, and
254 Chromium cases (127 desktop, 127 mobile). After the full gate, the final
French AUR-caption assertion was added to the browser test only; the two external
scenarios were rerun against the same built APFs in Docker and passed all four
desktop/mobile cases without rebuilding the packages. `git diff --check` and the
complete diff review passed. No publication is implied.

## Unplaced field legends (AUR-I18N-UNPLACED-001)

Resolves the two FormComposition literals identified by AUR-THEME-DESIGN-002.
`aur.form.fields` retains "Fields" in English and uses "Campos" in Spanish;
`aur.form.additionalFields` retains "Additional fields" and uses "Campos adicionales".
Both official catalogs contained 185 keys at this phase. The existing fieldset and legend
resolve these messages through AurI18n without changing placement, exclusions,
IDs, accessible references or DocumentSession.

The APF browser regression covers absent layouts, partially placed fields, fully
placed layouts, empty forms and excluded fields; default English, Spanish, dynamic
language changes and consumer catalog overrides. It retains DOM identity, focus,
selection, exact drafts, values and field/action/visual-state event outputs.
Existing document/feedback regressions additionally retain session snapshots and
validation counters across language changes. Catalog parity checks cover both keys.
