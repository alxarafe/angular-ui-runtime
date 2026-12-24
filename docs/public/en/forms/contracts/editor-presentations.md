# Controlled editor presentation ports (AUR-THEME-EDITOR-001C2B)

## Status and boundary

Unit 1 supplies registration, typed contexts, observation admission, the controlled
outlet, renderer attachments and the packaged Default catalog. Unit 2 migrates
`DocumentInput`, `DocumentControl`, `ChoiceSelector` and scalar `FormFieldOutlet`
routes to that outlet. Form and keyed DetailGrid reveal request the presentation's
logical value/draft focus before native compatibility fallback. ListGrid query
`presentationOnly` deliberately keeps its scalar artifact route.

**C2B2 integration is implemented and externally reviewed.** Final acceptance
requires the complete Docker `./bin/check` and verified source/evidence integrity.
The C1 integration matrix below is distinct from exhaustive external presentation
conformance, which remains EDITOR-001D.

Functional hosts own exact field projections, native DATE/TIME adaptation, current
domain admission and one outward scalar/lossless channel. Existing artifact and
optional-control resolution selects delegated renderers; a presentation chooses
placement, never the renderer implementation. Synchronous scalar renderers retain
their DOM across compatible page updates, while captured page observations retire
with the host's option meaning. Exact optional-domain positional observations
retire on domain/control replacement independently of the correction draft.
Delegated surface replacement restores its logical role without remounting an
unrelated draft or focusing anonymous renderer action buttons.

Presence indicators and Unset/Set null/Empty text remain host-owned, outside the
value port, pending PRESENCE-001. No dictionary metadata or validation engine is
introduced. The private installed-APF `?scenario=editor-hosts` fixture exercises
actual host replacement, exact drafts, single-channel edits, owner retirement,
readonly reconciliation and reveal focus.

## Catalog and resolution

`ThemeDefinition.editors?: EditorPresentations` accepts exactly these keys:

| Field keys | Additional compositions |
| --- | --- |
| `field.BOOLEAN`, `field.STRING`, `field.TEXT`, `field.INTEGER`, `field.DECIMAL`, `field.UUID`, `field.DATE`, `field.TIME`, `field.DATETIME`, `field.ENUM`, `field.BINARY` | `choice-selector`, `optional-control` |

`EDITOR_KEYS` is the frozen public key list. There are no keys for machine integer
widths, individual fields, presence states or theme variants. Several keys can
share one representation.

`ThemeResolver.resolveEditor(key): EditorResolution` returns a frozen
`{key, component, source}`. It resolves the active entry, then the Default entry,
then the runtime's neutral `AurEditorValuePresentation` with `source: 'legacy'`.
An active Default entry reports `default`. Missing entries are silent, independent
of other entries, artifacts, frames or controls. No parent chain or second registry
is introduced. `RegisteredThemeDefinition.editors` is always a detached, frozen
map; caller components are not frozen. Legacy Defaults may omit all or individual
entries, including when a normalized theme is reused.

Unknown keys, undefined entries, non-plain collections, accessors, symbols, hidden
entries and invalid component contracts reject. Presentations must be compiled
standalone Angular components with public `context` input and prototype `focus`
and `reconcile` methods. Registration checks structure, not arbitrary behavior.

The packaged Default exports the frozen complete `DEFAULT_EDITORS` catalog and
`DefaultEditorPresentation`, an alias of the runtime's reusable neutral
`AurEditorValuePresentation`. Its thirteen entries share that display-only
representation. The runtime has no Default-package dependency. Existing artifact
and optional-control precedence is preserved by host-owned attachments.

## Typed controlled context

`EditorPresentationContext` contains:

- `key`, opaque reference-checked `binding`, and `channel: 'scalar' | 'lossless'`.
- Ordered immutable `surfaces`, each with an opaque `identity`, functional `role`
  and `EditorAccess` (`id`, label, describedBy, invalid, disabled, readOnly).
- Optional paging projection (`previous`, `next`, `busy`, label, error).
- `observe(EditorObservation): EditorObservationResult`, supplied by the host.
- Optional `attachRenderer`, supplied only by the functional host for admitted
  renderer surfaces.

Surface variants are exact text (single/multiline), boolean, positional selection,
native date/time assistance and host-owned renderer delegation. Text is always a
string, including numerical-looking text. Selected tokens are opaque strings;
they do not encode document values. Hosts supply a disabled placeholder option
for unrepresentable states. Selection snapshots require unique tokens and a
selected token present in the supplied options. No first option is invented.

`createEditorSurfaceIdentity()` creates a frozen opaque token. Display snapshots
detach/freeze nested arrays, access objects, options and paging; they retain
binding/surface identities and callback references. They never freeze caller data,
store drafts separately, coerce values, infer domains or validate field syntax.

Observations are `text`, `boolean`, `selection`, `native-input` and `page`.
`EditorObservationResult.admitted` means admission to the host's intent channel,
not validity or persistence. The host still owns exact EditingInput adaptation,
channel selection, current domain/capability checks and DATE/TIME policies.
`reconcile: 'surface'` explicitly requests display restoration; `none` preserves a
host-specific ignored-event policy. No presence observation exists.

