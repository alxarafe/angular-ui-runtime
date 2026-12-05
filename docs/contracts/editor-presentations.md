# Controlled editor presentation ports (AUR-THEME-EDITOR-001C2B, unit 1)

## Status and boundary

This is the first coherent C2B implementation unit. Registration, typed controlled
contexts, observation admission, the controlled presentation outlet, host-owned
renderer attachments, role focus, explicit reconciliation, reusable presentation
and the complete packaged Default catalog are implemented.

**Existing document hosts are not migrated yet.** `DocumentInput`,
`DocumentControl`, `ChoiceSelector`, `FormFieldOutlet` and grid/reveal adapters keep
their C2A routes and visuals. Registering `editors` does not replace those routes
in this unit. Full C2B acceptance requires their subsequent integration, including
runtime-owned projection/adaptation for every field type. This is not completion
of the C1 end-to-end acceptance matrix or EDITOR-001D external conformance.

The new outlet can already be consumed through installed APF public exports as a
controlled value-only port. Its context is produced by a functional host; it is
not dictionary metadata or a new document/validation engine. Presence indicators
and Unset/Set null/Empty text are deliberately absent from this port and remain
unchanged in existing hosts, pending PRESENCE-001.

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
and optional-control precedence is unchanged; their migration into attachments
remains pending.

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
transfer across different components are not guaranteed. Existing form/grid
`revealPath` does not use this new role protocol until its integration is complete.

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
cleanup. The presentation only chooses its placement. No generic control-domain
or ENUM adapter is implemented by this outlet; migrating those existing adapters
is part of the pending host integration.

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

| Requirement | Unit 1 status |
| --- | --- |
| Thirteen keys, registration/snapshots, independent resolution, legacy omission | Implemented; Node/type tests |
| Complete official Default and reusable public export | Implemented; installed APF fixture |
| Controlled lifecycle, independent surfaces and page guards | Implemented; Node and installed Chromium probes |
| Explicit reconciliation, role focus and compatible caret | Implemented for the controlled outlet; installed Chromium probes |
| Host-selected attachment lifetime | Implemented; installed APF attachment probe |
| Existing scalar/lossless routes, presentationOnly, exact document behavior | Preserved unchanged; existing suites remain required |
| Automatic DocumentInput/DocumentControl/ChoiceSelector migration | Pending |
| Eleven field projections, native policy adapters and outward channel integration through the new port | Pending |
| Existing reveal/focus integration and full C1 end-to-end matrix | Pending |
| Exhaustive external presentation conformance | EDITOR-001D |

No package/version/dependency/provider change or visual redesign is included.
Existing reference images and tolerances must remain unchanged. Final acceptance
uses the complete Docker `./bin/check`, which includes APF builds, isolated
consumers and Chromium; no extra standalone test/pack is required.
