# Document editor bindings (AUR-EDITOR-BINDINGS-001)

The [controlled presentation ports](editor-presentations.md) provide the optional
catalog and controlled outlet. C2B2 connects the document hosts
and scalar form routes, preserving current renderer precedence, outward channels
and host-owned presence. Form and keyed grid reveal request logical presentation
roles. The linked contract identifies the C1 integration matrix and complete
Docker acceptance requirement; exhaustive external conformance remains EDITOR-001D.

This integration connects the existing `DocumentSession`, `validateDocument`,
`FormComposition` and `DetailGrid`. It does not add another document or validation
engine. Session state remains the sole editing tree. The installed APF scenario
`/default-theme/?scenario=editor` is a private deterministic QA fixture, not a
permanent demonstration application or a consumer/backend integration.

## Internal functional extraction (AUR-THEME-EDITOR-001B)

Internal pure helpers now share exact input/choice projections, editing restrictions,
selector channel admission and form-field dispatch. The existing optional-control
binding also supplies current-domain and positional-selection admission. DATE/TIME
projection reuses the existing temporal parser; native TIME assistance retains its
existing helpers. None of these helpers is exported through the public entry point.
Angular effects, mounting, retiring-context protection, native DOM reconciliation,
focus, templates, CSS and presence representation remain in the existing hosts.
This is not a new presentation port, provider, editing lifetime or document model.

A pre-existing neutral optional-selector defect was reproduced before extraction:
a synthetic fractional option index such as `1.5` could emit an undefined value.
Positional admission now requires a canonical integer index; rejected tokens restore
the supplied selection without emitting. Valid domain values are unchanged and are
never converted through Number (only the positional DOM token is numeric).

