# Declarative business actions and document parameters

AUR provides transport-neutral document parameter resolution, scoped action
admission and identity-only list actions. It does not execute business operations, change the
`actionSelected` event, implement a response protocol or own a second document
lifecycle. `ContextAction` remains the presentation contract.

## Definition and invocation

An action may opt into parameter resolution by providing a `parameters` array.
Each `ActionParameterBinding` has a unique nonempty parameter name and an
absolute typed `ValuePath`. There is no expression evaluation, dotted-path
traversal, array-index addressing, arbitrary method invocation or implicit
whole-document payload. An explicit empty array describes a parameterless
business action. Omitting the array retains the existing ID-only action.

```ts
import { resolveDocumentAction, type FormDefinition } from '@alxarafe/aur';

const definition: FormDefinition = {
    id: 'shipment',
    label: 'Shipment',
    fields: [
        { id: 'weight', artifact: 'field.DECIMAL', path: [{ kind: 'property', name: 'weight' }] },
        { id: 'destination', artifact: 'field.STRING', path: [{ kind: 'property', name: 'destination' }] },
    ],
    actions: [{
        id: 'calculateTransport',
        label: 'Calculate transport',
        enabled: true,
        parameters: [
            { name: 'weight', path: [{ kind: 'property', name: 'weight' }] },
            { name: 'destination', path: [{ kind: 'property', name: 'destination' }] },
        ],
    }],
};
```

A consumer that already uses `DocumentSession` and `bindDocumentEditor` keeps
its existing `(actionSelected)` handler. For a parameterized action, call the
resolver synchronously with the current effective definition and the actual
immutable `session.state`, plus the same validation plan used for the editor.
The following is a fragment of a consumer handler, not a complete application:

```ts
const state = session.state;
const result = resolveDocumentAction({ definition, actionId, state, plan });
if (result.kind === 'ready') {
    // Consumer dispatches the named operation using result.intent.inputs.
    // It owns target/operation mapping, request correlation and transport.
} else {
    // Consumer presents the relevant diagnostics using its feedback policy.
}
```

A ready intent contains `formId`, `actionId`, local `revision`, an immutable
map of exact selected inputs and any explicitly admitted deferred checks. A
blocked result contains only structured diagnostics, never a partial payload.
The intent is not a request ID, a save submission, authorization evidence or
an indication of backend success.

## Field admission and value semantics

- This increment only resolves paths explicitly declared as nonexcluded fields
  in the effective form definition. Absolute keyed paths are supported when
  declared as fields. The separate detail-grid resolver below extends this
  boundary only for explicitly selected collection columns. List origins use the separate identity-only contract below, not document
  parameter resolution.
- Excluded fields and paths below excluded collections cannot be extracted.
  This is a local catalogue boundary, not a server permission guarantee.
  Read-only or disabled edit capabilities do not themselves prohibit use of a
  readable field in an independently enabled action.
- `validateDocument` is evaluated against `state.current`, never `original`.
  Use its existing parsed slots, including successfully validated raw text;
  never read a formatted DOM value or the legacy scalar projection. Exact
  numeric strings are not converted to JavaScript `Number` or reformatted.
- Invalid selected fields and relevant definition errors (including ancestor
  errors) block the entire intent. Unrelated field errors do not gate an action.
  Parameter policy can restrict but never relax the field validation plan.
- `required` defaults to true. A validated absent slot is omitted only when
  `required: false`. A missing field/path is not an optional absent slot.
- `nullable` defaults to false. An explicitly nullable binding may transmit
  `null` only if allowed by the field plan. Empty text and `false` remain values.
- Deferred checks block by default. `allowDeferred: true` admits a locally
  parsed pending value and returns its checks, still unconfirmed. The receiving
  operation must perform authoritative validation. The flag never waives
  an actual local validation error.
- Unknown, disabled or nonparameterized actions return blocked results. Invalid
  parameter metadata (including duplicates and malformed paths) rejects as a
  definition/programming error. Parameter and path arrays must be ordinary dense
  arrays of own data entries, without extra members or custom iteration. Binding
  and path segment records must contain data properties, not accessors. Callers
  must supply an admitted `DocumentState`.
- Form, detail-grid and list-grid business action catalogues must contain dense
  ordinary arrays of plain data records, with own `id`, `label` and `enabled`
  members. Accessors, custom iterators and unexpected array members are rejected
  before reading identities or permissions. Compute effective permissions in the
  application and supply their data snapshots, not executable metadata.
- Resolution does not advance the document revision, change draft/original,
  mark submitted, acquire a save lock or emit any event. The existing action
  gate remains responsible for UI admission, including scope and visibility.
  The resolver alone is not proof of a genuine user interaction.

