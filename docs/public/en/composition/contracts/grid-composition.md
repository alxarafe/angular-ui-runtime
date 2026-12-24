# Reusable grid composition (AUR-GRID-001)

AUR-EDITOR-BINDINGS-001 now connects these implemented public APIs through
[document editor bindings](../../forms/contracts/editor-bindings.md). That contract supersedes historical
statements below that form/grid session integration and validation feedback are
entirely pending. It adds opt-in lossless editing channels, derived contexts and
keyed reveal without replacing the existing state/validation engines. Full catalogue,
consumer and visual acceptance remain separate.

AUR-THEME-GRID-001B adds the independent [retained query presentation](list-query-presentation.md).
The functional ListQuery contract and all existing list interaction channels remain unchanged.
AUR-THEME-GRID-001C adds [independent pagination presentation](list-pagination-presentation.md)
without changing the functional ListPaging contract.
AUR-THEME-GRID-001D2 adds an independent [list body presentation](list-grid-body-presentation.md).
The neutral implementation remains a semantic table.
AUR-THEME-GRID-001E adds independent [detail row and collection action presentations](detail-actions-presentation.md).
Cell rendering, feedback and reveal remain unchanged by the action ports.
AUR-THEME-GRID-001F2 adds [independent detail body presentation and retained placements](detail-grid-body-presentation.md).
The neutral body remains a semantic table.
AUR-THEME-GRID-001G resolves collection, row and cell reveal independently of body markup.
AUR-THEME-GRID-001H exercises all six ports together in the installed-APF
[combined presentation scenario (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-integration.md). See the
[acceptance scope (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/grid-presentation-acceptance.md) for the final evidence.

The core public APF entry exports standalone `ListGrid` (`aur-list-grid`) and
`DetailGrid` (`aur-detail-grid`). Their neutral bodies render semantic tables;
external bodies may use different accessible structures. Applications supply
values and capabilities through immutable input updates. The hosts emit neutral
intents and do not implement a document session, backend, navigation,
authorization, validation, dirty tracking, defaults, save/discard or persistence.

## List API

`ListGrid.context: ListGridContext` contains a nonempty `id` and accessible `label`,
ordered `GridColumn[]`, ordered `GridRow[]`, optional `selectable` and `emptyLabel`.
Each column has stable `id`, label and `field` (an immediate property name, not a
query language). Each row has stable nonempty `key`, accessible `label` and
`values: Readonly<Record<string, FieldValue>>`. Labels may repeat; keys may not.
Identities must be unique among simultaneously mounted grids.

Selection uses an explicit native button and emits `rowSelected: string`, the
stable row key. Lists never edit rows. An empty list still renders its caption,
column headers and explicit empty message. Null displays an em dash; booleans
display their exact textual representation. Empty strings remain empty strings.

## Detail API

`DetailGrid.context: DetailGridContext` adds typed collection `path: ValuePath`,
`ordered`, `readOnly`, optional `disabled`, and explicit `allowAdd`, `allowRemove`,
`allowReorder`. The additional component `readOnly` input composes with the context.
Effective collection/cell flags suppress even synthetic renderer and action events.
There is no inferred application permission policy.

`DetailGridColumn` adds either a base `artifact` (including canonical
`field.INTEGER`) or `{ kind: 'control', controlId }`, using the same mutually
exclusive renderer selection rules as forms. `DetailGridRow.contexts` optionally
supplies per-property renderer options: disabled/readOnly, choices, optional-control
request and accessible feedback IDs. The host supplies cell DOM ID, accessible label
(column plus row label) and exact value. It reuses the form field outlet and existing
`ThemeResolver.resolve`/`resolveControl`, without another renderer registry.

Optional plain-text `help` uses the field host's accessible descriptions. Opted-in
document interaction contexts can emit `gridTouched: DetailGridTouch` for a native
user departure from an editable keyed cell. Its identity/path envelope matches
`DetailGridEdit` without `input`, and FormComposition forwards it as `collectionTouched`.
It never emits a value or structural change, marks readonly/disabled cells, or mutates
the document. Applications own touched paths, submission attempts and row retirement;
see the [editor policy](../../forms/contracts/editor-bindings.md#opt-in-touched-and-submitted-presentation-aur-help-touched-001).

`gridChange: DetailGridChange` is a frozen discriminated union. Every intent includes
`collectionId` and a deeply frozen typed `collectionPath`:

The output deliberately avoids the native DOM `change` name: bubbling renderer
events must never be mistaken for collection intents.

| kind | Additional data | Meaning |
| --- | --- | --- |
| `cell` | `key`, `field`, complete `path`, exact `value` | Request a cell edit. Path appends `{kind:'row',key}` and `{kind:'property',name:field}`. |
| `add-row` | none | Application creates the key, row and defaults. |
| `remove-row` | `key` | Request removal by stable identity. |
| `move-row` | `key`, `before: string \| null` | Move before the keyed row, or to the end when null. Only emitted for ordered, reorder-enabled collections. |

Native move-up/down buttons implement this convention without drag-and-drop or
custom spreadsheet keyboard handling. Indexes locate adjacent targets only; they
are never row identities or event targets. The application accepts/rejects intents
and supplies replacement rows. The hosts never mutate inputs, optimistically reorder
or create a row. Duplicate row contents with different keys are valid.

```html
<aur-list-grid [context]="list" (rowSelected)="selectKey($event)" />
<aur-detail-grid [context]="details" (gridChange)="applyCollectionIntent($event)" />
```

Malformed identities, paths, duplicate keys/columns/property references, unknown
cell context properties, missing cell values and non-FieldValue values reject.
Collection paths must start and end with properties; row segments carry nonempty
keys and follow properties. Neither dotted traversal nor index addressing exists.
Unknown imperative edit/remove/move targets reject rather than guessing.

## Form integration

`FormDefinition.collections?: readonly FormCollection[]` is an independent catalogue
of `{id,path,excluded?}`. Existing fields/actions/inputs/outputs are unchanged.
`LayoutGroup.collections?: readonly ValuePath[]` adds placement beside existing
field references; fields precede collections within a group. Zero, one or many
collections may occupy any tab/section/group. No first collection is privileged.

`FormComposition.collectionContexts` maps collection IDs to `DetailGridContext`.
Every eligible collection requires a matching identity and path. Excluded entries
need no context. `collectionChange` forwards neutral grid intents to the same
parent boundary as `fieldChange`. Form read-only also suppresses collection edits.

Structural add, remove and move admission consults the current form placement,
including the selected tab, section expansion, exclusions and live parent
read-only state. If the parent's effective collection snapshot no longer matches
the child's bound snapshot by reference, structural requests are blocked until
the child receives the current snapshot. An observed obsolete admission does not
revive when the placement becomes available again. Independent business actions
retain their own admission policy. Standalone grids continue to use their own
controlled context. Outward intent payloads are unchanged.

Cell scalar edits, lossless edits, selector page requests and touch intents also
require the current form placement and the same effective collection snapshot.
Live parent read-only state suppresses these intents before child input propagation.
Current cell-level capabilities continue to apply. Standalone grids retain their
existing context-based admission; intent payloads are unchanged.

`composeForm` adds `ComposedGroup.collections` and `unplacedCollections` to its frozen
result. First valid placement wins, preserving catalogue/traversal order. Eligible
unplaced collections appear once after field fallback, outside tabs. Excluded
collections never reappear. Collection-only groups stay visible. Unknown, duplicate
and excluded references produce frozen `unknown-collection`, `duplicate-collection`
and `excluded-collection` diagnostics. As with fields, these are programmatic only:
technical paths and protected references never enter diagnostic DOM or ARIA content.
Malformed paths and duplicate catalogue identities/paths throw.

## Keyed error reveal (AUR-GRID-REVEAL-001)

`DetailGrid.revealPath(path)` reuses the supplied typed collection path, stable row
key and immediate column property. Collection reveal delegates to the body's
logical region focus; row reveal tries eligible columns in runtime order; cell
reveal uses the exact retained field outlet. Unknown paths, missing rows and
omitted columns return false.
`FormComposition.revealPath(path, completed)` already opens the owning tab/section
and delegates to the longest matching eligible collection. Its immediate boolean
reports scheduling; `completed` reports actual focus. `FeedbackSummary` consumes
that completion through the existing application reveal callback.

The original implementation focused only a control with the exact cell ID and
relied on native focus scrolling. This missed a lossless draft beside a disabled
primary chooser, and did not scroll a control that was already focused after the
user scrolled it out of view. GRID-001G resolves the registered retained editor
without body-specific DOM queries. The field outlet owns its own focusable
controls, including lossless drafts and the primary button identified by the
supplied cell ID. Disabled targets and correction/action buttons are skipped.
Successful reveal scrolls the focused control into view with nearest alignment,
including repeated reveal of an already focused target. Readonly text/draft
controls may receive focus for inspection; readonly native choosers that use
disabled semantics remain disabled. Reveal never clicks a control or emits an
edit. It retains editor identity, field order, row keys and document state.

There is no column visibility or hidden-column state in `DetailGridColumn`.
Applications supply only eligible/authorized columns. Omitted columns and excluded
form collections are not temporarily reinserted. No hidden-column registry, new
view-state authority or public GRID port is introduced. Existing form tab/section
expansion remains the supported way to reveal presentation-hidden grid content.
Arbitrary application CSS hiding, virtualized/unmounted cells, custom controls
without a native focus target, and controls wider than the viewport are outside
full visibility guarantees; nearest scrolling exposes the available target area.

Unit tests cover keyed admission, disabled targets, draft IDs, verified focus and
repeat scrolling. Installed-APF feedback and optional-editor tests exercise
horizontal obstruction, unchanged focus/DOM identity, excluded/unknown paths,
readonly drafts, disabled cells and five themes on desktop/mobile Chromium.
Existing editor tests retain nested keyed row and hidden-tab/section coverage.

## Themes, accessibility and exact values

Optional `ThemeComponents.listGrid` and `.detailGrid` remain projecting presentation
frames with the same `{id,label}` context/one catch-all projection contract as
`FormPresentation`. The six independent interior ports resolve active theme,
Default and neutral fallback separately; they do not depend on the resolved frame.
Query controls are retained through projection; list body and pagination use
controlled presentation contexts and logical focus. Detail body placement retains
host-owned editors and row feedback/actions across supported structural transfers;
row and collection actions are independently replaceable. The runtime owns
identities, state, localized semantics and event admission. Theme components own
accessible representation subject to the specialized port contracts.
Fourteen mandatory artifacts remain unchanged; no theme package dependency is added.
Frame replacement retains projected views; logical/native focus restoration does
not override a user focus move.

Neutral tables have captions and scoped column headers; editable controls have column/row
labels. External bodies must preserve accessible names and logical interaction.
Both grid types share the same internal row-label disambiguation.
List selection buttons, detail cells and detail row actions include row labels.
When row labels repeat, these accessible names append a presentation-only ` (row N)` suffix using the
current one-based position. If that name collides with another supplied label, the
suffix repeats until distinct. Unique labels retain their existing names. These
ordinals update after reordering and row collection changes; selection and editing
intents continue to target stable keys exclusively,
and keys or other application metadata are not added to accessible names.
A focusable, named horizontal scroll region keeps wide tables reachable at mobile
sizes. `GridRow.message` is a
plain application-provided row feedback message, associated with cell wrapper groups.
Optional `FieldRendererContext.describedBy: readonly string[]` associates external
feedback with the host wrapper and is also available to renderers. These are minimal
future error hooks, not error classification, summaries or a validator.

Exact values remain `string | boolean | null`. INTEGER/DECIMAL strings never pass
through Number, parseFloat or native numeric conversion. Invalid-looking drafts
such as `-` and `1e-` remain unchanged. Values, row keys and order live in application
inputs and survive theme changes. No normalization, semantic range checks or
presence envelope is introduced.

## Evidence and remaining acceptance

`tests/grid.test.mjs` covers admission, exact scalars, immutable keyed intents,
capability suppression, index shifts, placement and theme fallback.
`tests/fixtures/grid-components.ts` pins public type boundaries. The installed APF
testbed scenario `/default-theme/?scenario=grid` supplies a neutral header and two
collections using only public exports. `tests/browser/specs/grid.spec.mjs` covers
lists, application-owned updates, multiple tabs, collection-only groups, fallback,
protected references, optional cells, five packaged themes and frame replacement,
focus, synthetic events and desktop/mobile scrolling. Captures are retained at
`artifacts/testbed/grids/`; they are review candidates, not approved release baselines.

GRID-001–003 retain their broader 1.0 acceptance obligations. The standalone grid
hosts emit keyed intents and do not own document sessions. The opt-in
[document editor bindings](../../forms/contracts/editor-bindings.md) now connect field and collection
intents to the [document state](../../forms/contracts/document-state.md), [validation](../../forms/contracts/document-validation.md)
and [application evaluator](../../forms/contracts/application-validation.md) contracts, including feedback
and keyed reveal. Parent submission and discard belong to the document session;
consumers own authoritative outcomes and persistence. Independent row persistence
is not supplied by the grid host. See [CTR-09 focused acceptance (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/ctr-09-composition-acceptance.md)
for representative installed evidence, not exhaustive 1.0 or release acceptance.

## Neutral list interaction ports (AUR-LIST-PORTS-001)

### Audit and scope

The baseline `ListGrid` already supplied keyed rows, duplicate-label disambiguation,
exact read-only cells, a named horizontal scroll region, `rowSelected`, and retained
theme frames. ERBAS's read-only reference files `resource-screen.ts`,
`resource-screen.html`, `models.ts` and `resource-ui.spec.ts` show additional checkbox
selection, primary/secondary sorting, search/filter inputs and offset paging. Its
selection uses row references and clears on page load; query application interprets
metadata types, nulls, AND operators and sort syntax, then fetches records. Those
policies and the tested HTTP offset/limit protocol belong to ERBAS/adapters.

The demonstrated AUR gaps were controlled multiple-key selection and list-local
query/pager presentation. This increment adds those ports to the existing `ListGrid`;
it does not replace ResourceScreen or import its metadata, scalar decoder, max
selection rule, transport, authorization, action targets or query dialect. Existing
consumers and `ListGridContext` literals need no changes. `DetailGrid` is unchanged.

### Controlled selection and interaction locks

Optional `[selectedKeys]: readonly string[]` enables a checkbox column in addition
to any legacy single-selection buttons. Omit the input to retain the old layout.
An empty array enables multiple selection with nothing selected. Keys are the same
opaque, nonempty application identities as `GridRow.key`; duplicate selected keys
reject. Row labels may repeat and use the existing presentation-only accessible
suffixes; labels never become event identities.

`selectionChange: ListSelectionChange` emits frozen `{key, selected: boolean}` for
an explicit change on a current-page row. It never also emits `rowSelected`. The
legacy selection button continues to emit exactly one opaque key through
`rowSelected`, independently of multiple selection. Unchanged/unknown imperative
targets do not emit. Applications accept or reject each intent and supply replacement
`selectedKeys`; the checkbox restores the supplied state if the owner does not echo
a change. No internal selected-row store or optimistic application update exists.

Keys outside the current page remain in the supplied selection, with a readable
selected/outside-page count. Page/context changes never clear, prune or select keys
and emit no selection intents. There is no automatic select-all, selection limit,
cross-page range resolution, bulk action policy or persistence of row objects.
Local additive ranges are defined in AUR-LIST-RANGE-001 below.

New `[disabled]`, `[busy]` and `[readOnly]` boolean inputs default to false and block
all list interaction intents, including synthetic events and legacy activation.
Busy renders a loading status and aria-busy while retaining the supplied rows and
controls. Readonly is a presentation interaction lock, not an authorization or row
editing policy. Text query inputs stay readonly while busy/readonly; checkbox,
choice and button controls use their existing native disabled semantics. Disabling
a focused native control can move focus according to browser behavior.

### Pager

Optional `[paging]: ListPaging` supplies:

```ts
const paging: ListPaging = {
  offset: 0, pageSize: 25, total: 102, previous: false, next: true,
};
```

Offsets/totals must be nonnegative safe integers; pageSize must be a positive safe
integer. `total` may be absent, including on an empty page. `previous`/`next` are
explicit application availability flags. Previous also requires offset > 0; Next
also respects a known total and safe offset arithmetic. No inference is made from
current row count: a short or empty page can still have an available next page.
An empty known-zero-total page has no next page. Out-of-range offsets are retained
so applications can provide corrected paging after deletions or stale responses.

`pageChange: ListPageChange` emits frozen `{direction, offset, pageSize}`, with
`direction: 'previous' | 'next'` (the existing choice paging vocabulary), the requested
offset and supplied size. Previous clamps only its requested offset to zero; Next
adds pageSize. The component never changes its current page, fetches rows, resets a
query or clears selection. Applications supply the resulting page and handle pending
requests, errors, cancellation and stale response ordering. First/last boundaries
are covered by the previous/next controls; arbitrary page jumps and page-size
choosers are not justified by the current fixture and remain unimplemented.

### Query presentation, not a query model

Optional `[query]: ListQuery` supplies an ordered `inputs: readonly ListQueryInput[]`
and optional `applyLabel`. Each input has a unique stable `id`, accessible `label`
and exact string `value`, optional disabled/readOnly flags and optional plain-text
`message`. These IDs identify presentation inputs, not backend properties or paths.
Omit an input to omit a capability. Applications can supply independent primary and
secondary sort inputs or separate filter field/operator/value controls as needed.
AUR does not impose semantic roles or construct an expression tree.

An input without `choices` reuses the existing themed STRING renderer. An input with
`choices: readonly ChoiceOption[]` reuses the existing ENUM renderer and opaque
value/label options used by selectors. Values are unique strings; labels may repeat.
The current value must be explicitly supplied in choices, including a default/none
option if desired. No first choice, nullable placeholder, null/absence buttons or
paged-selector UI is invented. The internal form outlet mounts these scalar artifacts
directly, retaining its existing theme/focus mechanism without creating a form or
another document editing state. Third-party ENUM renderers must honor the existing
documentInput placeholder and edit restrictions contract.

```ts
const query: ListQuery = {
  inputs: [
    { id: 'search', label: 'Search', value: '  exact text  ' },
    { id: 'primary', label: 'Primary sort', value: '', choices: [
      { value: '', label: 'Default order' },
      { value: 'sort-token', label: 'Name ascending' },
    ] },
    { id: 'predicate', label: 'Filter text', value: '1e-' },
  ],
};
```

`queryChange: ListQueryChange` emits frozen `{id,value}` per actual user edit.
Applications echo accepted edits into their query input snapshots; strings retain
whitespace, empty text, numeric-looking drafts, opaque tokens and Unicode exactly.
There is no Number/boolean/date conversion, trimming, backend operator mapping,
implicit null rule or validation. Native single-line text controls retain their
usual browser text-entry behavior. Unknown choices, non-string values and blocked
input edits do not emit. Supplied messages are display evidence, not AUR validation.

Only an explicit Apply query button activation or `applyQuery()` call emits
`queryApply: readonly ListQueryChange[]`, an immutable snapshot of all supplied
input IDs/values, including readonly/disabled inputs. The application decides which
values participate in a request. Editing, mounting, context refresh and theme changes
do not apply anything. Keyboard users Tab to Apply and activate with Enter/Space;
there is no implicit text-input submission or debounce. No query intent automatically
requests a new page or changes selected keys.

```html
<aur-list-grid [context]="list" [selectedKeys]="selectedKeys"
  [paging]="paging" [query]="query" [busy]="loading"
  (rowSelected)="openKey($event)" (selectionChange)="acceptSelection($event)"
  (pageChange)="requestPage($event)" (queryChange)="updateQueryDraft($event)"
  (queryApply)="applyApplicationQuery($event)" />
```

### Acceptance and limits

Query views track stable input IDs; table views track stable row keys/column IDs.
The existing retained projection/frame mechanism preserves nodes and focus through
all five reference themes, structural grid frame replacement and unrelated context
updates. Changing logical identities, input renderer kinds or removing a page row
is an application lifecycle change; focus is not transferred automatically to a
different row when the focused row leaves a page. Selection keys remain owner-held.
Query labels wrap and wide tables remain inside the named keyboard-scrollable region.

`tests/list-ports.test.mjs` and compile-time fixtures cover controlled/legacy channels,
selection across pages, malformed data, immutable intents, offset boundaries/unknown
totals, safe arithmetic, locks, exact text and explicit application. Installed APF
`list-ports.spec.mjs` covers rejected/accepted checkbox intents, repeated labels,
shared-key DOM retention across pages, empty pages, query drafts and application,
synthetic suppression, no fetch/XHR, keyboard controls/scrolling, long labels,
all five themes plus structural grid frames, High Contrast and desktop/mobile layouts.
Inspect `/default-theme/?scenario=list-ports` in the private testbed. Existing list,
form, grid, editor and selector tests continue to cover legacy consumers.

Remaining MVP boundaries are deliberate: applications own query interpretation,
filter validation/AND/null/operator semantics, sorting priorities, selected-key
persistence, response acceptance and business actions. This is not complete ERBAS
adoption, a data source/query engine, a general filter builder, virtualized table,
select-all model, arbitrary pager or accessibility certification in other browsers
and assistive technologies. No reference repository or wire contract is changed.

## Local range selection (AUR-LIST-RANGE-001)

The public APF entry additionally exports `ListSelectionRangeChange` and
`ListGrid.selectionRangeChange`. This is an optional additive port; existing
`ListGridContext`, `selectionChange` and legacy `rowSelected` consumers remain valid.
Range gestures require `[selectedKeys]`; omitting it retains legacy behavior.
The public `selectRange(targetKey: string): void` method requests the same local
additive intention, with the same locks and target validation as a gesture. An
unknown key or absent controlled-selection input produces no event.

```ts
interface ListSelectionRangeChange {
    readonly anchorKey: string;
    readonly targetKey: string;
    readonly keys: readonly string[];
    readonly selected: true;
}
```

A range emits exactly one frozen intention with a frozen `keys` snapshot. Both
endpoints are included, and keys are ordered according to the current visible
rows even when extending upwards. Already selected rows are included. Consumers
can verify the interval against their supplied ordered keys and apply the union
with their current selection in one update. Selection outside the interval,
including off-page selection, must be preserved. AUR never writes `selectedKeys`.
A fully selected range still emits one explicit intention, not individual events.

```html
<aur-list-grid [context]="list" [selectedKeys]="selectedKeys"
    (selectionChange)="selectOne($event)"
    (selectionRangeChange)="selectRange($event)"
    (rowSelected)="openRow($event)" />
```

```ts
import type { ListSelectionRangeChange } from '@alxarafe/ui-runtime';
function applyRange(keys: readonly string[], intent: ListSelectionRangeChange): readonly string[] {
    return [...new Set([...keys, ...intent.keys])];
}
```

- Shift+click on a row, checkbox or selection button emits a range. Without an
  anchor it uses the target itself (a one-row range).
- A plain row-body click or Ctrl/Cmd+click toggles one key via `selectionChange`.
  Plain checkbox changes, including native Space activation, retain that channel.
  Plain selection buttons retain `rowSelected`; modifier gestures never duplicate it.
- Shift+ArrowUp/ArrowDown from a row, its checkbox or selection button extends
  the additive interval and focuses the corresponding control in the adjacent
  visible row. Without an anchor it starts at the focused row. At either edge it
  emits nothing and keeps focus. Space is left to the native checkbox; unmodified
  arrows keep native behavior. Shrinking a range does not remove prior selections.
- A valid individual operation establishes the anchor even if the application
  declines the intention. Range operations preserve it. The status text identifies
  the reference by its disambiguated label; `data-selection-anchor` marks its row.
  Labels are presentation only: all interval and focus lookups use stable keys.
- The anchor survives theme switches, selection updates and context refreshes with
  identical ordered keys. Changing list ID, ordered membership (sort/filter/remove),
  paging offset/page size or presence of controlled selection invalidates it.
  Paging availability/total and row value/label changes alone do not invalidate it.
  Invalidation and rendering emit no selection events.
- `disabled`, `readOnly` and `busy` suppress all selection intentions, including
  synthetic events. Blocked gestures neither move focus nor change the anchor.

Ranges only cover rows actually supplied in `ListGrid.context.rows`. Keyboard
extension stops at the loaded boundary and does not request another page.
`pageChange` semantics are unchanged. Cross-page range selection, remote sorting,
filtering, transport and data fetching belong to the consumer. A future URP
integration must resolve any unavailable keys externally and validate the view
before applying an intention; this port does not implement URP or an ARP contract.
There is no selection owner, fetch mechanism, global select-all or range removal
inside AUR. Consumers that ignore the optional range output simply decline it.

Coverage is in `tests/list-ports.test.mjs`, the typed consumer fixture, and installed
APF testbed Chromium scenarios in `tests/browser/specs/list-ports.spec.mjs` for
both desktop and mobile across the five themes. Existing grid and form regression
suites remain part of `./bin/check`.

## Optional presentation captions and internationalization

`emptyLabel` and `ListQuery.applyLabel` are presentation strings, not identities.
Empty and whitespace-only strings are explicit overrides; omission alone selects
the runtime's translated default. Optional row/collection messages also accept
empty strings (no message is displayed). Their admission does not relax nonempty IDs,
required accessible labels, row keys or query input identities. Captions, language
changes and catalog updates do not alter query values, paging, selected keys or
range anchors. See [internationalization](../../internationalization/contracts/internationalization.md).

## Semantic row labels and feedback (AUR-I18N-004)

Rows accept an optional `labelDescriptor`; without it, their label remains literal.
Bindings attach `aur.grid.generatedRow` to the compatible English `Row {key}` label,
unless a consumer `rowLabel` callback supplies the literal accessible name. Keys
remain exact technical identities. Rows and detail collections also accept optional
`feedbackMessages` arrays as semantic alternatives to their English `message`
projection. These are resolved at presentation, preserving individual descriptors
through aggregation. See the [semantic message contract](../../internationalization/contracts/internationalization.md#semantic-validation-and-feedback-aur-i18n-004)
for consumer priority, serialization and reactive state guarantees.

AUR-THEME-FEEDBACK-001 delegates detail row/collection messages and list
selection/loading text to [the passive port](../../feedback/contracts/feedback-messages-presentation.md).
Existing anchors, retained row placements, accessible references, live-region
policy and controlled grid interactions remain functional-host responsibilities.
The two feedback ports can coexist with the six independent grid ports in the
[combined installed-APF fixture (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/feedback-integration.md).

## Explicit regional presentation (AUR-I18N-005)

Columns may opt into `valueFormat`; rows may supply literal `displayValues` which
take precedence, including empty strings. ListGrid formats text only. DetailGrid
adds a separate regional surface for formatted read-only scalar cells and retains
the canonical editor. Raw, absent and null slots are not formatted. The optional
`ListGrid.regionalCounts` input formats paging and selection counts, retaining
numeric operands for plural rules. All additions default to legacy behavior.
See [regional formatting](../../internationalization/contracts/regional-formatting.md) for the public API, exactness,
zone policies, injector isolation and resource limits.