The [extraction QA notes (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/editor-functional-extraction.md) identify
characterization/regression coverage and the remaining lifecycle boundary for
EDITOR-001C. In particular, ListGrid's `presentationOnly` query route remains scalar
even when its context includes `documentInput`; renderer reuse does not establish a
public identity protocol for a replacement document session using the same IDs.

## Derived contexts and intent adapters

### Editing identity and lifecycle (AUR-THEME-EDITOR-001C2A)

`FieldRendererContext.editingIdentity?: EditorBindingIdentity` is an additive,
opaque in-process token compared exclusively by reference. `bindDocumentEditor`
supplies it for each complete typed field path, including keyed cells and nested
leaves. Presentation options cannot override it. `presentDocumentEditor` and grid
cell projections preserve the token. It is not a document value, revision, wire
identifier, permission, or serialized contract.

Ordinary edits, successive keystrokes, validation/feedback, labels/language and
keyed reorder retain identity. A different session has different identities even
with identical field IDs/paths. Successful discard/reset and accepted mapped
document replacement retire the prior identities before notifying observers.
Cancelled/stale discard, rejected saves and unsuccessful acceptance do not retire
them. Removing a row retires its complete path prefix immediately, including
descendants, even if it is re-added before the next binding projection. Other rows
and header fields retain identity. A clean discard that changes no state retires
nothing. Standalone immutable STATE reset still needs a replacement session or a
new manual identity; there is no session reset setter.

The document binding adapter also supplies the same opaque lifetime protocol on
`DetailGridContext.editingIdentity` and `DetailGridRow.editingIdentity`. Captured
structural callbacks are retired on collection/row replacement or an obsolete
row order, including reuse of a removed row key before projection. Collection
and row business callbacks track their own collection and row lifetime; changing
an unrelated row does not retire them. Manual grid owners may provide these
optional identities and must replace them when the logical target is replaced.
No token is included in outward intents or projected to theme components.

`bindDocumentEditor` also supplies `DocumentEditorSnapshot.editingIdentity`, the
logical root document lifetime, even for an action-only form. Bind it to
`FormComposition.editingIdentity` together with the field and collection contexts.
Root, tab and section action admission uses this token to retire callbacks from
an earlier document. `presentDocumentEditor` preserves the token. Ordinary edits
and presentation changes do not require a new token. The optional form input
preserves compatibility with controlled forms that do not use the adapter;
omitting it cannot distinguish a replacement document with identical action IDs.
Manual owners can use `createEditorBindingIdentity()` for the form lifetime and
for independently controlled field contexts, replacing the applicable tokens
when their logical targets change. The root token is not a substitute for the
field, collection or row tokens, nor does it reset application view state.

Manual controlled contexts remain valid without the member: their effective life
is the mounted field/path. Owners that replace an otherwise indistinguishable
document may use `createEditorBindingIdentity()` and replace that token. Do not
clone or JSON-round-trip identities. Omitting identity cannot communicate an
invisible session replacement. Identity is not an authorization boundary and the
existing intent adapters remain intended for component-generated intents.

Private host infrastructure distinguishes binding, mount and surface reference
tokens. A binding follows the functional owner/path; a mount follows a renderer
instance; a surface follows the meaning of its options/domain/protocol. Values,
feedback and labels are not surface revisions. Exact option identities/order,
current-choice identity, pagination availability/busy and effective control
domain/presentation retire the relevant observation surface. Internal fingerprints
only detect semantic changes; admission compares the resulting tokens by reference.
No second editing tree, validator, provider or theme registry is introduced.

Captured deferred observations must retain their originating tokens and check all
three against the current host before admission. This applies equally to editing
and pagination. Do not capture the latest context only when deferred work runs.
Host output subscriptions check current identity/restrictions before forwarding;
retired renderer subscriptions cannot edit or page a newer binding. Ordinary
input revisions do not retire captured observations, so rapid input is admitted.
Existing exact-domain, canonical index and selector busy/direction guards remain
authoritative. Rejected native events retain the separate DATE/TIME policies.

Legacy scalar outputs contain no origin token. On semantic option/domain changes,
their renderer is therefore retired rather than retargeting its queued work.
The optional-control draft surface remains mounted during renderer replacement.
`FieldRenderer.synchronousEdits?: true` is an optional conformance declaration:
every `valueChange` must occur synchronously in the originating interaction, with
no queued edits and no emissions from rendering or context updates. Such renderers
may retain their chooser instance across surface refreshes, with current choice
admission. The official Default ENUM declares this contract, preserving its
existing select DOM/focus across pages and busy updates. Existing external
renderers need not declare it; a false declaration is an external conformance
violation that reflection cannot prove. This declaration adds no editing channel.

Already-dispatched observations that application code queues after receiving an
ordinary outward intent have left the host boundary; applications still own
their processing and asynchronous page response ordering. A DOM event newly
dispatched on a retained current node is a current interaction, not evidence of
an older origin. Future presentation ports must capture origin explicitly for
deferred work. This task does not expose those ports or certify arbitrary external
components.

`bindDocumentEditor(session, options): DocumentEditorSnapshot` reads only the current
session snapshot and runs `session.validate(options.plan)`, including any configured
[application evaluator](application-validation.md). Submission uses the same boundary.
`DocumentBindingOptions` contains the existing form definition and validation plan,
header presentation options (`fields`, keyed by form field ID), and collection
presentation options (`collections`, keyed by collection ID, with label and columns).
Each collection may also supply `fields`, a per-property presentation map (for
example `{status: {choices: ['', 'OPEN']}}`). These options reuse the field context
ports for choices, feedback IDs and edit restrictions; they cannot supply identity,
labels, values, document inputs or session-derived DATE constraints. Session-derived identity, input and inherited
restrictions remain authoritative. Choices are supplied by the consumer, not inferred
from validation plans or metadata.
It does not infer definitions, authorization, defaults or business rules.

The result contains `editingIdentity`, `contexts`, `collectionContexts`,
`validation` and ordered `feedback`. Contexts derive values, effective inherited readOnly/disabled flags,
collection capabilities, stable row keys and keyed cell paths from the current
session. The session lock disables header/cell edits and structural operations.
Column fields still address immediate row properties; nested collections use their
own independently identified form collection and full typed `ValuePath`.
Unresolved paths or missing presentation options throw rather than inventing nodes.
Applications must update their effective form catalogue if a referenced parent row
is removed; the fixture demonstrates this for the optional nested collection.

`applyDocumentFieldIntent(session, FormFieldChange | FormFieldEdit)` delegates to
`session.change`. Legacy scalar values become value slots; lossless inputs retain
their exact kind/text/value. `applyDocumentCollectionIntent(session, intent, row?)`
adapts legacy cell/add/remove/move intents and lossless `DetailGridEdit`. It verifies
that cell paths agree with collection path/key/property. Add requires a fully
application-prepared `DocumentRow`; no row key, default or persistence ID is invented.
These helpers accept component-generated intents, not an authorization boundary.
The existing state core validates paths, permissions and all actual mutations.

```ts
const unsubscribe = session.subscribe(() => refreshApplicationSignal());
// Derive again after edits, save outcomes, recovery or discard:
const editor = bindDocumentEditor(session, options);
// Bind editor.editingIdentity, editor.contexts and editor.collectionContexts
// to the corresponding inputs of the existing aur-form.
// Forward fieldEdit and collectionEdit, as well as legacy scalar/structural events:
applyDocumentFieldIntent(session, fieldIntent);
applyDocumentCollectionIntent(session, collectionIntent, preparedRowIfAdding);
// On owner destruction:
unsubscribe();
```

There is no cached or separately mutable document tree. Applications own Angular
signals/subscription lifetime. A snapshot is a readonly derived projection, not
another editing lifetime. New application options/references must be supplied for
presentation or catalogue changes. Standalone session use is unchanged.

## Lossless backward-compatible editing channel

`FieldRendererContext.documentInput?: EditingInput` explicitly opts a field
into the core lossless editing bridge. It takes precedence over legacy `value`.
The required legacy value is only a presentation projection: a raw input projects
its text, and absence projects empty text for compatibility. This **never** writes
empty text, null or absence back to the session without a corresponding user intent.
Presence labels distinguish Absent, Null, Draft and Value. Explicit Unset, Set null
and Empty text buttons choose distinct inputs. Text input emits `{kind:'raw',text}`,
including empty text; it never calls Number/Date parsing or normalizes a draft.
Recognized BOOLEAN slots use a checkbox and emit boolean value slots. Raw or
malformed BOOLEAN text stays text and is validated independently. Invalid null or
absent choices remain representable and can be corrected; constraints gate submission,
not lossless retention. Read-only/disabled controls suppress even synthetic events.

New outputs keep legacy types intact:

- `FormFieldEdit`: `{id,path,input}`; emitted by `FormComposition.fieldEdit`.
- `DetailGridEdit`: `{collectionId,collectionPath,key,field,path,input}`; emitted by
  `DetailGrid.gridEdit` and forwarded by `FormComposition.collectionEdit`.

One edit emits exactly one channel. Opted-in fields do not also emit scalar
`fieldChange`/cell `gridChange`. Structural intents still use the existing channel.
Without `documentInput`, existing renderers, valueChange, contexts and form/grid
scalar event types remain unchanged. Optional-control fields use the scalar adapter
described below; legacy optional controls still work unchanged. The bridge also
provides the scalar interactions documented below; this is not full FIELD catalogue
widget acceptance.
Theme CSS and structural frames remain effective. Non-ENUM legacy field renderers
are not asked to represent states their scalar port cannot express. No new mandatory
theme artifact or peer dependency is introduced.

### Lossless ENUM selection (AUR-EDITOR-ENUM-001)

For `field.ENUM`, the bridge delegates choice selection to the active theme's
existing ENUM artifact using `FieldRendererContext.choices`. A recognized string
is selected exactly, including empty strings, whitespace and distinct Unicode
sequences. Selection uses catalogue indexes rather than parsing option values;
no normalization or scalar conversion occurs. One explicit selection emits one
`FormFieldEdit` or keyed `DetailGridEdit`, without a legacy change event.

The reference ENUM renderer understands the existing optional `documentInput`
context: its disabled placeholder distinguishes absent, null, raw draft and unknown
value states from declared choices. It never chooses the first declared value or
emits an edit during rendering/refresh. The bridge projects unrecognized inputs to
the chooser placeholder only; the session retains the original input. A separate
labelled draft textbox displays unknown values (including invalid scalar types)
and raw drafts. Typing explicitly produces raw text; even raw text matching a choice
remains raw until the user selects a choice. Unset, Set null and Empty text remain
separate explicit intents, even when invalid under the current validation plan.
Unknown values can be corrected either by typing a draft or selecting a declared
choice. Read-only/disabled fields suppress all editing channels, including synthetic
events. The chooser and draft share field feedback associations and invalid state.

Default, Alternative, Cyberpunk, Vintage and High Contrast reuse the existing
ENUM artifact and CSS; High Contrast retains its larger inherited typography and
controls. Select DOM/focus and raw draft focus survive their theme changes. No
new renderer registry, state tree or validation engine is introduced. Legacy
ENUM consumers without `documentInput` retain the existing `Not set`/null and
scalar `valueChange` behavior. Third-party ENUM overrides still use the existing
field port and must respect the lossless placeholder, feedback and permission
context to provide equivalent presentation; the bridge owns the outward lossless
event channel. This increment does not redesign optional controls or complete the
remaining semantic widget catalogue.

### Paged choice selection

Artifact fields may opt into `context.selector` using the public
[neutral paged choice selector](choice-selector.md). Header and collection `fields`
presentation options accept this port. Lossless and scalar edits retain their
existing separate channels; new `fieldPage`/`collectionPage` outputs carry neutral
page directions with field paths and stable row keys, without mutating the session.
Applications own option loading, current labels, wire conversion and stale-response
acceptance. Optional-control compatibility guards are unchanged.

## Validation, feedback and reveal

`FieldRendererContext.help?: string` supplies optional application-owned plain text.
The field host renders it once with a stable `-help` ID and adds that ID to existing
`describedBy` associations for the renderer and its group. Header `fields` and
collection per-property `fields` options accept it, including readonly/disabled
fields and optional-control drafts. Help survives theme/context changes with the
owned field view. Empty help is omitted. No HTML is trusted and no validation
definition, authorization policy or metadata is inferred; applications supply only
help appropriate for the effective field catalogue. Legacy contexts need no change.

`EditorFeedback` keeps typed paths, messages and sources separate: `local`,
`application`, `definition`, `deferred`, `server`. Local evidence comes exclusively
from the current validator; application issues come from the configured session evaluator;
rejected path/root feedback comes from the existing session save state.
Pending checks stay pending after normalization or adapter acceptance when the plan
still requires them. Local validity is never a backend acceptance or save-success flag.
Business rules and backend message interpretation remain application-owned.
An explicit session edit clears old save rejection feedback under the existing policy.

`FieldRendererContext.feedback` supplies plain text messages; `invalid` supplies
presentation state. The field outlet renders associated messages with stable IDs,
and the lossless native input uses aria-describedby/aria-invalid. Row messages
aggregate descendant issues and exact row rejections; `DetailGridContext.message`
provides collection feedback associated with the focusable scroll region. Deferred
checks are displayed separately from errors and do not acquire a local success flag.
The fixture renders a document-level feedback summary with typed-path reveal actions.
No transport or business issue plugin is added to the validator.

`FormComposition.revealPath(path)` extends existing `revealField` without changing
its behavior. It opens the owning tab/section and delegates to
`DetailGrid.revealPath` for the longest registered collection path. Keyed cells,
rows and collections are supported; root paths have no field target. A collection
focuses its scroll region; a row tries declared cells in order until one focuses.
A field focuses an available native field control within the matching keyed cell
and scrolls it into view, including when it was already focused. Disabled fields/cells
are skipped; readonly text/draft controls remain inspectable. DOM queries are scoped
and use typed path/key matching, not CSS interpolation or row indexes.
Mounted standalone grids can also reveal
paths directly. Unmounted grids have no DOM target and return false.
Grid columns have no presentation-hidden flag: omitted columns and excluded
collections remain outside reveal eligibility. See [grid reveal](../../composition/contracts/grid-composition.md#keyed-error-reveal-aur-grid-reveal-001).

## Opt-in touched and submitted presentation (AUR-HELP-TOUCHED-001)

The existing binding remains always-visible by default. Applications may derive a
presentation with `presentDocumentEditor(snapshot, definition, policy)`, using the
same effective definition that produced the snapshot. This pure projection never
validates, edits, submits or caches a document. `policy.localErrors` is `always` or
`touched-or-submitted`; `policy.viewState` is the application's existing `FormViewState`.
Omitted interaction state means untouched and not submitted. No new mandatory
form, grid or renderer input is introduced.

```ts
readonly raw = computed(() => {
  this.documentTick();
  return bindDocumentEditor(this.session, this.options);
});
readonly view = signal<FormViewState>({});
readonly editor = computed(() => presentDocumentEditor(this.raw(), this.options.definition, {
  localErrors: 'touched-or-submitted', viewState: this.view(),
}));
onTouched(path: ValuePath) {
  this.view.update(state => updateFormInteraction(state, {kind: 'touch', path}));
}
onSubmit() {
  this.view.update(state => updateFormInteraction(state, {kind: 'submit'}));
  return this.session.submit(this.options.plan);
}
```

```html
<aur-form [definition]="options.definition" [contexts]="editor().contexts"
  [collectionContexts]="editor().collectionContexts"
  [editingIdentity]="editor().editingIdentity" [viewState]="view()"
  (viewStateChange)="view.set($event)" (fieldTouched)="onTouched($event.path)"
  (collectionTouched)="onTouched($event.path)" />
<aur-feedback-summary [feedback]="editor().feedback" [reveal]="reveal" />
```

Existing edit and reveal wiring remains required. `FormFieldTouch` carries `{id,path}`.
`DetailGridTouch` carries `{collectionId,collectionPath,key,field,path}`, through
`DetailGrid.gridTouched` and `FormComposition.collectionTouched`. These presentation
intents contain no scalar value or `EditingInput` and never also emit an edit.
Without an interaction projection the field outlet does not track user blur.

`FormViewState.touchedPaths` uses canonical typed paths and stable row keys;
`submitted` records an explicit application submission attempt. The pure immutable
`updateFormInteraction` helper accepts `touch`, `submit`, `forget` (a path and all
descendants) and `reset`, preserving tab/section state. Repeated touch is idempotent.
Applications own this state and echo accepted intents; there is no automatic
submission, internal touched store, document subscription or second draft lifetime.

Projected `FieldRendererContext.interaction` exposes independent `touched` and
`submitted` booleans. `data-aur-interaction` reports untouched, touched or submitted,
with submitted taking display priority. Native Tab departures and completed pointer
departures outside an editable opted-in field emit touch intent. Moving between
controls inside that field does not. Readonly, disabled and saving-locked fields
do not emit touch. Programmatic focus/blur, synthetic events, rendering, reveal,
theme activation (including the current theme) and binding context refresh do not
mark touch. Pending departures are conservatively cancelled when the interaction
snapshot or logical field changes, or focus returns inside the field. Header reveal
also skips disabled contexts and unidentified auxiliary buttons when locating the
actual control, allowing the summary to continue to the next eligible field.
Pointer capture preventing a completed click
and assistive-technology focus gestures outside native pointer/Tab navigation may
require application-owned explicit touch intents.

Only local field message text is delayed. `invalid` and `aria-invalid` retain the
complete validator result: an untouched invalid field never claims validity while
the summary reports an error. Help remains described, with no dangling description
for absent local text. Server errors, definition diagnostics and deferred field
checks remain visible. Pending checks remain pending. Row/collection local message
aggregates follow the same presentation filter. The returned snapshot retains the
original `validation` and aggregate `feedback` objects, preserving summary navigation
to untouched fields across presentation-only updates. Save eligibility and document
dirtiness remain independent of this policy.

Set submitted before calling `session.submit`, even when submission will block. This
reveals local text without manufacturing touch. Correction does not clear touch or
submitted state; acceptance does not implicitly reset it. Explicitly reset after
confirmed discard, document replacement or a new editing lifetime, and preserve
state after cancelled discard. Before removing/replacing a keyed row or collection,
`forget` its typed prefix, then apply the structural intent. New logical rows require
new keys or explicit retirement before key reuse. Reordering surviving keys retains
touch; a recreated key after retirement cannot inherit it. Rebuilding contexts or
DOM alone is not a new editing lifetime and does not reset presentation.

Unit/type probes and installed-APF Chromium presentation tests cover feedback sources,
immutable projection, presence/raw distinctions, blur/submission/correction,
retirement and reset, keyed reorder/recreation, help, optional controls, summary
reveal, locks and five themes on desktop/mobile. Other browsers and broader
assistive-technology certification remain outside this evidence.

## Save, discard and evidence

The fixture uses `session.submit(plan)` and manual synthetic accepted/conflict/
committed responses. Invalid/definition-error documents cannot submit, including
invalid clean accepted baselines; no edits are removed. Saving/reconciling/recovery
locks are those of DocumentSession. Acceptance uses a complete normalized tree with
submitted UI keys; no server IDs or concurrency tokens are invented. Conflict keeps
the complete draft. Confirmed/cancelled discard uses `requestDiscard`; the fixture
owns its accessible dialog and focus restoration.

`tests/editor-bindings.test.mjs` and compile-time contract probes cover projection,
input distinctions, keyed intents, permissions/locks, local/deferred/server separation,
acceptance and discard. Installed public APF Chromium `editor.spec.mjs` covers missing,
null, empty and raw values, exact unsigned 64-bit and decimal text, hidden-tab/collapsed
section reveal, nested rows, associated feedback, structural operations across two
independent detail collections, save locks/rejection/reconciliation, discard and dirty
switching through all five reference themes plus a structural frame at desktop/mobile
widths. Existing legacy form/grid/menu/session tests remain independent.
The editor scenario also exercises ENUM choice/state preservation, invalid draft
correction, event counts, permissions, associated feedback, keyed row edits and
theme focus retention at both widths. Unit/type probes cover the optional collection
presentation map and its session-owned input boundary.

This increment does not establish full FIELD/FORM/GRID/VISUAL acceptance. Remaining
gaps include semantic widget completeness,
hidden-column reveal, independent consumer/backend conformance,
other browsers/assistive technology and human visual/accessibility certification.

## Reusable summary and focus interaction (AUR-FEEDBACK-001)

The audit found that `EditorFeedback`, field messages, validation, document sessions
and keyed form/grid reveal already existed. The only summary was application markup
in the QA editor, with no shared error/deferred grouping or first-focusable-error
interaction. The boolean from form reveal reported recognition/scheduling, not
successful DOM focus; disabled and unknown descendant targets could not reliably
be skipped. This increment fills those presentation/focus gaps without another
validator, document state model, message decoder or dialog framework.

`FeedbackSummary` (`aur-feedback-summary`) consumes the existing readonly
`EditorFeedback[]` through `[feedback]`. All non-deferred entries (`local`,
`definition`, `server`) appear under Errors in input order, including multiple
messages for the same path and root errors. Deferred entries have a separate
Deferred checks section; they never become errors or a success indication.
Messages render as Angular text, never HTML. The summary does not infer authorization
or filter protected messages: the application supplies only appropriate feedback.

```html
<aur-feedback-summary [feedback]="editor.feedback" [reveal]="reveal"
  [labelPath]="labelFeedbackPath" />
<aur-form [definition]="definition" [contexts]="editor.contexts"
  [collectionContexts]="editor.collectionContexts" />
```

```ts
import { type FeedbackReveal, type ValuePath } from '@alxarafe/ui-runtime';
// form is the application's viewChild(FormComposition) query.
readonly reveal: FeedbackReveal = path => new Promise(resolve => {
  const form = this.form();
  if (form) form.revealPath(path, resolve);
  else resolve(false);
});
readonly labelFeedbackPath = (path: ValuePath): string => /* application label */ '';
```

`[label]` defaults to Document feedback. Optional `[labelPath]` supplies accessible
application labels; the default uses Document for root feedback and does not expose
property names or opaque row keys. Without `[reveal]`, the component is a read-only
summary. `FeedbackReveal` accepts a typed path and returns `boolean | Promise<boolean>`:
true means focus actually reached the target. Applications can adapt other public
focus ports; do not return true merely because navigation was scheduled.

The native Focus first error button and public `focusFirstInvalid(): Promise<boolean>`
try non-root error paths in order, once per distinct path, until one focuses. Root
errors remain readable text rather than disabled pseudo-links. Deferred checks are
excluded from first-error navigation but can be explicitly revealed. Individual
path buttons and `focusFeedback(item)` attempt only that entry. Unknown, excluded,
removed, disabled or otherwise unfocusable targets return false, preserving the
initiator's focus and announcing a polite status when no target is found. Rejected
callbacks report a generic reveal failure, without displaying exception details.
Only a supplied entry can be activated. Pending requests ignore repeated activation;
replaced feedback, changed reveal ports, destruction or independently moved focus
stop subsequent attempts. Arbitrary application reveal callbacks must themselves
respect owner lifetime and focus changes while awaiting their own work.

`focus(): boolean` is an explicit application return target: it focuses the named
summary region. Rendering or refreshing feedback never moves focus, marks touched,
edits data or submits. The neutral summary uses native type=button controls,
semantic lists, named error/deferred sections, a named focusable region and a
polite result status. It inherits typography/colors and provides visible focus
and wrapping. Place it in existing theme content (for example `aur-theme-panel`)
for themed typography, including High Contrast. AUR-THEME-FEEDBACK-001 adds the
optional [interactive summary presentation](../../feedback/contracts/feedback-summary-presentation.md) port
and delegates the result text to the [passive port](../../feedback/contracts/feedback-messages-presentation.md).
The outer region and single atomic status remain runtime-owned; the public
inputs and focus/reveal methods are unchanged. Replacing the presentation can
restore the same logical action only within the current feedback/reveal snapshot
and without interrupting navigation or stealing independently moved focus.
Without a theme registry the neutral implementation remains available.

`FormComposition.revealPath(path, completed?)` adds an optional completion callback.
Its existing immediate boolean still means the path was recognized for scheduling;
`completed(focused)` runs exactly once with the actual focus result, or false for
unrecognized paths, destruction before rendering or focus moved elsewhere meanwhile.
Inactive tabs and collapsed sections still open through existing visual state.
Controlled visual state must be echoed by the application; if the target remains
hidden, completion is false. `DetailGrid.revealPath` now verifies actual focus,
including disabled controls, and row reveal tries columns in order until a control
focuses. Collection reveal uses the existing scroll region. Unsupported/root paths
never invent a field. Header/collection fallback and legacy reveal calls remain valid.
Malformed typed paths still reject under the existing path contract.

### Discard confirmation audit

`DocumentSession.requestDiscard` already accepts asynchronous `ConfirmDiscard`,
protects locked/reentrant/stale requests and delegates UI to the application.
`NavigationProtection` and `protectBeforeUnload` remain unchanged. No missing MVP
capability requires a new shared dialog primitive: the installed editor fixture now
uses native `dialog.showModal()` for modality, initial focus and keyboard containment,
handles Escape as cancellation, resolves the existing confirmation promise and
returns focus to the connected invoker. Applications own dialog text, styling,
lifetime, cancellation and routing. This is QA evidence, not a new public dialog API.

`tests/feedback.test.mjs` and compile-time fixtures cover grouping, all sources,
multiple messages, first-invalid skipping/deduplication, failed callbacks, concurrent
requests, refresh/destruction and focus return. Installed APF Chromium
`feedback.spec.mjs` exercises root/field/collection/keyed-row/cell errors, unknown and
disabled paths, separate deferred checks, keyboard activation, inactive tabs/collapse,
actual focus completion, no duplicate actions or edits, moved focus and destruction,
five themes plus structural frames, High Contrast and desktop/mobile layouts.
`editor.spec.mjs` consumes the shared summary and verifies native discard keyboard
containment, Escape, promise cancellation/confirmation and focus return. Remaining
MVP limits include application-specific labels/policy, arbitrary component focus ports,
hidden columns, non-Chromium/assistive-technology certification and human visual review.

### Lossless multiline TEXT (AUR-EDITOR-TEXT-001)

Lossless `field.TEXT` uses a labelled native textarea in both header fields and
keyed detail cells. Each explicit input event emits one raw `EditingInput` through
the existing field/grid intent adapter into `DocumentSession`; it emits no legacy
scalar event. LF line breaks, Unicode sequences and surrounding spaces are retained
exactly. Absent, null, empty value and empty raw text remain distinct session slots.
Rendering and context/theme refreshes do not edit the session. The textarea retains
DOM identity and focus across ordinary context updates and all five reference themes.
Readonly/disabled guards, feedback associations, invalid state and visible focus use
the existing bridge behavior. STRING and other scalar controls remain unchanged.

Native textarea DOM values normalize CR and CRLF to LF. Rendering does not normalize
the application/session value; an explicit input event records the native DOM value.
Exact preservation of original CR/CRLF spelling after a user edit is not provided.
No rich text, autosizing, semantic widget catalogue expansion or legacy renderer
behavior change is included. Installed APF Chromium tests cover header/keyed-cell
editing, event counts, states, restrictions and retained focus at desktop/mobile
widths across all five themes; non-Chromium and assistive-technology certification
remain outside this evidence.

### Lossless DATE interaction (AUR-EDITOR-DATE-001)

Lossless `field.DATE` keeps the existing labelled text input and adds a separately
labelled native date selection input. Both derive from the same session slot;
there is no second draft. The text input remains available for invalid/incomplete
text, unsupported scalar values, surrounding spaces and empty drafts. Rendering
never emits an edit or changes absent, null, empty value or raw distinctions.

The native control projects only exact `yyyy-MM-dd` Gregorian dates in years
0001–9999, using the existing temporal parser. Invalid or unsupported values leave
that control blank while the text input and session retain the original input.
One explicit native input event with a representable date emits one raw
`EditingInput`; the native change event emits nothing. Empty/incomplete native
events are ignored because the browser cannot distinguish them safely from clearing
an invalid draft. Use the text input or the explicit Unset, Set null and Empty text
buttons for those intents. No today's-date default, rollover, JavaScript Date,
timezone or locale conversion is applied to document data.

The existing validator owns Gregorian validity and declared inclusive/exclusive
bounds. A representable native selection may still violate declared bounds and
then receives the existing feedback. `bindDocumentEditor` projects DATE constraints
from the matching validation-plan field into `FieldRendererContext.dateConstraints`,
including fields below keyed collection rows. Direct context owners may supply the
same existing `DateFieldDefinition['constraints']` type. Native min/max use these
bounds, falling back independently to 0001-01-01 and 9999-12-31 when absent.
Exclusive bounds become the next/previous Gregorian day using the shared temporal
helpers. An interval with no representable dates gives the native control an empty
(reversed) range; invalid bound text falls back to the intrinsic endpoint while
validator diagnostics remain authoritative. Changing constraints updates attributes
and feedback without clamping or editing the stored value. Both inputs share
readonly/disabled guards, invalid state, feedback associations and visible focus.
Header and keyed detail-cell edits use the existing lossless intent adapters into
`DocumentSession`, without legacy scalar events. Both controls retain DOM identity
and focus through ordinary context and theme updates.

Installed APF Chromium tests cover text drafts, leap/non-leap dates, lexical/state
retention, native input/change event counts, bounds feedback, restrictions, keyed
cells and focus across five themes at desktop/mobile sizes. STRING, TEXT and ENUM
regressions remain covered by the existing editor suite. Native picker appearance,
locale-dependent display and popup interaction are browser-owned; automated evidence
covers the native input's value/event interface, not OS calendar-popup operation.
Non-Chromium and assistive-technology certification remain unverified. Native partial
segments are not durable drafts; use the text input for incomplete editing.

### Lossless TIME interaction (AUR-EDITOR-FIELDS-001)

`field.TIME` retains the same authoritative text path for `HH:mm:ss` and optional
fractions of one through seven digits. Original lexical width, incomplete drafts,
unsupported scalar slots and invalid values remain session-owned. The existing
TIME definition and validator own precision, clock validity and inclusive/exclusive
bounds. Rendering, theme changes and metadata refreshes never edit the document.

`bindDocumentEditor` derives `FieldRendererContext.timeDefinition` from the matching
header or keyed-row validation plan. Direct context owners may supply the existing
`TimeFieldDefinition` type. Only an admitted whole-second definition
(`fractionalDigits: 0`) enables a separately labelled native time assistant.
Native `step=1` and min/max hints use that exact grid; exclusive endpoints advance
by one second without rounding or clamping any stored value. A malformed or empty
definition interval disables the assistant rather than inventing usable bounds.
Fields permitting fractions stay text-only: native assistance for fractional
precision and lexical width is deliberately not claimed.

One explicit native input selection emits one raw intent. A native `HH:mm` choice
explicitly selects `HH:mm:00`; this maps native minute syntax to the existing
required-seconds contract and never rewrites an existing draft during rendering.
Native empty, malformed, fractional or blocked events emit nothing and restore the
same DOM input from the current document projection. Native change events emit
nothing. Native choices outside declared bounds retain their exact selected time
and receive ordinary validation feedback. Use text or the existing explicit state
buttons for empty drafts, absence and null. No timezone or Date conversion is used.

Whole-second selection, ignored events, all fractional widths, constraints, keyed
cells, permissions, feedback, single-channel events and DOM/focus across five themes
are covered by unit and installed-APF Chromium desktop/mobile tests. Native picker
popup behavior, other browsers and assistive-technology certification remain outside
this evidence. DATE behavior and its regression tests are unchanged.

### Lossless offset DATETIME (AUR-EDITOR-FIELDS-001)

`field.DATETIME` uses the existing lossless text input, in headers and keyed detail
cells. It preserves `Z`, explicit positive/negative offsets (including signed zero),
fraction widths of one through seven digits, trailing zeros and original lexical
form. Partial offsets, missing zones, invalid clocks, unsupported scalar slots and
empty drafts stay editable and remain unchanged in the session. Only an explicit
text input emits a raw intent; there is no legacy scalar event or second draft.

The existing offset-instant validator remains authoritative for declared precision,
offset/year limits and inclusive/exclusive instant comparisons. Equal instants with
different spellings remain distinct editing values; exact 100 ns bounds do not
rewrite either spelling. Metadata, feedback and theme refreshes do not mutate state
or steal focus. DATETIME deliberately has no native assistant: `datetime-local`
does not represent offsets, and no native control is asserted to preserve this
complete contract. No implicit local/UTC conversion, timezone inference or Date API
is introduced. The text editor capability is complete for the supported profile;
native offset-aware assistance remains unavailable.

Focused units and installed-APF Chromium desktop/mobile tests cover offset and
fraction spelling, invalid drafts, exact bounds, metadata changes, permissions,
associated feedback, keyed reorder, single-channel events and focus/DOM identity
across five themes. Other browsers and assistive-technology certification remain
outside this evidence.

### Lossless UUID text (AUR-EDITOR-FIELDS-001)

`field.UUID` reuses the existing lossless text editor without an extra component.
The existing UUID validator owns `casing: 'lower' | 'either'` and the canonical
hyphenated grammar. Lowercase, uppercase and mixed-case text retain their original
spelling; a lower-only policy reports uppercase text as invalid rather than fixing
it. Incomplete UUIDs, invalid characters, compact/braced/whitespace forms and
unsupported scalar slots remain editable and session-owned. No UUID generation,
case normalization or automatic choice occurs. Absent, null, empty value and raw
drafts remain distinct; text edits use the existing raw intent channel exclusively.

Focused units and installed-APF Chromium desktop/mobile tests cover both casing
policies, exact header/keyed-row slots, invalid drafts, metadata refresh without
mutation, permissions, feedback associations and focus/DOM identity through five
themes. UUID editing is complete for the existing validation profile. Other browsers
and assistive-technology certification remain outside this evidence.

### Lossless BINARY Base64 text (AUR-EDITOR-FIELDS-001)

`field.BINARY` reuses the existing labelled textarea so invalid LF-delimited or
wrapped Base64 drafts remain visible and editable instead of being stripped by a
single-line input. No new component, upload control, decoded buffer, file contract
or binary conversion is introduced. Text edits produce raw `EditingInput` through
the same header/keyed-cell adapters. Absent, null, empty value, empty raw, canonical
value and invalid/unsupported slots retain their distinct session envelopes.

The existing `format: 'base64'` validator alone checks canonical RFC 4648 text,
including padding and unused pad bits. Whitespace, incomplete padding, Base64url
and other unsupported forms remain in the document and receive feedback; they are
never trimmed, decoded, repaired or silently accepted. Empty Base64 is valid under
the existing profile; required/nullable policies remain independent. Changing these
policies or rendering feedback does not edit the document.

Canonical Base64 editing and LF draft preservation are complete for the supported
profile. As with TEXT, native textarea display folds CR/CRLF to LF. The session
retains original CR/CRLF exactly through rendering, theme and metadata refreshes;
an explicit user input records the native textarea value. Exact original CR/CRLF
spelling after an edit remains a limitation, not a binary-conversion contract.

Focused units and installed-APF Chromium desktop/mobile tests cover canonical and
noncanonical text, all slot distinctions, unsupported scalar values, presence-policy
refresh, CRLF session retention, readonly/disabled controls, feedback, keyed reorder,
single-channel events and focus/DOM identity through five themes. File uploads,
other encoding profiles, other browsers and assistive-technology certification are
outside this capability.

### Lossless optional controls (AUR-EDITOR-OPTIONAL-001)

`kind: 'control'` fields with `controlId` may now supply `documentInput` in the
existing renderer context. Header fields and keyed detail columns use the same
adapter, `DocumentSession` and field/grid intent channels. `ControlRequest`,
`ThemeRegistry`, `ThemeResolver`, alternative ordering, capability negotiation and
presentation checks retain their existing meanings. No registry, validator,
document envelope or third-party control API is added.

The adapter mounts the resolved scalar control only for a `value` slot whose
primitive value occurs exactly in the effective requested domain. Strings,
booleans and null retain their types and lexical forms. Null and empty string are
passed only when explicitly included in that domain. The control receives the
effective scalar `context.value` and request, permissions and feedback context,
with `documentInput` removed. Existing third-party controls therefore need no
knowledge of `EditingInput` and keep their scalar `valueChange` contract.

Absent, unknown and raw inputs never become a first option or a fabricated null
value. Even raw text exactly matching a declared option remains raw. These states,
and a valid request with no compatible representation, use an accessible neutral
fallback instead of mounting a scalar control with an unrepresentable value.
Its indexed selector offers the exact requested domain, with a disabled placeholder
when there is no current value match. Type-labelled options distinguish boolean
false, text "false", null and empty text. Selection explicitly emits a value slot;
an incompatible presentation does not change the selected value or bypass the
resolver by mounting an incompatible implementation. Malformed requests, unknown
control identities, semantic mismatches and capability errors still reject.
Choice-selector/optional-control combinations remain rejected.

A labelled draft textarea is always available, including beside a compatible
scalar control. It uses the existing lossless input implementation and keeps
unsupported, invalid and incomplete text editable. Unset, Set null and Empty text
retain their distinct intents, even when outside the control domain or invalid
under the independent validation plan. The existing validator alone owns feedback
and submission admissibility; a control domain is not a new validation rule.

One scalar output or fallback selection emits one `EditingInput` through
`FormFieldEdit`/`DetailGridEdit`, with no matching legacy scalar event. Out-of-domain
outputs, retired renderer outputs and readonly/disabled edits are suppressed.
Ignored fallback placeholder events restore its current display without emitting.
Rendering, resolution, theme changes and request/domain/presentation changes never
edit the session. Scalar implementations retain their ordinary responsibility to
emit `valueChange` for user edits, respect their advertised capabilities and render
the supplied scalar/permission/accessibility context correctly.

An unchanged resolved component retains its instance and DOM during context
updates. Changing implementation recreates that implementation's DOM; the adapter
restores logical focus after rendering when focus was inside and has not moved
elsewhere. Draft textarea identity survives scalar/fallback and theme changes.
Replacement cannot preserve implementation-specific popup or caret state. Textarea
CR/CRLF display follows the existing TEXT limitation: rendering retains the exact
session slot, while an explicit edit records the native textarea value.

Focused units and installed-APF Chromium desktop/mobile tests cover exact domains,
raw/unknown/absent/null/empty states, capability fallback, request/presentation/domain
refresh, single-channel outputs, permissions, feedback, keyed reorder, focus and
five themes. Existing scalar editor and legacy optional-control suites remain
mandatory. Other browsers, arbitrary third-party implementation behavior and human
assistive-technology certification remain outside this evidence.

## Nested objects and explicitly catalogued leaves

`DocumentObject` is recursive. A FORM field's `ValuePath` can traverse several
objects, or objects inside keyed collection rows, before reaching a scalar leaf.
The existing binding, lossless edit, validation, feedback and session operations
use that complete typed path. No flattening or extra editor is required. For
example, a leaf in a row object can be catalogued with:

```typescript
const notePath: ValuePath = [
    { kind: 'property', name: 'orders' },
    { kind: 'row', key: 'order-a' },
    { kind: 'property', name: 'address' },
    { kind: 'property', name: 'note' },
];
```

Supply this path in an ordinary `FormFieldDefinition`, its renderer options by
field ID, and its placement in a layout group. Tabs, sections and groups order
these explicit leaves independently of document property order. Objects do not
automatically become scalar controls or collection rows. Independently identified
collections, including collections inside row objects, use their complete typed
paths and ordinary collection placements. Multiple branches can coexist in one
session and one composition.

`GridColumn.field` still addresses one immediate row property. A name containing
dots is a literal property name, never a nested path. An object-valued column is
not a scalar editor. Present a deeper row-object leaf as an ordinary FORM field
with its complete keyed path; present a nested collection through its own explicit
collection catalogue entry. This preserves the public GRID contract.

Readonly and disabled restrictions accumulate through object/collection ancestry;
saving also locks edits. Presentation cannot override these restrictions. Validation
recurses through the independent plan and associates feedback with complete paths.
`revealPath` recognizes exact catalogued leaves before delegating collection-cell
paths to a grid, opens their owning tab/section and reports actual focus completion.
Excluded entries and unknown paths are never inferred or revealed.

The application owns catalogue/permissions and must reconcile explicit paths when
a referenced parent row disappears. Binding a stale or missing included path fails;
it does not create objects, retarget another row or guess an index. Stable row keys
preserve drafts and touched association through reorder. Retire the removed row's
interaction prefix with `updateFormInteraction(state, { kind: 'forget', path: prefix })` before key
reuse; reset interaction state on a document lifetime change as described above.
These presentation operations do not alter dirty state or validation. Session
discard/save remain authoritative for the whole nested document.

Object topology must be prepared by the application. There is no generic recursive
form generator, arbitrary object-branch insertion/removal command, or automatic
catalogue reconciliation. Existing structural depth limits still apply. Native
textarea newline handling and third-party control limitations are unchanged.
The [nested-object audit and evidence (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/nested-object-editor.md) records the
supported scenarios and the intentional GRID boundary.

## Semantic messages (AUR-I18N-004)

Validation and diagnostic messages now carry optional `messageDescriptor` data
alongside their unchanged English `message`, source, code and path. Pure producers
remain independent of Angular and language state. Bindings preserve semantics in
optional `feedbackMessages` arrays while retaining English string projections;
presentation resolves descriptors reactively without revalidation. Generated grid
row labels have explicit `labelDescriptor` metadata and a literal consumer override.
External strings remain literal unless their producer supplies a descriptor.
See the [semantic message and compatibility contract](../../internationalization/contracts/internationalization.md#semantic-validation-and-feedback-aur-i18n-004)
for serialization/deep-equality consequences and the
[coverage audit (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/internationalization-feedback.md) for verification.


### Optional field modification state

Document bindings derive `FieldRendererContext.dirty` from the original and
current STATE fields using the existing exact equality semantics, including
absence, null, raw drafts and numeric equivalence. Collection cells are matched
by typed row key, not position. A new row has no baseline, so its fields are
modified; reorder alone does not mark its existing fields. Manual contexts can
omit the member. Controlled presentations receive the same optional value in
`EditorAccess.dirty`. It is independent of `interaction.touched` and of
validation, and is not an edit capability or wire value. Save acceptance or
discard uses the existing session baseline; no additional state is stored.

The neutral native editor exposes `data-aur-dirty="true"` on modified controls.
Default uses this public presentation hook only for editable, unfocused,
non-checkbox controls without validation errors, changing only the border color.
Other themes may ignore the hook or use a different indication. Custom renderers
receive the semantic context and need not adopt any particular appearance.
The existing document-level unsaved-change indicator remains available independently.
