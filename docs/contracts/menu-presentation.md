# Controlled typed-menu presentation (AUR-THEME-MENU-001)

## Scope and implementation status

MENU-001A defines an additive presentation port and neutral implementation. It does
not yet connect the port to typed menus or alter legacy navigation. The existing
[typed menu contract](menus.md) remains authoritative for placement, overflow,
activation, accessibility and application ownership. Browser behavior of the new
presentation will be verified after integration.

## Registration and resolution

`ThemeDefinition.components.menu` optionally names a standalone `MenuPresentation`
component with a `context` input and `focus`, `activeTarget`, and `reconcile` methods.
It is not a projecting frame. Resolution is independent of shell, legacy navigation,
form, editor and presence components: active theme, registered Default, then
`AurMenuPresentation` in the runtime. The Default package exports the same neutral
implementation as `DefaultMenuPresentation`. The fourteen mandatory artifacts and
editor keys remain unchanged. Runtime reflection checks the component shape; it does
not prove correct behavior or accessibility of arbitrary external implementations.

## Controlled context and intent

`MenuPresentationContext` provides the menu ID, kind, accessible label, ordered item
tree and `request` callback. Each `MenuPresentationItem` has a stable item ID within
its menu, label, effective disabled state (including ancestors), current and expanded
flags, optional action/link presentation metadata and ordered children. Opaque action
references remain in the functional host. A missing activation denotes a group with
no action or link; a group may also have an independent activation. Expansion applies
only to groups. Disabled groups remain inspectable, while their activations and all
descendant activations are blocked.

The host will supply immutable snapshots and own expansion, admission, item lifetime
and mount retirement. Presentations must capture callbacks at the interaction origin;
never substitute the current callback for a deferred one. `request` accepts three
semantic intents: `select`, `expand` (explicit desired state) and `link` (item ID and
synchronous native anchor click). True will mean admitted, not executed or saved.
Native links must preserve href, target, download and modifier-key behavior. A rejected
link must prevent the originating event's default action; admitted links still allow
synchronous application cancellation through the existing link activation contract.
Do not defer or synthesize the native link intent. Routing and authorization remain
application responsibilities; this is not a security sandbox for arbitrary themes.

Logical focus distinguishes disclosure and activation even for one item with both.
`focus` returns whether the requested target actually received focus; `activeTarget`
returns the currently focused logical target or undefined. `reconcile` restores any
local presentation state to its supplied context, without emitting new intents.
The neutral implementation uses native lists, named navigation, summaries, buttons
and anchors. Summary click (including keyboard activation) requests expansion instead
of independently changing state; unexpected native disclosure changes are reconciled.
The runtime-owned overflow and its accessibility guarantees are not delegated here.

## Remaining units

- B: host-local expansion and item/mount admission, outlet lifecycle and focus.
- C: integrate typed menus without changing placement or legacy navigation; retain
  owned views across equivalent theme switches and restore logical state across
  actual presentation replacement.
- D: separately scoped controlled overflow presentation, preserving mandatory fallback.
- E: installed APF consumer and complete browser acceptance, including existing
  regressions. Visual redesign and exhaustive external conformance remain separate.