## Dispatch and response ownership

The application owns the mapping from an action ID to a registered operation,
transport, in-flight policy, error presentation and application of responses.
It must use the current authorized catalogue when resolving a received action.
It must also correlate a response with its originating session, document state,
operation and attempt identity; a revision alone is not globally unique. A late
response must not overwrite more recent edits or a replacement session. Backend
failure does not prove that no effects occurred or that a retry is safe.

A lookup that returns values for the draft is not a save operation. Use existing
public edit/session and feedback contracts for results; use existing submission
and reconciliation contracts for actual persisted changes. Navigation and related
record lifecycles remain application-owned. No theme receives parameter values
or changes action semantics. The presentation composition strips parameter
metadata. Root, tab and section actions retain their established string ID
channel; detail-grid and list-grid actions have separate origin events.

## Form host admission (AUR-ACTION-CONTRACT-001C)

Root, tab and section action outlets retain their existing admission gate and
string ID event. The host derives a private semantic identity from the current
parameter catalogue (name, typed path and effective required, nullable and deferred
policies). Observed changes, including switching between an omitted and an explicit
empty parameter list, retire the affected action's captured callback without
remounting the presentation. Parameter order is retained in the identity. Equivalent
explicit/default flags, label/icon changes and document value edits do not change
that identity. Themes never receive the metadata or resolved values. The application
continues to resolve the current document snapshot synchronously on the admitted
ID, using the existing resolver; it must not dispatch a blocked result. No second
event, transport or save lifecycle is introduced.

For document-backed forms, bind `[editingIdentity]="snapshot.editingIdentity"`
on `FormComposition`, alongside the existing contexts and collection contexts.
The adapter supplies a document-level token even for action-only forms.
This token retires root, tab and section callbacks on accepted document replacement,
confirmed dirty discard or a different session with the same form ID. Ordinary
edits, catalogue refreshes and row operations do not change the document lifetime.
Manual owners can use `createEditorBindingIdentity()` and replace their token
when changing logical documents. Omitting the optional input retains the existing
form-ID-based admission; it cannot detect an otherwise indistinguishable replacement.
The token is not emitted or exposed to the presentation and is not authorization.

## Detail-grid action origin and parameters (AUR-ACTION-CONTRACT-001D1)

`DetailGridContext.actions` describes collection-origin business actions;
`DetailGridRow.actions` describes each stable row's effective catalogue. IDs are
unique within a scope, not across rows. The consumer may reuse one row action
metadata template for many rows. Existing `parameters` remain absolute typed
paths. Row actions may additionally declare `rowParameters`, using the same
binding structure with a single property segment relative to the originating
row. Names must be unique across both arrays; collection actions cannot declare
row-relative parameters. Omitted arrays retain the ID-only distinction.

`resolveDetailGridAction({ definition, context, selection, state, plan })` checks
that the current effective collection descriptor, grid identity and typed path
agree and the selected row exists in both the current grid and document. It
resolves only the selected scope's effective action. The existing document
resolver and validation policies apply, with one additional eligible path set:
explicitly bound immediate column properties in that collection, and for a row
origin only that row. Already declared, nonexcluded absolute form fields remain
available. No row index, selected-row guess, formatted value, implicit row
payload or whole collection extraction is supported. Exclusion takes precedence
over column eligibility; stale or missing origins block even empty parameter
lists. Grid-disabled state blocks business actions, while readonly alone does
not imply an independent business action is prohibited. The caller must supply
current authorized context and respect session locks and operation policy.

The immutable ready intent adds `origin` (collection identity/path, optional
stable row key, action ID) for local dispatch/correlation; it does not represent
a server identifier or permission. Neither grid values nor row labels supply
parameter values. The existing `FormActionsGate` can receive the internal
business-action projection with no parameter metadata in the visual context.
No structural add/remove/reorder event is changed. The contract is connected to detail-grid hosts and the existing document
binding adapter as described below.

## Detail-grid host integration (AUR-ACTION-CONTRACT-001D2)

Standalone `DetailGrid.actionSelected` emits an immutable
`DetailGridActionSelection`, containing only collection identity/path, optional
stable row key and action ID. `FormComposition.collectionActionSelected` forwards
that same origin for both placed and unplaced collections. The existing form
`actionSelected` remains a string; `gridChange`, `collectionChange`, cell edit,
paging and touch channels remain unchanged. Collection and row business actions
reuse the existing `formActions` presentation port, with no parameter metadata
or resolved values exposed to the theme. Structural actions retain their ports.

The form-owned grid admission source checks the current form identity, exact
collection placement and path, selected tab and section expansion before exposing
any action. Removal, exclusion, hidden placement and semantic changes retire
observed callbacks. A standalone grid uses its own current effective context.
Readonly alone does not disable independent business actions; disabled state and
explicit effective action flags do. No callback constitutes backend authorization.