## Lifecycle and observation admission

`AurEditorPresentationOutlet` wraps the supplied context with runtime admission
using C2A binding/mount/surface reference identities. Capture the context's
`observe` function and surface token **when an interaction originates**, including
any deferred edit or page request. Reading a newer context only when queued work
runs loses origin and violates the presentation contract.

Binding/channel/key or implementation replacement retires old observations.
Changing a surface's protocol/options retires that surface; changing selection
options also retires captured page observations. Removing/readding a surface
retires its prior observations even if its token is incorrectly reused. Ordinary
text/checked/selected projections, labels and feedback do not retire observations.
Unrelated text surfaces survive selection-page changes, retaining rapid input.
Permission and busy restrictions, option membership and disabled options are
checked against the current context before invoking the host callback. Renderers
cannot submit observations through a different surface protocol.

The outlet refreshes the latest controlled projection before checking a captured
observation. It rejects retired C2A document binding identities even before a
consumer refresh. Host-rejected observations can force reconciliation even if the
context value did not change. No document edit occurs on snapshotting, resolution,
mounting, replacement, focus or reconciliation. Manual hosts retain the C2A duty
to communicate otherwise invisible lifetime replacement with a new binding token.

## Focus and reconciliation

`EditorPresentation` has a required input, `focus(role): boolean` and
`reconcile(surfaceIdentity): void`. Optional `activeRole()` improves role capture
before implementation replacement. Roles are `value`, `draft`, `assistant`,
`previous` and `next`. A successful focus result must describe actual focus.

Unchanged binding and component preserve the component/DOM. The reusable
presentation tracks surfaces by identity and avoids unnecessary value writes when
reconciling. Compatible native caret can therefore survive ordinary context
updates. Replacement restores the captured logical role (then value) after render
only when focus was inside and has not moved elsewhere. Popup state and caret
transfer across different components are not guaranteed. Form and keyed DetailGrid
`revealPath` request value/draft roles through their functional field host, with native fallback for legacy renderers.

Reconciliation is scheduled explicitly after render and checks the current mount
and surface. It writes the current value/checked/selection without observations;
Angular value-binding equality is not used as a substitute for restoring rejected
DOM mutations. Native text/textarea limitations remain browser-owned.

## Renderer attachment outlet

`AurEditorRendererOutlet` takes `[context]` and `[surface]`. Only the functional
host supplies `attachRenderer(target, surface)`; no component override can be
passed to the outlet. The host must resolve/admit the renderer using existing
ThemeResolver/control rules and capture C2A guards for its scalar outputs.

The returned `EditorRendererAttachment` has `update`, `focus`, `active`,
`reconcile`, and `destroy`. Updates carry the latest guarded context. Binding or
surface replacement destroys the old attachment; ordinary updates retain it.
The controlled outlet wraps the attachment capability: the host receives the
canonical current surface and guarded context, never access flags or IDs copied
by a presentation. Attachment requests require the originating binding, mount
and renderer surface to remain current. After retirement, captured factories
reject, resource operations are inert, and idempotent destruction still cleans
up the owned resource. A changed delegated target remounts that resource without
retargeting an old capability. Direct renderer-outlet use likewise selects its
surface from the supplied context rather than trusting a separate surface copy.
This is protocol admission, not a sandbox for arbitrary third-party JavaScript.
The host owns capability/domain changes, retiring contexts and instance-resource
cleanup. The presentation only chooses its placement. The outlet itself does not
adapt domains or ENUM values; the integrated functional hosts own those decisions.

## Minimal consumption

Existing zero-customization usage remains `provideAur()` with normal CSS loading.
It requires no new provider or catalog configuration.

Select the reusable representation for one controlled port:

```ts
const theme: ThemeDefinition = {
    id: 'my-theme',
    cssClass: 'theme-default',
    editors: { 'field.STRING': AurEditorValuePresentation },
};
```

Bind a host-produced context through public APF exports:

```html
<aur-editor-presentation-outlet [context]="editorContext" />
```

An external component implements `EditorPresentation`, receives the guarded
context and may reuse `AurEditorValuePresentation` or render its own structure.
It must forward observations, preserve accessibility/feedback and permissions,
report real focus and restore its own current DOM in `reconcile`. The installed
APF fixture `?scenario=editor-ports` demonstrates a minimal external implementation,
Default fallback, role focus, captured deferred edits/pages and host attachment.
It is repository-local QA, not a distributed demo or exhaustive conformance suite.

## Acceptance and pending work

