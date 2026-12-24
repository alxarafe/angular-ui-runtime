# Theme interaction policies (AUR-NAV-DISMISSAL-001A)

## Implemented navigation contract

Navigation is the first implemented family. `ThemeDefinition` exposes
`interactionPolicyBase` and `navigationPolicies`; `ThemeResolver.resolveNavigationPolicy`
resolves sparse declarations independently of presentation artifacts. The controlled
menu outlet and gate own admission and dismissal. See the [acceptance record (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/aur-nav-dismissal-001f.md)
for the validated scope and remaining release work.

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

| Policy property | Transient dropdown | Permanent tree |
| --- | --- | --- |
| `exclusiveExpansion` | Exclusive | Multiple |
| `closeOnOutsideInteraction` | Enabled | Disabled |
| `closeOnTerminalActivation` | Enabled | Disabled |

These are the runtime defaults for the identified modes. Themes and consumers may specialize these properties. Escape, accessible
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

The navigation implementation and repository acceptance are recorded in the
[001F evidence review (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/aur-nav-dismissal-001f.md). Independent consumer
acceptance of the final distribution and the AI integration guide remain release
work. No visual redesign or package version change is implied.

## Explicit pending capabilities and manuals

Navigation is the only authorized implementation family. Policies for tabs,
panels, windows, toolbars and other transient surfaces remain pending, with a
consumer and theme-author manual section for each family when its contract is
approved. No speculative policy fields or generic family registry are required
now. NAV-03 and unrelated presentation gaps remain outside this task.

### Explicit shell placement mode

A menu placement may declare `interactionMode: 'permanent' | 'transient'`.
The shell forwards this semantic mode independently of region orientation.
Omission preserves the existing topbar default; otherwise the outlet can use
the presentation default described below, or retain legacy compatibility. Invalid, conflicting or unavailable placements do not carry
an explicit mode into host-owned overflow. Legacy opt-ins and explicit root scopes are described below.

Retained shell menu outlets receive placement mode updates even when their
region and presentation remain unchanged. Each typed menu has its own gate;
dismissing one transient menu does not clear a separate permanent menu's
expansion. This isolates typed menu owners; explicit root scopes below also isolate items within one menu.

### Presentation default interaction mode

A `MenuPresentationType` may declare the optional static
`defaultInteractionModes`, a sparse map from `MenuKind` to
`NavigationInteractionMode`. The controlled outlet uses its supplied
`interactionMode` first (including a mode supplied by the shell), then the
resolved presentation default for that menu kind. Without either, the legacy
compatibility path remains available. Policy properties are resolved separately
using the precedence above; explicit root scopes retain their own modes.

Vintage HAL NR/1 declares `primary`, `secondary` and `account` as transient.
This is a semantic default, not an inference from orientation or viewport size.
A consumer requiring permanent navigation can explicitly supply `permanent`.
The directed desktop acceptance covers the primary dropdown; it does not
independently certify every secondary or account placement.

### Focus leaving a controlled menu

For controlled menu outlets, `closeOnOutsideInteraction` admits both outside
pointer interaction and a focus transition to an identifiable node outside the
outlet and its presentation-owned interaction roots. The latter uses the same
outside dismissal gate, including scope policy and live mount checks. Focus
moving inside that boundary does not request outside dismissal. A null or
non-node `relatedTarget` does not request dismissal through this focus handler;
this is not a general window-blur or detached-popup focus guarantee.

The external `AurNavigationContainer` directive retains its separate pointer,
terminal and Escape contract below; this focus handler does not extend it.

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
whole-outlet behavior. Default, Cyberpunk and Vintage implement the port; the other official themes use the neutral presentation.

### Legacy navigation bridge (internal preparation)

The internal legacy adapter maps `ThemeNavigationItem` trees to the existing
validated menu model. Branches without links are disclosures, non-link leaves
are opaque selection actions, and links retain native target/download metadata.
The adapter preserves item identities, disabled and current states, and rejects
cycles and duplicate identities through bounded conversion and menu admission.
The adapter is used by the explicit opt-ins below; omitted opt-ins retain legacy behavior.

### Standalone legacy navigation opt-in

`aur-theme-navigation` accepts an optional `interactionMode`. When supplied,
the host adapts its items to the existing controlled menu outlet and resolves
that mode's policy through the active theme. Selection retains the legacy
`{ itemId }` payload and link activation retains synchronous cancellation.
The accessible menu label uses the existing localized navigation caption.
Omission retains the original structural navigation artifact and its bindings.
The opt-in selects the theme's typed menu presentation, not its legacy
navigation artifact; switching between these paths remounts the presentation
and does not promise expansion or focus continuity. See the shell opt-in below.

### Shell legacy navigation opt-in

`aur-theme-shell` accepts optional `navigationPlacement` with `region` and
`interactionMode`. With no typed `menus` supplied, it adapts legacy navigation
into the existing shell menu composition under the owner `legacy-navigation`.
Unavailable or occupied regions use the existing overflow and diagnostics;
placement-specific interaction mode is not transferred to overflow. Legacy
selection and synchronous link cancellation retain their existing contracts.
Explicit typed `menus` (including an empty array) take precedence. Omission
preserves the original shell navigation artifact. Switching between legacy and
controlled paths does not guarantee focus or expansion continuity. Mounted opt-in coverage is recorded in 001F.

### Legacy compatibility verification boundary

The standalone and shell opt-ins share the adapter and controlled admission
engine. Focused regression coverage exercises the adapted model through shell
composition, unavailable-region fallback, disabled selection rejection,
terminal dismissal and synchronous native link cancellation. Outlet wiring
checks cover explicit typed-menu precedence and legacy event routing; these
are structural checks, not mounted Angular consumer tests. Mounted tests cover both opt-ins across the five official themes, typed-menu
precedence, selection and cancellation. Occupied-region fallback and switching
between legacy and controlled paths are not claimed as exhaustive browser coverage.
No continuity guarantee is added for switching between these paths.

### Specialized typed menu item identification

Cyberpunk and Vintage implement `interactionItem(path)` using their own
item markup, including Cyberpunk's nested neutral menu presentation.
Their item identification is bounded by the presentation root. The runtime
continues to decide which scopes to dismiss. No external popup ownership,
compact panel lifetime or focus continuity guarantee is added here.
See the 001F acceptance record.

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
Presentations without the port retain their existing behavior. Escape and wrapper focus coordination are described below.


### Cyberpunk controlled compact dismissal

Cyberpunk implements the optional container port for its current open compact
primary panel only. Desktop rails, absent panels and unreconciled replacements
are not closed. Outside and terminal admission remain in the runtime; the
presentation does not register another outside listener or emit menu intents
from this port. Controlled Escape and wrapper focus coordination are described below.


### Controlled wrapper Escape

The optional context callback `dismissContainerOnEscape()` admits wrapper
Escape only for the live mount, independently of outside and terminal policies.
Nested disclosure Escape retains priority through its existing event handling.
The wrapper port receives `escape`; Cyberpunk restores focus to its compact
summary on successful Escape closure. Direct presentation consumers without
this callback retain local Escape behavior through the same port. Outside and terminal focus coordination are described below.


### Wrapper focus coordination

An optional `containerFocusFallback()` captures a presentation-owned focus
fallback before closure. After successful outside or terminal dismissal, the
outlet invokes it after rendering only for the same live mount and presentation,
if focus remains on the original node or the document body. A successful wrapper
closure supersedes pending branch focus restoration, which could reopen it.
Cyberpunk captures its compact summary only when focus was inside the panel
content and verifies that the same panel is still closed before focusing it.
Escape retains its synchronous focus behavior. Mounted Cyberpunk coverage includes pointer focus transfer and terminal activation.

## External transient navigation containers

`AurNavigationContainer` is a standalone directive exported by
`@alxarafe/ui-runtime`. A shell presentation can import it alongside its
existing navigation outlet, without replacing the inherited menu.

```html
<button #navigationToggle type="button"
    [attr.aria-expanded]="opened()"
    (click)="opened.set(!opened())">Navigation</button>
<aside [hidden]="!opened()"
    [aurNavigationContainer]="opened()"
    [aurNavigationToggle]="navigationToggle"
    (aurNavigationDismissed)="opened.set(false)">
    <ng-content select='[aur-theme-region="navigation-before"]' />
</aside>
```

The presentation owns the open state, visibility, accessible toggle and label.
The directive requests dismissal through `aurNavigationDismissed` with reason
`outside`, `terminal` or `escape`. It does not mutate the presentation state.
The optional `aurNavigationPolicy` input supplies sparse overrides, resolved
before active theme, base theme, technical Default and transient runtime defaults.
Only outside and terminal policy properties affect this wrapper; branch expansion
remains the responsibility of the menu. Escape is not a policy switch.

Outside pointer interaction excludes the wrapper and its toggle. Admitted
terminal menu activations notify enclosing registered wrappers, innermost first;
each applies its own policy. Escape handled by an inner branch or wrapper takes
precedence. Escape focus recovery occurs after rendering only if the wrapper
actually closed and focus has not moved to another element. A rejected request
leaves state under presentation control. Registration and pointer observation
are retired on destruction.

The current association uses physical DOM ancestry, not logical Angular
projection ownership or arbitrary portal relationships. This directive does not
provide general overlay coordination or a contract for detached popup roots.
It is intended for transient wrappers, not permanent navigation trees.

## Empty standalone navigation

`aur-theme-navigation` does not instantiate a navigation presentation when its
`items` input is empty, with or without an explicit `interactionMode`. The
outlet host remains available. When items become available again, the outlet
mounts the appropriate presentation with the current inputs and event bindings.
Presentation-local state is not guaranteed to survive this destruction and
remount. Projected navigation outside this outlet is unaffected.

The controlled legacy navigation label in standalone and shell outlets uses
the `aur.theme.default.navigation` translation and follows the active language.
This empty-items rule is specific to the standalone navigation outlet; it does
not define a general empty-menu policy for typed menu presentations.
