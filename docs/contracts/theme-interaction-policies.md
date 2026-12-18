# Theme interaction policies (AUR-NAV-DISMISSAL-001A)

## Approved architecture; implementation pending

Themes may specialize reusable interaction policies without replacing the
functional engine. Navigation is the first authorized family. This contract
records the design requirements, not an available TypeScript API. Public names,
input bindings and concrete types must be reviewed with the implementation.

Reuse ThemeRegistry, ThemeResolver and the controlled menu outlet/gate. Do not
introduce a parallel registry, theme-name conditions or CSS-driven functional
state. Existing presentation slots remain independent of interaction policies.
The current registry resolves the active theme and technical Default; it does
not implement arbitrary parent-theme chains. The existing
`MenuPresentationType.exclusiveExpansion` is a presentation-level compatibility
mechanism, not a general policy resolver.

## Resolution and ownership

Resolve each policy property independently, in this order:

1. Explicit application configuration in the owning scope.
2. Active theme declaration.
3. Declared base-theme policy inheritance, then technical Default if not visited.
4. Runtime defaults appropriate to the semantic interaction mode.

Omission inherits; explicit false must not be treated as omission. Sparse
specializations must preserve unrelated inherited properties. Base references
must be explicit, validated for missing identities and cycles, and must not
implicitly change artifact, CSS or icon fallback. Reuse existing registry
admission and immutable snapshot conventions. No sibling theme package import
is required by policy inheritance. Do not introduce a generic plugin engine.

The runtime owns admission, state transitions, lifetime, native event handling
and focus. The application owns authorization, routing and business effects.
Presentations identify the interaction mode through an explicit semantic
contract, not inferred orientation, DOM coordinates or theme identity. A
permanent tree and a transient disclosure can coexist in one presentation.
Preserve the existing exclusiveExpansion behavior for presentations that have
not adopted the new contract; define and test the compatibility boundary before
removing or deprecating it. Existing consumers must not require new configuration.

## Navigation policy semantics

| Property (conceptual) | Transient dropdown | Permanent tree |
| --- | --- | --- |
| Sibling expansion | Exclusive | Multiple |
| Outside interaction dismissal | Enabled | Disabled |
| Admitted terminal activation dismissal | Enabled | Disabled |

These are proposed runtime defaults for the identified modes, not literal API
names. Themes and consumers may specialize these properties. Escape, accessible
names, visible focus, native link semantics and admission/lifetime guarantees
are not optional policy switches. A permanent tree must not be hidden as if it
were a transient popup. Nested expansion must retain the active ancestor path.

Outside interaction closes only the affected transient disclosure scope, not
unrelated permanent trees. Include presentation-owned popup content in the
inside boundary, including top-layer content. Do not consume the outside
interaction or steal focus from its destination. Terminal dismissal follows a
current, admitted leaf intent, not a rejected, disabled or retired callback.
Preserve native modified clicks, downloads, alternate targets and synchronous
application cancellation; test their dismissal behavior explicitly before
acceptance. Do not equate admission with successful business execution.
Escape retains the existing logical focus restoration contract. If a dismissal
would hide focused content, restore a surviving logical disclosure only when
focus has not been claimed elsewhere. Theme changes re-resolve policies without
emitting business intents; retain compatible expansion and reconcile exclusive
siblings deterministically using existing ordering semantics.

## Delivery and acceptance

- 001A: contract and resolver design; implementation and focused resolver tests
  remain pending until the candidate API is reviewed.
- 001B: controlled dismissal for NAV-01 and NAV-02, including nested branches,
  native links, disabled/stale requests, outside interaction and focus.
- 001C: theme specialization, sparse inheritance, application precedence,
  invalid base references, theme switching and all five official themes.
- 001D: consumer and theme-author manuals, installed APF evidence and release
  acceptance. Update the [menu contract](menu-presentation.md),
  [navigation guide](../navigation-presentation-specialization.md) and AI guide
  when available. Do not mark NAV-01/02 resolved before evidence review.

Resolver tests must cover omitted versus false values, independent property
fallback, invalid/cyclic inheritance, immutable snapshots, isolated scopes and
compatibility with existing presentations. Browser tests must exercise actual
pointer and keyboard interactions; synthetic admission tests alone are insufficient.
No visual redesign, dependency changes or package version changes are authorized.

## Explicit pending capabilities and manuals

Navigation is the only authorized implementation family. Policies for tabs,
panels, windows, toolbars and other transient surfaces remain pending, with a
consumer and theme-author manual section for each family when its contract is
approved. No speculative policy fields or generic family registry are required
now. NAV-03 and unrelated presentation gaps remain outside this task.

### Explicit shell placement mode

A menu placement may declare `interactionMode: 'permanent' | 'transient'`.
The shell forwards this semantic mode independently of region orientation.
Omission preserves the existing topbar default and compatibility behavior in
other regions. Invalid, conflicting or unavailable placements do not carry
an explicit mode into host-owned overflow. This does not classify legacy
navigation or mixed scopes within a single presentation.

Retained shell menu outlets receive placement mode updates even when their
region and presentation remain unchanged. Each typed menu has its own gate;
dismissing one transient menu does not clear a separate permanent menu's
expansion. This is isolation between typed menu owners, not yet support for
mixed scopes inside one typed menu.

### Independent root scopes within a typed menu