`DocumentBindingOptions.collections[id].actions` optionally supplies the effective
collection catalogue; `rowActions(row)` optionally supplies a catalogue for each
current immutable `DocumentRow`. The adapter snapshots declarations and resolves
row-relative paths to absolute keyed paths, without changing document state or
inventing permissions. The consumer owns those catalogues and uses the existing
`resolveDetailGridAction` synchronously against its current document and context
when handling the origin event. No action values are transported by the theme.

## List-grid business origins (AUR-ACTION-CONTRACT-001D3)

`ListGridContext.actions`, `selectionActions` and `ListGridRow.actions` are
independent effective catalogues, with unique IDs within each scope. They use
`ContextAction` and intentionally reject document parameter metadata. A list is
not a document editing tree. No formatted cells, inferred values, record
snapshots or automatic cross-page loading are used to resolve action inputs.

`ListGrid.actionSelected` emits an immutable `ListGridActionSelection` with
`listId`, `actionId` and a discriminated origin: `list`, `row` with `rowKey`, or
`selection` with the complete controlled `keys` snapshot (including off-page
keys). No action is implied by clicking or changing selection. Empty or absent
controlled selection cannot activate selection actions. Disabled, readonly and
busy retain the established ListGrid interaction lock. A removed row, removed
or disabled action, changed selection keys, changed list identity or replaced
presentation retires observed callbacks through `FormActionsGate`. Changes to
labels or visible ordering alone do not reinterpret a stable row identity.

All scopes use the existing `formActions` presentation. Row groups are labelled
and placed outside the independently replaceable list body in this increment;
inline row placement is not yet a list-body port capability. No official theme
or list-body contract is modified. No keys outside the visible page are fetched
or assumed to be authorized. The consumer maps the opaque keys to its current
record authority, parameters and operation policy, and correlates responses.
This is not a bulk-operation, transport or document validation API.

## Capability status and independent consumer acceptance

The following distinction is normative for this beta candidate: local UI
admission and resolution are not execution, persistence or authorization.
The application retains ownership of business operations and their results.

| Capability | Candidate status |
| --- | --- |
| Root, tab and section actions; named document parameters | Implemented; focused resolver and admission tests. Independent consumer demonstrates a header lookup. |
| Collection and keyed row business actions; absolute and row-relative parameters | Implemented; focused resolver and host tests. Independent consumer demonstrates a keyed price lookup and selective draft edit. Collection-origin actions have focused coverage, not a dedicated consumer browser scenario. |
| List, record and controlled selection origins | Implemented; focused admission tests and independent list/related-document scenarios. Record keys can span pages; arbitrary document parameter extraction is not part of the list contract. |
| Results displayed without editing; results applied to a draft | Demonstrated by consumer code through public formatting and edit APIs. No generic response mapping, action-result mutation protocol or automatic dispatch is implemented in AUR. |
| Request correlation, response validation, errors and late responses | Consumer-owned; covered by simulated-operation unit tests. No production transport or authorization is claimed. |
| Inline list row-action placement | Pending: current row action groups are outside the list body. A reusable placement port must be designed and accepted in AUR before consumer adoption. |
| Manual and mixed-page composition | See the [separate capability register (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/architecture/manual-page-composition.md), including password entry and login/logout/About acceptance examples. |
| ARP integration | Pending separate real integration; this contract does not define ARP targets, operation names, HTTP endpoints or a server response schema. |

### Evidence (13 December 2026)

- AUR focused checks: 142 passing checks in
  `20261213T090232Z-test-dzrELD` plus six in
  `20261213T090331Z-test-kehyIK`. The first run failed to import a test fixture;
  the second corrected only that test import. The source fingerprint of the
  corrected 703-file snapshot is
  `ab3a10de3c28ebb5e8de19187ee740d4d83478339111c135d64c64cab55de9c1`.
- An isolated clean commit of that source supplied seven installed APF archives
  to Showcase. The corrected consumer candidate passed 47 unit tests and 22
  browser cases (11 desktop, 11 mobile). The first browser run passed 20 cases
  and failed the two related-record cases on a locator error; the corrected
  locator passed both. This is focalized integration evidence, not a release pin.
- The independent examples cover declared inputs, exact arithmetic, read-only
  lookup results, selective draft changes, response correlation, cross-page
  selection and related-record navigation without replacing the editor session.
  The examples are documented in the Showcase consumer's
  `docs/order-business-actions.md`.

Complete repository acceptance, installed-APF regression coverage and manual
visual review of all themes remain separate gates. The focused evidence above
must not be described as general visual, accessibility or release acceptance.