| Requirement | Implementation and integration evidence |
| --- | --- |
| Thirteen keys, registration/snapshots, independent resolution, legacy omission | Implemented; Node/type tests |
| Complete official Default and reusable public export | Implemented; installed APF fixture |
| Controlled lifecycle, independent surfaces and page guards | Implemented; Node and installed Chromium probes |
| Explicit reconciliation, role focus and compatible caret | Implemented for the controlled outlet; installed Chromium probes |
| Host-selected attachment lifetime | Implemented; installed APF attachment probe |
| Existing scalar/lossless routes, presentationOnly, exact document behavior | Preserved unchanged; existing suites remain required |
| DocumentInput/DocumentControl/ChoiceSelector migration | Implemented; `editor-hosts.spec.mjs` exercises all thirteen catalog entries through live hosts |
| Eleven field projections, native policy adapters and outward channel integration through the new port | `editor-hosts.spec.mjs` covers replacement, exact drafts, feedback, restrictions and scalar/lossless channels; existing DATE/TIME/UUID/DATETIME/BINARY/editor suites cover native and keyed-session behavior |
| Reveal/focus, obsolete work and C1 integration | `editor-hosts`, `editor-ports`, `editor-lifecycle`, `editor-optional`, `selector` and `editor-extraction` browser suites cover offscreen reveal, prior drafts, pre-destruction outputs, independent edit/page retirement, Default fallback, presence separation and ListGrid presentationOnly |
| Exhaustive external presentation conformance | EDITOR-001D |

No package/version/dependency/provider change or visual redesign is included.
Existing reference images and tolerances must remain unchanged. After external
review, final acceptance requires the separately authorized complete Docker
`./bin/check`, which includes APF builds, isolated consumers and Chromium; no extra standalone test/pack is required.

## Monetary DECIMAL editing (AUR-MONEY-001D1)

A lossless `field.DECIMAL` context may supply an optional `moneyProfile`, created
with `createAurMoneyProfile` or obtained from a resolved `resolveAurMoneyProfile`
result. The existing document input projects a text surface with optional
`money` metadata (currency code, localized label, position and effective scale).
Themes may render that unit independently of the exact editing text. The neutral
presentation places the unit before or after a right-aligned decimal input and
includes the currency code in the accessible name. Currency names use their
stable code while editing, not a pluralized name based on a sample amount.

The input and its observation retain the existing DECIMAL raw-text protocol
(including the canonical decimal point). Neither the projection nor a change of
currency rewrites, rounds, pads or converts the stored amount. Currency and scale
changes retire stale surface observations without changing the field identity.
The consumer still owns profile resolution and validation-plan updates. Unresolved
currencies, legacy scalar renderers, localized numeric entry, a distinct MONEY
artifact and automatic document integration are not implemented by this step.

### Localized monetary editing (AUR-MONEY-001D2)

The monetary adornment may include `decimalSeparator`; if absent, the editor
uses the canonical point. The neutral presentation exchanges the canonical
point and the regional separator in both directions. The controlled surface
and observations remain canonical, including incomplete and invalid drafts.
No grouping, floating-point parsing, scale rounding, or conversion is performed
while editing. ASCII digits and signs remain the editing alphabet; localized
digit entry and grouped-value paste are outside this step. In a comma locale,
a typed point is not interpreted as a decimal or silently removed as grouping.
Theme presentations may opt into the same reversible separator convention.
A separator change invalidates prior surface observations without changing the
binding or amount; reconciliation uses the current localized text.

### Exact numeric editing (AUR-NUMERIC-001A)

Lossless INTEGER and DECIMAL text surfaces can expose optional `numeric` metadata
with `kind` and `decimalSeparator`. DECIMAL uses the regional separator and INTEGER
keeps the canonical point convention (invalid drafts are not silently repaired).
The neutral presentation aligns numbers to the right, selects the corresponding
mobile keyboard hint and shares MONEY's reversible editing conversion. The
canonical strings, validation, grouping-free editing and identity remain unchanged.
Monetary metadata and plain numeric metadata are mutually exclusive. Legacy scalar
renderers are unchanged. Locale changes retire observations from the old separator.
The neutral single-line editor retains the focused native input and its selection
(including direction) when only the separator changes, without emitting an edit.
This also applies to MONEY and percentage adornments.

### Percentage adornment (AUR-NUMERIC-001B)

Consumers may set `FieldRendererContext.numericUnit` to `'percent'` on a
lossless INTEGER or DECIMAL field. The surface exposes optional `numeric.unit`
metadata and the neutral editor displays `%` outside the editable text. `10`
means 10 percent; there is no scaling or conversion. Decimal constraints remain
consumer-owned. MONEY takes precedence when a monetary profile is present.
Existing numeric contexts and legacy scalar renderers remain unchanged.

## Compact cell labels

`FieldRendererContext.compactLabel` is an optional presentation hint for contexts
with an already visible heading, such as a table column. The editor access snapshot
retains this hint. The neutral single-surface editor and Default enumeration renderer
may visually conceal the associated label while preserving the accessible name.
Multiple surfaces retain their labels. The hint never changes field identity, values
or validation, and other presentations may ignore it.


## Sparse controlled editor specialization (001G4A candidate)

`presentationFamilies.editor` and `providePresentationFamilies({ editor: ... })`
select a common `EditorPresentation`, a type or an exact owner instance through
one resolver. The legacy `editors` catalogue remains compatible. See the
[family contract](../../themes/contracts/presentation-family-specialization.md#controlled-value-editor-family-001g4a-candidate)
for precedence, identity, retained frame independence and the password boundary.
This changes presentation selection, not the observation or admission protocol.
