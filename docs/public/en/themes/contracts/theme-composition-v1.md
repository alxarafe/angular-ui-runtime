# Independent structural theme composition

The [theme presentation architecture](../theme-presentation.md)
consolidates approved ownership principles and future work. This specialized
contract describes existing structural ports; its public frames do not imply
replaceable internal editor, menu, form, grid or feedback compositions.

AUR-THEME-PORTS-001 adds opt-in presentation ports on the existing engine, refining
the [theme package contract](theme-package-v1.md). No package installation, remote
loading or proposed 1.0 widgets are implemented.

## Independent products and extraction obstacles

UI Runtime is a standalone Angular presentation product. It does not import,
execute or require a Java/C# definition generator, HTTP schema or consumer service.
A future generator is independently usable without this runtime. Interoperability
belongs to neutral versioned definitions and optional external adapters, whose
APIs are not defined here. Theme packages use public presentation exports and
Angular peers; no application base class or router is required.

Historical source inspection identified these extraction boundaries (see
[engineering provenance (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/history/engineering-provenance.md)):

| Reference | Consumer dependency |
| --- | --- |
| Default/Cyberpunk `structure.ts` | `ShellBase`, `NavigationBase`, local slot and navigation/panel outlets. |
| Default/Cyberpunk shell templates | Consumer slot constants and extension components. |
| Default navigation template | `RouterLink`, `RouterLinkActive`, `applicationRoute` and application navigation shape. |
| `shell-content.ts` | Presentation base classes tied to the application's slot vocabulary. |
| `shell-slot-outlet.ts` | Consumer extension registry and contribution ordering. This ownership stays outside the library. |
| `theme-{shell,navigation,panel}-outlet.ts` | Useful view-ownership/binding patterns without an independent package boundary. |

No reference component/template was migrated. New hosts reuse `ThemeResolver` and
`ThemeService`, with no second engine, extension registry or generic plugin API.

## Public ports

Import only from `@alxarafe/ui-runtime`:

| Export | Contract |
| --- | --- |
| `ThemeNavigationItem` | Readonly `id`, `label`; optional `href`, native `target`/`download`, `disabled`, `current`, ordered `children`. One application-owned tree, not the proposed multi-menu model. |
| `ThemeNavigationSelection` | Readonly `itemId`: intent, never an executable operation or router command. |
| `ThemeShellComponent` | Signal `navigation` input and `navigationSelected` action output; optional `linkActivation` callback input. |
| `ThemeNavigationComponent` | Signal `items` input and `selected` action output; optional `linkActivation` callback input. |
| `THEME_SHELL_BINDINGS`, `THEME_NAVIGATION_BINDINGS` | Frozen public template names for those inputs/outputs. |
| `THEME_SHELL_PROJECTION` | Frozen heading/content/footer selectors below. |
| `THEME_REGION_ATTRIBUTE`, `ThemeRegions` | Named projection attribute; readonly name-to-`TemplateRef<unknown>` map. |
| `ThemeShellOutlet` (`aur-theme-shell`) | Owns projected views, binds `navigation`, forwards `navigationSelected` and applies the effective CSS class. |
| `ThemeNavigationOutlet` (`aur-theme-navigation`) | Resolves Navigation, binds `items`, forwards `selected`. No routing execution. |
| `ThemePanelOutlet` (`aur-theme-panel`) | Resolves Panel and preserves the host-owned projected view. |

A shell may wrap retained navigation content in a native `<details>` element with
`data-aur-focus-reveal`. This optional presentation marker permits the runtime to
open the disclosure before restoring a valid native or logical menu focus target.
It does not change menu expansion state, placement, application authorization or
selection. Themes not using this marker retain their current behavior.

Panel's port is exactly one ordinary `<ng-content />`; no empty marker interface
or panel context is necessary. Authors declare normal Angular inputs/outputs and
may implement the interfaces; no inherited base class is required.

`ThemeArtifacts` structure entries remain `Type<unknown>`, and registry validation
is unchanged. Old components keep working through their existing consumer outlets.
The new hosts require their opt-in port metadata when mounting: missing bindings
or invalid selectors throw before that host replaces its current component. They
do not silently treat malformed overrides as omitted ones. Reflection checks
names, standalone metadata and selectors, not actual payloads or visual behavior.

## Projection and optional named regions

```html
<aur-theme-shell [heading]="headingTemplate" [content]="editingTemplate"
  [footer]="footerTemplate" [navigation]="authorizedNavigation"
  [regions]="{ tools: toolsTemplate, account: accountTemplate }"
  [linkActivation]="handleLink"
  (navigationSelected)="handleApplicationIntent($event.itemId)" />
```

Content is required; heading/footer and regions are optional. The consumer owns
templates, editing state and extension composition. Missing optional regions are
normal. There is no library registration, priority ordering, extension discovery
or fixed application slot enum.

The host creates stable `div` wrappers around application views:

| Input | Wrapper / static shell projection selector |
| --- | --- |
| heading | `[aur-shell-heading]` |
| content | `[aur-shell-content]` |
| footer | `[aur-shell-footer]` |
| regions.tools | `[aur-theme-region="tools"]` |

Names follow `^[a-z][a-z0-9-]*$`. Themes use Angular's static `ng-content select`
for the regions they place. Quoted/unquoted region attribute-value selectors are
equivalent. Only these selectors and a catch-all `*` are supported, not arbitrary
CSS selectors or runtime HTML. Duplicate equivalent selectors are rejected.
Wrappers are part of the contract; do not assume original template roots are
direct children of the shell.

Every shell must declare the content selector and one catch-all `<ng-content />`.
Unclaimed supplied wrappers go to that catch-all once, in heading/content/footer
then region input order. Themes must keep it visible and accessible, especially
for actions. Assignment cannot prove that CSS does not hide or obscure a region.
Typed-menu mode now uses these named selectors for menu placement; its mandatory
overflow remains outside replaceable shell content. See [typed menus](../../navigation/contracts/menus.md).

Example shell (imports from Angular/public UI Runtime only):

```ts
@Component({
  imports: [ThemeNavigationOutlet, ThemePanelOutlet],
  template: `
    <header><ng-content select="[aur-shell-heading]" /></header>
    <aur-theme-navigation [items]="navigation()" [linkActivation]="linkActivation()"
      (selected)="navigationSelected.emit($event)" />
    <main><aur-theme-panel>
      <ng-content select="[aur-shell-content]" />
    </aur-theme-panel></main>
    <aside aria-label="Tools"><ng-content select='[aur-theme-region="tools"]' /></aside>
    <footer><ng-content select="[aur-shell-footer]" /></footer>
    <div><ng-content /></div>
  `,
})
export class IndependentShell implements ThemeShellComponent {
  readonly navigation = input<readonly ThemeNavigationItem[]>([]);
  readonly navigationSelected = output<ThemeNavigationSelection>();
  readonly linkActivation = input<ThemeLinkActivationHandler>();
}
```

The compiled synthetic example is `apps/testbed/src/composition.ts`. Independent
packages still require APF exports, styles, compatibility and conformance evidence.

## Navigation and application intent

The application supplies an ordered, acyclic tree with stable globally unique IDs,
meaningful labels and validated hrefs. There is no `applicationRoute`, permission
expression, HTTP operation or domain action model. Hosts forward inputs/intent;
they do not validate navigation data or authorize operations. Consumers must
recheck effective availability and authorization before execution.

Themes render native links for hrefs, buttons for action leaves and accessible
groups for branches. Preserve modified-click/open-in-new-tab link behavior.
Routing interception and discard protection belong to the consumer; do not
unconditionally preventDefault on every link. `selected` reports action intent;
it is not a second mandatory event for native href activation. Disabled entries
cannot dispatch or navigate; current links expose `aria-current`. Meaningful nav
labels, keyboard reachability, visible focus and no duplicate/missing items remain
theme obligations.

AUR-MENU-001 now publishes [typed multiple menus](../../navigation/contracts/menus.md) through opt-in
`ThemeShellOutlet.menus`. Existing single-tree navigation remains unchanged when
that input is undefined. In typed mode the host supplies empty legacy navigation;
its owned menu views use explicit named shell regions or host overflow. Existing
`regions` templates take precedence over menu assignments. No new mandatory theme
artifact or theme registry is introduced, and no shell extension facility stores
menu data. The host default menu presentation inherits theme CSS without requiring
third-party navigation components to implement the typed contract.

### Optional synchronous link activation (alpha.3)

`ThemeLinkActivation` exposes readonly `itemId`, the exact supplied `href`, a live
readonly `defaultPrevented` getter, and `preventDefault()`. Configure the optional
`[linkActivation]` input of `ThemeShellOutlet` or `ThemeNavigationOutlet` with a
`ThemeLinkActivationHandler`. This is a callback input, **not** an Angular output:
it provides a synchronous cancellation boundary without inspecting private output
subscriber state or requiring an extra enable flag. It is not navigation metadata
and is never stored on `ThemeNavigationItem`.

```ts
readonly handleLink: ThemeLinkActivationHandler = event => {
  event.preventDefault(); // Cancel now, before any asynchronous guard/router work.
  // The application may navigate, reject the request or await its own guard.
  // Resolve event.itemId/event.href through application-owned policy here.
};
```

A conforming navigation calls the public `activateThemeLink(item, $event,
linkActivation())` exactly once on its real anchor's `(click)`. Recursive trees
pass the callback unchanged. Shells forward their optional callback to
`ThemeNavigationOutlet`; that outlet binds it to the resolved navigation component.
There is no second `selected` emission for links, no event bus or router dependency.
Default and Cyberpunk navigation and shells implement this forwarding. The other
three packaged themes use Default navigation via direct fallback. Cyberpunk rotates
its top-level presentation based on application-owned `current` state; it does not
change routing, infer action selection or mutate the supplied tree.

The helper dispatches only an enabled nonempty-href, cancelable, ordinary primary
click without Ctrl/Meta/Shift/Alt (including browser-generated Enter clicks).
Already cancelled events, non-primary clicks, context menus, downloads and
non-self targets remain native without callback dispatch. Explicit `target` and
`download` values become native anchor attributes; an absent download attribute
is distinct from `download=""`. Effective base-element targets are also respected.
No domain classification is attempted: external links are native unless an
eligible callback explicitly cancels them. Hrefs/schemes and effective authorized
entries remain consumer-validated data.

Cancellation acts on the original DOM event only during the synchronous callback.
After it returns, `preventDefault()` is deliberately inert, including after an
`await`/Promise. A callback that merely observes leaves HTML behavior intact. An
SPA consumer must cancel first, then decide whether to route or reject; the
runtime does not run guards, manage history, call a router, force reloads or
recover from consumer exceptions. Keep actual anchors for URLs, copying, browser
context menus, history and assistive technology.

The capability is additive: existing interfaces make the input optional, and old
consumers/themes work when it is unused. When a callback is configured, opt-in
hosts require the compiled `linkActivation` input before replacing their current
component (also when a callback is added later). Missing capability throws the
existing structural-validation error rather than silently losing interception.
No new public diagnostic type or registry admission rule is introduced. Reflection
cannot prove semantic forwarding; third-party packages must supply behavioral
conformance evidence. Alpha.3 theme peers require runtime `0.3.0-alpha.3` exactly.

## View, state and focus lifetime

Shell embedded views belong to the host, outside resolved visual shell instances.
Their wrappers move when the component changes. Panel likewise owns its projection
outside the visual panel. CSS-only identity changes do not recreate unchanged
components, and reactive navigation updates rebind without replacement.

A region name with the same TemplateRef retains its view and raw DOM state even
when relocated. Replacing/removing a supplied template intentionally destroys only
that view. Host destruction destroys all its views. This is Angular ownership,
not durable state storage: editing, validation, dirty/save state must still live
outside replaceable visuals. Theme-local state may be destroyed.

Shell and panel hosts share an internal retained-node focus policy. They capture
focus before replacement and restore it after Angular rendering only when that
same application-owned node is still connected and focus is unassigned/on body.
An already focused node requires no focus operation; a different active element
always wins. Pending restorations for the same node are coalesced, including
nested shell/panel replacement. Unchanged resolved components do not schedule
restoration. Angular's after-render lifecycle skips callbacks during SSR and
cancels callbacks when their injection context is destroyed.

This preserves native focus, DOM identities and application-owned values; it does
not recreate destroyed controls or map logical focus to a new navigation/field
control (even one with the same ID). Consumers own that separate policy.
No recovery from arbitrary Angular constructor/template/event failure, reload
persistence or complete document lifecycle is promised. Pre-mount rejection and
post-mount failure remain distinct as required by the package contract.

## Evidence, compatibility and remaining extraction work

`./bin/test` compiles type probes and tests structural metadata/invalid-port
rejection plus legacy admission. `./bin/check` builds/verifies APF, peer isolation,
the unchanged legacy disposable consumer and the installed-package testbed.

The `?scenario=composition` fixture runs at 1280×800 and 390×844 with synthetic data
and two independent shell/navigation/panel implementations. It covers complete
default, sparse panel-only and CSS-only selection, unknown fallback, navigation
input/intent updates, named/unclaimed regions, native keyboard controls, retained
node focus, application view/DOM identity and replacement of one supplied template.
It uses one provider composition and public installed exports, with no application source,
generator, backend or production theme dependency. Candidate screenshots are not
approved visual baselines or proof of all 1.0 requirements.

All 15 required keys, protected complete default, one-hop resolution,
`activate(id): boolean`, field bindings and provider isolation remain unchanged.
These invariants remain intact in alpha.3. Independent Default and optional theme
packages now exist; see [package versioning (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/contracts/package-versioning.md). Typed menus and functional overflow are implemented; full visual review and
cross-consumer acceptance remain open.

Before real default-theme extraction, a separate task must adapt its imports,
replace router-specific navigation with consumer handling, project consumer-owned
shell extensions into regions, reconcile old bindings/projection attributes and
package all 15 default artifacts plus CSS/assets. Package compatibility,
separation of consumer-targeted CSS (such as resource-screen selectors),
licensing/provenance, five-theme consumer/browser evidence and human visual review
remain required; this task does not automatically adapt or migrate application themes.

## Minimal configuration and progressive resolution (AUR-THEME-BASE-001)

Zero configuration means **no additional presentation configuration beyond the
usual AUR installation**. Install the runtime and a complete Default theme, load
Default CSS, register Default with `provideThemeRuntime([DEFAULT_THEME])`, and use
AUR's public components with application-owned inputs and event handling. This
change does not introduce automatic package registration or CSS loading.

### Consumer CSS without another theme

Load consumer styles after the package CSS. Existing selectors and custom
properties can customize Default without registering anything else:

```css
@import '@alxarafe/ui-theme-default/theme.css';

/* Consumer-owned rule; existing Default variables, no new token contract. */
.theme-default .aur-default-shell {
  --theme-accent: #305080;
  --theme-background: #f0f3f8;
}
```

### An independent CSS-only theme

```ts
import { provideThemeRuntime, type ThemeDefinition } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

const CORPORATE_THEME: ThemeDefinition = {
  id: 'corporate',
  cssClass: 'theme-corporate',
};
const providers = provideThemeRuntime([DEFAULT_THEME, CORPORATE_THEME]);
// Add these providers to the application's usual Angular configuration.
// ThemeService.activate('corporate') selects it within that injector.
```

```css
/* Also load the Default CSS above, even when using only fallback components. */
.theme-corporate .aur-default-shell {
  --theme-accent: #305080;
}
```

No overrides, presentation components, optional controls, catalogs or adapters are
required on the new definition. Each of the fifteen artifacts resolves directly
from the selected theme to Default: Shell, Navigation, Panel, eleven ordinary field
artifacts and the dedicated password presentation. Each `components` slot (`form`, `listGrid`, `detailGrid`) independently
resolves selected → Default → the runtime's existing `DefaultFormPresentation`.
Replacing Navigation does not require replacing Shell. Themes are not parents of
other themes; there is no previous-theme fallback or second registry.

### Replace just one piece

With independently authored, compiled standalone components conforming to their
existing public ports:

```ts
const oneRenderer = {
  id: 'one-renderer',
  cssClass: 'theme-corporate',
  overrides: { 'field.STRING': CorporateStringRenderer },
} satisfies ThemeDefinition;
const oneNavigation = {
  id: 'one-navigation',
  cssClass: 'theme-corporate',
  overrides: { navigation: CorporateNavigation },
} satisfies ThemeDefinition;
const oneFrame = {
  id: 'one-frame',
  cssClass: 'theme-corporate',
  components: { form: CorporateFormFrame },
} satisfies ThemeDefinition;
// Register any of these alongside DEFAULT_THEME; all other pieces fall back.
// Use components.listGrid or components.detailGrid for one grid frame instead.
```

The renderer must implement the existing `context`/`valueChange` bindings;
Navigation must implement its existing items/selection and link-activation obligations;
a presentation frame accepts `context` and one ordinary catch-all `<ng-content />`.
No new presentation port is introduced. Renderer replacement reaches scalar
outlets, plain form fields without `documentInput`, editable legacy grid cells
and list query inputs. Lossless fields and cells retain the existing
DocumentInput boundary, and selectors retain ChoiceSelector. This task does not
make DocumentInput themeable, expand lossless editing or modify DocumentControl.

Optional controls remain separately registered, optional capabilities. Their
existing ordered active/Default resolution, alternatives, semantic compatibility,
exact domain coverage and instance presentation checks remain unchanged. A CSS-only
theme can use compatible Default renderers; absent or incompatible controls still
fail through the existing contract instead of being invented or coerced.

### Input definitions and normalized reads

`ThemeDefinition` now requires only `id` and `cssClass`. Its `overrides`,
`components`, `controls` and `icons` maps are optional. `ThemeRegistry` snapshots all four
into detached frozen maps, using empty maps for omitted or `undefined` values.
The original three collections are object records of own enumerable entries, not JavaScript `Map`
or `Set` instances. Null-prototype records and class instances with ordinary own
entries remain supported and are copied into detached frozen maps. Malformed
supplied collections (including `null`, arrays, primitives, dates, regular
expressions and boxed primitives) and invalid entries throw rather than silently
becoming empty maps. Omissions do not produce warnings. The Default
identity must still provide all fifteen artifacts, including when every other
theme omits its maps. Icons apply the stricter record and component admission rules
in the [semantic icon contract](semantic-icons.md): only ordinary/null-prototype
records with own enumerable data entries are accepted; class instances and
accessors are rejected.

The public `RegisteredThemeDefinition extends ThemeDefinition` requires all four
readonly maps, including the subsequent optional `icons` collection described by
the [semantic icon contract](semantic-icons.md). `ThemeRegistry.all`, `find`, `require` and `ThemeService.current`
expose this normalized representation. `find` still returns `undefined` for an
unknown ID; `require` throws. `activate(unknown)` still returns `false` and selects
Default. Snapshots, sorting and independent injector selection remain unchanged.

Existing input definitions still compile and behave the same. There is an
unavoidable TypeScript source compatibility change for code that reads
`definition.overrides[key]` from a value explicitly typed as `ThemeDefinition`:
that input can now omit the map. Use `definition.overrides?.[key]`,
`definition.overrides ?? {}`, or read a normalized registry/service value. For a
concrete literal that supplies overrides, `satisfies ThemeDefinition` retains its
inferred required map. Do not annotate an unnormalized input as
`RegisteredThemeDefinition`. Direct reads from the registry/service keep their
required-map guarantee; individual sparse entries remain optional. No dependency
or package version changes are included here.

### Verification and limits

`tests/fixtures/theme-base.type-test.ts` checks minimal/legacy inputs, the explicit
input-read incompatibility and normalized output types. The disposable APF
consumer compiles a minimal theme using only public package imports. Unit tests
cover normalization, immutability, invalid inputs, complete Default, fifteen-way
resolution, independent frame slots, optional-control fallback and isolation.
The installed-APF browser tests exercise the CSS/renderer/navigation/frame cases,
retain exact state/focus/drafts/feedback, and change language and locale under a
minimal CSS theme without new functional intents or validation runs.

AUR-THEME-BASE-001 left all five official themes unchanged. Theme-local renderer state may be
recreated when its component type changes; only retained application-owned DOM
and externally owned document state have the existing preservation guarantees.
The DocumentInput limitations recorded by AUR-THEME-DESIGN-002 remain pending.
AUR-THEME-BASE-001 introduced no design tokens. The subsequent semantic CSS
contract is described below; presentation ports, frameworks and document lifecycle
APIs remain unchanged.

## Semantic CSS customization

Optional `--aur-*` properties customize existing presentation without additional
TypeScript configuration. Missing properties keep contextual fallbacks; legacy
`--theme-*` inputs remain supported. New properties win at consumption, with no
shell-specific DOM dependency. See the [design-token contract](design-tokens.md)
for the 55 implemented tokens, scope/precedence, partial density and local examples.
