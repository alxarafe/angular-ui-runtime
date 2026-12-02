# Component and theme internationalization audit

AUR-I18N-003 covers runtime-owned component presentation and the five supplied
APF themes. Both `AUR_EN_CATALOG` and `AUR_ES_CATALOG` contain **91 keys**: 89
presentation keys and the two AUR-I18N-002 infrastructure examples. These catalogs
are complete for this phase. They do not claim coverage of generated validation,
diagnostic or feedback-binding messages (AUR-I18N-004).

## Inventory

Paths in the first table are relative to `projects/ui-runtime/src/`.

| File / component | Translated presentation |
| --- | --- |
| `structure/theme-outlets.ts` / ThemeShellOutlet | Overflow toggle, region name and close action |
| `menu/menu-view.ts` | No owned linguistic literals; menus and items retain consumer labels |
| `form/form-composition.ts` / FormComposition | Form/tab/section action groups, tablist name, empty form/tab/section/group messages |
| `grid/grid.ts` / ListGrid | Query group and default apply action, selection summaries and range anchor, loading, selection columns, row controls, empty state, pagination names/buttons/summary |
| `grid/grid.ts` / DetailGrid | Row action heading, add/remove/reorder actions and accessible names, empty state, cell/row label composition and duplicate-row ordinals |
| `editor/document-input.ts` / DocumentInput | Draft/date/time labels, option paging, loading, absent/null/empty operations and accessible names, absence/draft/null/unknown/value state captions |
| `editor/document-control.ts` / DocumentControl | Lossless fallback notice, exact-value label and placeholder, typed option presentation |
| `selector/choice-selector.ts` / ChoiceSelector | Uses translated DocumentInput presentation; external page labels, errors and option labels stay literal |
| `feedback/feedback-summary.ts` / FeedbackSummary | Default heading/root label, error/deferred regions and counts, empty states, focus action, navigation result status, source captions and message wrappers |
| `form/form-outlets.ts`, `form/default-form-presentation.ts`, `form/form-slot.ts` | No owned linguistic literals; help, feedback, labels and projected content remain consumer text |

| Theme | Files / coverage |
| --- | --- |
| Default | `src/structure.ts`: navigation region; `src/fields.ts`, `src/enum.html`: ENUM state placeholders, current-value prefix and empty-string presentation |
| Alternative | `src/boolean.html`: unset/yes/no labels, reusing shared `aur.value.*` keys; internal tokens and boolean outputs unchanged |
| Cyberpunk | `src/shell.html`: optional-tools accessible name |
| Vintage | No own linguistic text; inherits translated default artifacts |
| High Contrast | No own linguistic text; panel projects content and remaining artifacts inherit translated defaults |

All themes import the service from `@alxarafe/ui-runtime`. No theme registration
side effect, additional provider or internal source import is introduced. Shared
meanings use the same keys; only theme-specific meanings use `aur.theme.*` keys.

## Consumer priority and identity

Explicit labels, messages, custom actions, empty labels and query apply labels
remain final text. The built-in catalogs never reinterpret a consumer string as a
key. ENUM values and option IDs, boolean values, row keys, form IDs and projected
content retain their original semantics. English source wording is preserved for
existing component defaults. Spanish uses complete messages with named parameters;
selection summaries use cardinal plural branches.

The FeedbackSummary input retains its existing English default for compatibility;
an input transform records whether the consumer supplied it. Its displayed default
is translated only when unbound, so an explicit `Document feedback` remains
literal. The input's readable/writable value contract stays `string`.

Duplicate row names are still disambiguated by presentation ordinals, not by
exposing opaque row keys. If a consumer override drops the label parameter and
would cause a repeated candidate, a nonlinguistic numeric suffix guarantees
termination and distinct accessible names. This is a component robustness fix,
not a change to catalog precedence or document identity.

Language/catalog reads are confined to presentation bindings and computations.
They do not change theme resolution, component types, loop track identities or
DocumentSession. Query/paging/range identity excludes translated labels. The QA
language toolbar is opt-in (`?i18n=1`) and absent from ordinary regression scenes.

## Systematic residual-text audit

