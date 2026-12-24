# Controlled typed-menu presentation (AUR-THEME-MENU-001)

## Scope and implementation status

MENU-001A defines an additive presentation port and neutral implementation.
MENU-001B adds a controlled outlet and host-local state. MENU-001C connects the
outlet to typed menus without altering legacy navigation. The existing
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

A presentation may optionally expose `interactionRoots()` for live popup roots
owned by that menu but mounted outside its outlet. Return only currently owned
roots, not shared document or overlay containers. The outlet checks the native
composed event path against these roots and its own host, using only the current
mount. Native top-layer descendants need no additional registration. This port
also recognizes focus within owned DOM roots during controlled dismissal. The
presentation must report its logical target through `activeTarget()` and support
`focus()` for restoration. Popup lifetime, remount focus and browser acceptance
remain subject to separate verification.

## Controlled context and intent

`MenuPresentationContext` provides the menu ID, kind, accessible label, ordered item
tree and `request` callback. Each `MenuPresentationItem` has a stable item ID within
its menu, label, effective disabled state (including ancestors), current and expanded
flags, optional action/link presentation metadata and ordered children. Opaque action
references remain in the functional host. A missing activation denotes a group with
no action or link; a group may also have an independent activation. Expansion applies
only to groups. Disabled groups remain inspectable, while their activations and all
descendant activations are blocked.

The controlled outlet supplies immutable snapshots and owns expansion, admission,
item lifetime and mount retirement. Presentations must capture callbacks at the interaction origin;
never substitute the current callback for a deferred one. `request` accepts three
semantic intents: `select`, `expand` (explicit desired state) and `link` (item ID and
synchronous native anchor click). True means admitted, not executed or saved.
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

## Unit B: controlled outlet and state

`AurMenuPresentationOutlet` accepts one `menu` definition, an optional `linkActivation`
handler and emits `selected`. It validates new menu references using `snapshotMenus`,
resolves the independent presentation and supplies frozen display data. The shell
still owns placement and overflow.

Menu ID and kind identify the local binding. A different binding or presentation
component replaces the mount. A surviving group retains its expansion across label,
permission, action and theme changes, except for sibling conflicts when a new
presentation opts into exclusive expansion. Removal, reparenting or loss of group status
retires its disclosure epoch. Activation epochs additionally track the effective
blocked state, action reference, href, target and download. Label, order and current
state changes do not retire an otherwise unchanged activation. Expansion of disabled
groups remains available for inspection. Removed or blocked activations never emit;
select requests emit only menu/item IDs, using the current definition. No rendering
or theme switch emits an action or an expansion intent.

Each request refreshes the current outlet projection before checking the captured
mount and item epochs. Expansion requests carry the explicit desired state, not a
toggle. Link requests must be dispatched synchronously on a cancelable anchor click
whose href, target and download match the current definition. A click is admitted at
most once by this gate; rejected or retired links cancel their originating event.
Admitted links use the existing synchronous link activation helper, leaving modified
clicks, downloads and other targets native. AUR does not sandbox themes or authorize
URLs. Changes must be delivered through new input references; invisible intermediate
lifetimes cannot be inferred. Unit C reads authoritative shell updates directly,
including those that have not yet propagated into retained outlet inputs.

The outlet keeps a stable component for an unchanged mount. On replacement it can
restore the same logical disclosure or enabled activation when its epoch survives,
focus is still unclaimed and the original focus was inside the retiring presentation
(including a node retained by a parent). No arbitrary alternative action is chosen.
Rejected intents reconcile only the current mount. Native DOM, keyboard and focus
behavior still require browser evidence in Units C/E.

Unit B adds Node tests for snapshots, expansion, permission transitions, removal,
reparenting, mount retirement, link admission/cancellation and the compiled outlet.
The link test seam does not substitute for real browser events.

## Dropdown expansion and compact account menus