A root `MenuItem` may declare `interactionMode` to establish an independent
policy scope inherited by its descendants. Nested declarations are rejected.
Undeclared roots retain the shared placement policy and existing sibling
expansion semantics. Explicit roots do not compete for exclusive expansion
with other scopes. Admitted terminal activation dismisses only its own scope;
interaction outside the entire outlet dismisses only scopes whose resolved
policy enables it. A pointer interaction on a recognized item protects its own scope and dismisses
other scopes whose policy enables outside dismissal. The optional presentation
port `interactionItem(path)` resolves semantic item identity from its own markup;
the outlet does not inspect presentation selectors. Unknown items and unclassified
internal paths do not dismiss scopes. Presentations without this port retain
whole-outlet behavior. The default presentation implements the port; specialized
presentations, browser acceptance and legacy navigation classification remain pending.

### Legacy navigation bridge (internal preparation)

The internal legacy adapter maps `ThemeNavigationItem` trees to the existing
validated menu model. Branches without links are disclosures, non-link leaves
are opaque selection actions, and links retain native target/download metadata.
The adapter preserves item identities, disabled and current states, and rejects
cycles and duplicate identities through bounded conversion and menu admission.
It does not yet replace legacy presentation bindings or change their behavior.
Owner identity and semantic placement mode must be supplied by the host during
integration; presentation adoption and compatibility acceptance remain pending.

### Standalone legacy navigation opt-in

`aur-theme-navigation` accepts an optional `interactionMode`. When supplied,
the host adapts its items to the existing controlled menu outlet and resolves
that mode's policy through the active theme. Selection retains the legacy
`{ itemId }` payload and link activation retains synchronous cancellation.
The accessible menu label uses the existing localized navigation caption.
Omission retains the original structural navigation artifact and its bindings.
The opt-in selects the theme's typed menu presentation, not its legacy
navigation artifact; switching between these paths remounts the presentation
and does not promise expansion or focus continuity. Shell integration and
browser compatibility acceptance remain pending.

### Shell legacy navigation opt-in

`aur-theme-shell` accepts optional `navigationPlacement` with `region` and
`interactionMode`. With no typed `menus` supplied, it adapts legacy navigation
into the existing shell menu composition under the owner `legacy-navigation`.
Unavailable or occupied regions use the existing overflow and diagnostics;
placement-specific interaction mode is not transferred to overflow. Legacy
selection and synchronous link cancellation retain their existing contracts.
Explicit typed `menus` (including an empty array) take precedence. Omission
preserves the original shell navigation artifact. Switching between legacy and
controlled paths does not guarantee focus or expansion continuity. Browser
acceptance and specialized presentation adoption remain pending.

### Legacy compatibility verification boundary

The standalone and shell opt-ins share the adapter and controlled admission
engine. Focused regression coverage exercises the adapted model through shell
composition, unavailable-region fallback, disabled selection rejection,
terminal dismissal and synchronous native link cancellation. Outlet wiring
checks cover explicit typed-menu precedence and legacy event routing; these
are structural checks, not mounted Angular consumer tests. Browser acceptance
must still verify both opt-ins, original legacy behavior, event routing,
occupied-region fallback and transitions between presentation paths, including
focus and expansion behavior. No continuity guarantee is added by this block.

### Specialized typed menu item identification

Cyberpunk and Vintage implement `interactionItem(path)` using their own
item markup, including Cyberpunk's nested neutral menu presentation.
Their item identification is bounded by the presentation root. The runtime
continues to decide which scopes to dismiss. No external popup ownership,
compact panel lifetime or focus continuity guarantee is added here.
Mounted browser acceptance remains pending.

### Cyberpunk compact panel lifetime

The compact primary panel is inside the presentation root, not an external
popup. It does not need `interactionRoots()`. Its cached panel identity and
compact state are cleared when the panel disappears or the presentation is
destroyed. Escape must not close a replacement panel before it is reconciled.
The render callback and viewport listener are retired on destruction.
This does not add policy-driven compact wrapper dismissal or a browser-tested
focus continuity guarantee. External popup ownership remains an optional port.

### Presentation container dismissal

The optional `dismissContainer(reason)` port allows a mounted presentation to
close its own wrapper and report whether it actually closed. The runtime
admits outside and terminal dismissal using the outlet-level policy, even
when no branches are expanded. Terminal dismissal of an explicitly scoped
item does not close the entire wrapper. Cross-scope pointer dismissal affects
branches only. The outlet checks the current mount before calling the port.
Presentations without the port retain their existing behavior. Escape,
wrapper focus restoration and mounted browser acceptance remain pending.


### Cyberpunk controlled compact dismissal

Cyberpunk implements the optional container port for its current open compact
primary panel only. Desktop rails, absent panels and unreconciled replacements
are not closed. Outside and terminal admission remain in the runtime; the
presentation does not register another outside listener or emit menu intents
from this port. The existing Escape handler remains until controlled Escape
and wrapper focus restoration are implemented. The port does not move focus;
mounted browser acceptance, including focus after closure, remains pending.


### Controlled wrapper Escape

The optional context callback `dismissContainerOnEscape()` admits wrapper
Escape only for the live mount, independently of outside and terminal policies.
Nested disclosure Escape retains priority through its existing event handling.
The wrapper port receives `escape`; Cyberpunk restores focus to its compact
summary on successful Escape closure. Direct presentation consumers without
this callback retain local Escape behavior through the same port. Outside and
terminal focus coordination and mounted browser acceptance remain pending.


### Wrapper focus coordination

An optional `containerFocusFallback()` captures a presentation-owned focus
fallback before closure. After successful outside or terminal dismissal, the
outlet invokes it after rendering only for the same live mount and presentation,
if focus remains on the original node or the document body. A successful wrapper
closure supersedes pending branch focus restoration, which could reopen it.
Cyberpunk captures its compact summary only when focus was inside the panel
content and verifies that the same panel is still closed before focusing it.
Escape retains its synchronous focus behavior. Mounted browser acceptance remains
pending, including pointer focus transfer and terminal activation.