Reviewed all TypeScript and HTML under `projects/ui-runtime/src` and
`packages/themes/{default,alternative,cyberpunk,vintage,high-contrast}/src`, plus
CSS generated-content declarations. Searches covered literal text nodes,
`aria-label`, `title`, placeholders, string-returning methods, message assignments,
label concatenation, loading/empty/action wording and ARIA bindings. Matches were
classified as follows:

| Residual category | Files / examples | Disposition |
| --- | --- | --- |
| AUR-I18N-004: generated validation/diagnostic messages | `validation/validate-field.ts`, `validation/validate-document.ts`: required/type/constraint/pattern/structural messages | Deliberately unchanged |
| AUR-I18N-004: feedback bindings | `editor/document-bindings.ts`: `Authoritative check pending.`, source/message aggregation | Deliberately unchanged; no binding or EditorFeedback contract change |
| Binding-generated row captions | `editor/document-bindings.ts`: `Row {key}` | A final `GridRow.label` produced by a pure projection, not a feedback message. Kept literal at the component boundary; localization needs an explicit binding-presentation contract decision |
| Developer diagnostics | Exceptions in theme admission, form/grid/selector/menu validation, state, slots and editor bindings | Technical errors, not AUR-rendered component captions |
| Technical tokens | Selectors, theme/artifact IDs, route/path/row keys, ARIA roles and values (`page`, `true`, `polite`), DOM IDs/references, CSS classes and data attributes | Must remain stable and untranslated |
| Document values | Exact numeric/temporal/UUID/Base64/ENUM text, raw drafts, `true`/`false` values in typed option descriptions | Preserved verbatim; no regional formatting or coercion |
| Consumer text | Context labels/help/feedback, navigation/menu/action labels, grid columns/rows, selector options/current/page/error, projected slots/regions | Remains literal and reactive |
| Nonlinguistic presentation | Null marker `—`, separators, punctuation and numeric collision suffixes | Language-neutral symbols; no catalog necessary |
| Fixtures | `apps/testbed`, `tests/fixtures`, disposable consumer and test assertions | Synthetic consumer-owned English scenarios; not distributed catalogs |
| Catalog data | `i18n/catalog-messages.ts` | The single intended location of runtime/theme linguistic defaults |

No untranslated runtime-owned interface wording remains within the phase scope.
A browser-native date/time popup or beforeunload confirmation remains owned by the
browser. Discard dialogs in QA are consumer fixtures, not runtime dialogs.

## Evidence and limits

- Unit parity checks compare key sets, plural branches and placeholder names, and
  resolve every message in both languages with Unicode parameters.
- Unit grid checks preserve exact values and range anchors across language changes
  and exercise malformed row-label overrides without looping.
- Existing English assertions remain intact. Manual unit injectors explicitly
  provide isolated i18n services; actual applications retain root-provided defaults.
- APF browser scenes exercise all five themes in desktop and mobile, both language
  directions, late catalogs, fallback, loading, empty states, exact drafts,
  option/value states, consumer label updates, explicit label priority and long
  Spanish text. Identity checks compare every element under the QA root, focused
  node and selection range, root component and DocumentSession references, and
  independent state/event snapshots.
- Validation results and message bodies remain English where supplied by the
  existing validators/bindings. Translation of these results is reserved for
  AUR-I18N-004. No versions, dependencies or regional value formatters change.

## Acceptance review additions

The review found that optional empty captions/messages were rejected as identities and
empty layout headings were replaced through truthiness fallback. Admission now
checks optional captions as strings, and heading fallback uses omission rather
than truthiness. A shared unnamed-action message avoids grammar fragments for
blank contextual headings. Catalog coverage is now 91 keys per language.
Regression tests cover empty grid/query captions, blank summary/layout headings,
valid ARIA reference targets, node/focus/selection retention and late catalog
updates. Nonempty required identities/accessible labels remain enforced.

Default STRING/NUMBER/DATE/TIME/BOOLEAN/BINARY renderers do not need the translation
service: only DefaultEnumRenderer injects it. A package-level regression preserves
manual number-renderer construction without an i18n provider.

`Row {key}` is **not** a validation or feedback diagnostic. It cannot be translated
by a component without guessing whether a final context label came from a binding
or a consumer. It remains a documented binding-output limitation, requiring an
explicit pure presentation hook/descriptor decision in later binding work. No
hidden metadata or Angular dependency is added to the pure projection to disguise
this boundary. It is not counted as translated component-owned text.