A menu presentation may declare its default expansion policy through the optional
`MenuPresentationType.exclusiveExpansion` static readonly list of menu kinds.
Omission means multiple siblings may remain open. A dropdown presentation can
opt in with `static readonly exclusiveExpansion = ['primary'] as const`.
The existing controlled gate performs the sibling transition atomically; it does
not depend on theme IDs, placement coordinates, captions or DOM selection.
Nested groups in different parents keep their independent expansion, and opening
a nested sibling does not close its ancestors. When switching from a multiple
presentation, the most recently opened surviving sibling wins at each level.
No activation, navigation or application event is synthesized by this transition.
Cyberpunk opts in for its primary rail; HAL NR/1 for its classic dropdowns.
The neutral lateral representation continues allowing multiple open siblings.
`closeMenuBranch` implements admitted Escape closure with logical focus restoration.

A neutral single-group account menu in the `topbar-actions` logical region may
be physically placed anywhere by the active shell. When open it reuses its
existing child DOM in the native manual popover top layer, clamps its horizontal
position and selects the available vertical side; long contents scroll within the
viewport. It inherits the scope's ordinary surface, border and text tokens. Native
Escape and outside pointer closure go through the existing expansion request.
If the popover API is unavailable, the disclosure remains in ordinary flow rather
than becoming clipped. This does not change the menu's semantic owner, exact
activation, href or permission contract.

Controlled typed menus support outside-pointer and admitted terminal dismissal
through the [navigation interaction policy contract](../../themes/contracts/theme-interaction-policies.md).
Legacy navigation retains its existing behavior unless opted in. See the
[acceptance record (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/aur-nav-dismissal-001f.md) for native link coverage and limits.

## Unit C: retained shell integration

The shell keeps one owned `MenuView` container per nonempty composed menu. Each
container uses the controlled outlet and an internal source for the shell's latest
validated definitions and link handler. This source is not an application-facing
input or an additional registry. Requests refresh from it before admission, even
inside a synchronous diagnostics callback before the shell updates or removes
retained views. A missing or empty menu retires the binding and cancels stale links;
standalone outlets continue to use their existing inputs. Updates must already
have reached the shell's input; unobserved application transitions are not inferred.

Placement, overflow, and legacy navigation remain unchanged. Identical presentation
implementations keep their DOM and expansion across shell changes; actual component
replacement keeps logical identity and compatible focus, not the retired inner DOM.
The installed-APF fixture adds regression scenarios for synchronous revocation while
a presentation remains physically alive. Browser execution is deferred to acceptance.

## Unit D: independent overflow frame

`components.menuOverflow` is an optional standalone `MenuOverflowPresentation` with
one catch-all projection, a `context` input and logical `focus`/`activeTarget` methods.
It resolves independently: active theme, Default, neutral `AurMenuOverflowPresentation`.
The Default package exports `DefaultMenuOverflowPresentation`. The runtime retains the
content node, menu containers, expansion state and placement, and projects that node
exactly once. The presentation owns its surrounding markup and controls, not menu
placement. It must keep the toggle accessible, expose the labelled region and expanded
state, respect the controlled open flag, and render the content once without cloning it.
The runtime also hides the retained content while closed and handles Escape at the
outlet boundary. It retains focus on surviving menu nodes during a frame replacement
and restores compatible toggle/close focus when unclaimed. Closing returns focus to
the toggle. No overflow frame is mounted when there are no fallback menus.

The immutable context contains the current count, open state, translated labels and a
request callback for explicit desired open state. Requests refresh from the current
shell composition and reject retired mounts, absent overflow and invalid intents.
The shell retains open state and remains responsible for opening overflow when a
focused menu moves there. A theme is still responsible for complying with the projection
and accessibility contract; runtime reflection cannot certify arbitrary CSS or markup.
Browser behavior and independent external presentation remain pending Unit E.

## Remaining units
- E: installed APF consumer and complete browser acceptance, including existing
  regressions. Visual redesign and exhaustive external conformance remain separate.

## Cyberpunk primary rail

Cyberpunk registers an independent `components.menu` presentation. Only primary
menus rotate their top-level displayed order around the first enabled current
branch of the canonical input. Nested item order, menu placement, overflow,
controlled expansion, and native action/link intent remain host-owned. Secondary
and account menus delegate to the public neutral presentation. The keyed DOM is
rotated, never duplicated; the current branch can change only through application
input. Native keyboard focus is retained when possible, and reduced motion or
forced colors disables rotation animation. A replacement of this presentation
retains the shell-owned menu container and compatible logical focus, not the
retired inner DOM.
