# Public API and feature status

This document summarizes the **implemented** API of the current AUR source tree. The authoritative runtime exports are in `projects/ui-runtime/src/public-api.ts`; the normal consumer entry point is the APF facade `@alxarafe/aur`, which reexports `@alxarafe/aur-minimal` and the four additional official theme definitions. The minimal facade reexports runtime and Default and owns `provideAur()`. Internal design contracts may also describe future 1.0 requirements; a stated target is not necessarily implemented.

Inventory source review (AUR-10): `4082f179fb81a6dbc07454c73d1aaa05b04f8b01`. Implementation status is distinct from acceptance evidence. The [presentation inventory](../themes/theme-presentation.md#extension-point-inventory) records the current substitution boundaries; specialized contracts define detailed semantics.

## Architecture and responsibilities

AUR contains presentation components, theme resolution, layout composition, document editing primitives, and local validation. Its public API does **not** prescribe a backend or application domain. Consuming applications adapt business data to AUR's public types, own integration and persistence, and decide when and how to run validation.

## Theme and presentation

See [theme presentation architecture](../themes/theme-presentation.md) for the
approved evolution, ownership boundaries and the distinction between implemented
extension points and future replaceable presentations. Current API details below
do not imply that every internal visual composition can be replaced.

| Public API | Use |
| --- | --- |
| `provideAur()` | Normal facade setup with packaged Default; independent injector configuration |
| `provideThemeRuntime()` | Register a complete default theme and any optional themes in Angular providers |
| `ThemeRegistry` | Immutable, validated theme catalog |
| `providePresentationFamilies()` | Optional local specialization using the same theme resolver |
| `ThemeScope` | Independent active theme scope with retained application content |
| `ThemeService` | Read/activate the effective theme through an Angular signal |
| `ThemeResolver` | Resolve artifacts, optional controls, frames, semantic icons and controlled editor presentations |
| `ThemeShellOutlet`, `ThemeNavigationOutlet`, `ThemePanelOutlet` | Compose theme-specific structural components around application-owned views |
| `ThemeDefinition`, `THEME_ARTIFACTS`, `ThemeArtifact` | Theme authoring contract and the 15 required structural/field artifact identifiers |

Eleven field identifiers are supported: `BOOLEAN`, `STRING`, `TEXT`, `INTEGER`, `DECIMAL`, `UUID`, `DATE`, `TIME`, `DATETIME`, `ENUM`, and `BINARY`. Alongside `shell`, `navigation`, and `panel`, these and the dedicated `field.PASSWORD` projection form the 15 mandatory default-theme artifacts. `PASSWORD` is not a document value or an ordinary `FieldArtifact`; see [password field](../forms/contracts/password-field.md). Application-provided complete defaults are supported; the separate default visual theme is optional for runtime installation but mandatory if the application has no other complete default.

`ThemeDefinition` exposes `id`, `cssClass` and optional `overrides`, `components`, `controls`, `icons`, `editors` and `presentationFamilies` maps. The optional `fieldFrame` shorthand resolves through the same family map. See the [specialization guide](../themes/presentation-specialization-guide.md) for implemented projecting and typed slots and remaining structural work. The 15 mandatory artifacts, three projecting frames, 13 controlled editor keys and 53 official semantic icon names are separate inventories, not interchangeable ports. A partial theme overrides selected artifacts; other artifacts resolve directly from `default`. CSS-only themes are supported. Theme registration is static at application bootstrap; AUR does not download arbitrary new packages or replace compiled code dynamically in a running application.

Optional per-instance controls are declarative and preserve semantic/domain compatibility; they are not a general-purpose widget marketplace. `ThemeService.activate(id)` selects a known theme and returns `true`; an unknown theme returns `false` and selects `default`.

### Controlled editor presentations

`ThemeDefinition.editors`, `EDITOR_KEYS`, `ThemeResolver.resolveEditor`,
`AurEditorPresentationOutlet`, `AurEditorValuePresentation` and
`AurEditorRendererOutlet` provide a controlled value-presentation boundary.
The 13 keys cover eleven field types, `choice-selector` and `optional-control`.
The packaged Default exports a complete `DEFAULT_EDITORS` catalog generated
from the shared editor and `EDITOR_KEYS`. Use `presentationFamilies.editor`
for optional common, type or exact owner specialization, including a local
provider. The legacy `editors` map remains an explicit type specialization
within its theme. The neutral runtime presentation remains the last fallback. Functional
hosts retain admission, exact drafts, renderer selection, permissions and one
outward intent channel. Existing document hosts and scalar form routes use this
port; ListGrid `presentationOnly` queries retain the scalar artifact route.
Presence operations remain host-owned. See [editor presentations](../forms/contracts/editor-presentations.md)
for identity, focus, reconciliation, integration evidence and pending EDITOR-001D
conformance. This is not a complete replacement of every editor-related surface.

PRESENCE-001A–C add `components.presence`, the neutral representation,
`AurPresencePresentationOutlet` and integration through DocumentInput (including
DocumentControl and ChoiceSelector). See [presence presentation](../forms/contracts/presence-presentation.md)
for the controlled contract and remaining external acceptance.

### Semantic icons

Semantic icon consumption is separately available through `AurIcon`,
`ThemeResolver.resolveIcon`, `ThemeDefinition.icons` and the facade's optional
`provideAur({ icons })` overrides. Default covers the 53 `OFFICIAL_ICON_NAMES`;
qualified external names are supported. See [semantic iconography](../themes/contracts/semantic-icons.md).
This does not add icon fields to menu/action/grid contracts or replace their text.

## Typed menus

`ThemeShellOutlet` accepts opt-in `[menus]`, `[menuPlacements]`,
`[menuLinkActivation]`, `(menuSelected)` and `(menuDiagnostics)`. Public
`MenuDefinition`, `MenuItem`, `MenuKind`, `MenuPlacement` and `MenuSelection` keep
identity separate from semantic kind and region. `snapshotMenus()` validates and
freezes complete ordered trees; `composeMenus()` derives exactly-once placement.
Multiple primary, secondary and account menus are supported without a count limit.
Unsupported/conflicting placements use a labelled host-owned overflow, independent
of the active shell. Legacy single-tree navigation remains unchanged when `menus`
is undefined; typed mode suppresses legacy navigation. See the [menu contract](../navigation/contracts/menus.md)
for admission, keyboard behavior, native links, diagnostics and integration limits.

## Forms and grids

| Public API | Use |
| --- | --- |
| `composeForm()` | Derive deterministic field/action placement from a definition/layout |
| `FormComposition` | Render composed forms and surface application-owned field/action events |
| `FormSlot` | Retain application-owned content within declared layout placement |
| `SemanticField` | Independently compose an ordinary semantic field |
| `PasswordField`, `PasswordPresentation` | Ephemeral native password entry with independently replaceable themed presentation; see [password field](../forms/contracts/password-field.md) |
| `FeedbackSummary` | Compose semantic feedback and request reveal/focus |
| `ListGrid` | Present read-only collections |
| `DetailGrid` | Present editable detail collections and emit keyed change intents |
| `formPathKey()` and `ValuePath` types | Work with stable typed field/collection paths |

Forms support simple layouts as well as ordered tabs, sections and groups, with contextual actions, fallback placement, and programmatic diagnostics. Grids support stable row keys, independent collections, editing intents and optional row reordering. ListGrid also supports controlled additive/range selection, paging and query change/apply intents; filtering, sorting, page data and query policy belong to the consumer. The projecting form/grid frames are separate from interior presentation ports. Six independent grid ports allow replacement of list query, body and pagination, and detail body, row actions and collection actions. Detail body placement preserves host-owned editors and logical reveal across supported layouts. See [grid composition](../composition/contracts/grid-composition.md) for the specialized contracts and limits. These are UI primitives; they do not fetch data or perform CRUD calls themselves.

## Integrated document editors

`bindDocumentEditor(session, options)` derives form/collection contexts and validation
feedback from the current session. `applyDocumentFieldIntent` and
`applyDocumentCollectionIntent` translate scalar/lossless and structural events to
`session.change()`; callers supply added rows. `FieldRendererContext.documentInput`
opts artifact fields into a lossless input bridge with separate `fieldEdit`,
`gridEdit` and `collectionEdit` channels. Existing scalar outputs remain unchanged.
`FormComposition.revealPath` and `DetailGrid.revealPath` support keyed field/row/
collection targets. See [editor bindings](../forms/contracts/editor-bindings.md) for exact
presence/raw semantics, accessible feedback, save/discard integration and limitations.

## Document state

| Public API | Use |
| --- | --- |
| `createDocumentState(document)` | Establish defensively copied immutable accepted/current snapshots |
| `applyDocumentChange(state, change)` | Apply typed field, add-row, remove-row or move-row changes |
| `resetDocumentState(state)` | Restore accepted values in memory |
| `DocumentSession` | Coordinate validated submission, edit locks, adapter outcomes and authoritative recovery |
| `exactNumericEqual()` | Compare supported numeric texts exactly under declared semantics |

Document nodes include fields, nested objects and keyed ordered/unordered collections. Dirty-state detection distinguishes absent, null and raw drafts, and uses exact numeric comparison where declared. The local `revision` is **not** a server concurrency token. `resetDocumentState()` is a primitive; it does not ask the user to confirm abandoning edits.

`DocumentSession` wraps an admitted `DocumentState`; use `change()` for edits in that
lifetime. `submit(plan)` calls the existing validator over the current snapshot and
returns blocked evidence or an immutable submission with exact parsed values, typed
paths/deferred checks, attempt identity and local revision. It locks field/structural
edits and duplicate submission. `resolve()` accepts adapter outcomes; rejection and
conflict retain edits, while uncertain/committed results require locked recovery.
`recover()` requires an authoritative complete tree mapped to the submitted UI keys.
Deferred checks require explicit confirmation; ID/version-only responses cannot
establish clean accepted snapshots. Stale attempts from another session are ignored.
See the [operational save contract](../forms/contracts/document-state.md#operational-save-lifecycle-aur-state-save-001)
for the public types, ownership and failure transitions. No HTTP or router dependency
is introduced. A clean dirty comparison alone does not establish save completion.

## Validation

| Public API | Use |
| --- | --- |
| `validateField()` | Apply the supported semantic constraints to one field/input |
| `validateDocument()` | Traverse an immutable document against a separate declarative validation plan |
| `DocumentSession.validate()` | Aggregate local validation and optional session-owned application evaluation over the current draft |

Validation supports required/nullability, exact INTEGER/DECIMAL ranges and divisibility, Unicode text length, strict BOOLEAN/ENUM/BINARY/UUID checks, date/time/datetime profiles, and supported bounded pattern matching. Unsupported server-only pattern checks are deferred; they are not silently accepted.

Document validation collects field issues, definition/structure diagnostics and deferred checks across nested objects and collections. Results use `definition-error > invalid > pending > valid` precedence. Validation does not modify document state, perform network requests, or submit a document.

[Application validation](../forms/contracts/application-validation.md) adds consumer-owned blocking issues for fields, rows, collections and the document root to both editor binding and submission admission. Business rules remain external; the session reevaluates them on its current immutable draft. `validateDocument()` alone remains the local validator.

## Current limitations (not yet a 1.0 claim)

- Save operations require application-managed transport, authoritative readback, UI-key reconciliation and server error mapping; no automatic retry, background edit merging or persistence is supplied.
- DocumentSession provides confirmed discard, a framework-independent leave boundary and explicit unload integration; applications own Router/history adapters and dialogs.
- Typed menu presentation and overflow have independent `components.menu` and `components.menuOverflow` ports. Legacy navigation artifacts do not replace them; a shared structural face for navigation/menu/tab families is not established.
- Controlled editor and independent presence presentations are implemented; external presence acceptance remains pending. Form presentation boundaries are documented in [form composition](../forms/contracts/form-composition.md). Six independent grid interior ports are implemented; their [acceptance scope (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-presentation-acceptance.md) does not certify arbitrary external themes. Independent feedback message and summary ports are implemented. A shared cross-host structural action presentation and other common typed family overrides remain pending (see the [transversal audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md)).
- The independent Showcase APP-001B consumer exercises public contracts on its pinned AUR distribution. That evidence does not establish acceptance of newer source/APF bytes or full external presentation conformance.
- Some field renderers are intentionally simple; `BINARY` in the supplied default presentation is output-only, not a file upload control.
- No runtime package manager for unknown themes; installation and application bundling are external.
- Full 1.0 browser/visual/accessibility acceptance and independent consumer evidence are incomplete.

The runtime intentionally does not own business rules, authorization, HTTP, routing, persistence, API schema translation, or database access. Those are application concerns rather than missing generic AUR dependencies.

## Further reference

- [Installation and verification](../getting-started/getting-started.md)
- The installed package public declarations (`@alxarafe/ui-runtime`) define the current TypeScript contract.
- Repository maintainers should distinguish implemented APIs from proposed requirements when updating technical design documents.

Native reactive internationalization is available through `AurI18n` and
`provideAurI18n`. See [the internationalization contract](../internationalization/contracts/internationalization.md)
for catalogs, fallback, parameters, plural rules and injector isolation. English and Spanish
catalogs cover runtime component presentation and the five supplied themes.
Validation, diagnostic and feedback-binding messages carry optional semantic
descriptors and resolve reactively at presentation. Legacy and external strings
remain literal unless their producer explicitly supplies a descriptor. Both
catalogs contain 192 keys, including the two application-validation feedback keys;
see the historical [feedback audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-feedback.md).

AUR-I18N-005 adds exact regional presentation through `formatAurValue`,
`AurFormatter`, `AurValueFormat` and `AurFormattedValue`. Grid columns can explicitly
opt into presentation with `valueFormat`; canonical editors and document state
remain unchanged. See [regional formatting](../internationalization/contracts/regional-formatting.md) for
scale preservation, currency/percent semantics, temporal zone policies and fallbacks.

See the [consumer internationalization guide](../internationalization/internationalization-guide.md) for external integration,
additional languages and asynchronous catalogs, and the [0.9 internationalization readiness audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-readiness.md) for consolidated evidence.
