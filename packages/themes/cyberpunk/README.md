# Independent cyberpunk theme (experimental)

`@alxarafe/ui-theme-cyberpunk@0.9.0-beta.1` is an optional APF package.
Import `CYBERPUNK_THEME` from the public package and explicitly register it alongside
a complete `DEFAULT_THEME` using `provideThemeRuntime`. Installation does not
select it. Include the default CSS and this package's `theme.css` export once.
The identity is `cyberpunk`; overrides are shell, navigation, panel.
All missing artifacts resolve directly to default, never through another theme.
The package has no ordinary dependency on another AUR package or any consumer code.
Default `0.9.0-beta.1` is a mandatory peer alongside runtime `0.9.0-beta.1`.
Supported npm 11 strict-peer installations automatically resolve both missing peers;
this does not register themes or load their CSS. Other managers are not certified.

The only non-peer dependency is tslib. Angular Core and UI Runtime are peers.
The exact runtime peer is `@alxarafe/ui-runtime@0.9.0-beta.1`. Historical
`0.2.0` archives do not satisfy it. Each theme is independently versioned;
installation never activates it. `conformance.json` records the tested runtime
archive digest and source identity. The beta candidate is configured for public npm distribution; publication
requires separate authorization. See the repository's
`docs/contracts/package-versioning.md` for compatibility and upgrade policy.

Use `./bin/theme-pack cyberpunk` from the repository root to build only this package
against the already packed runtime; `./bin/pack` builds all five theme archives.
The shared locked Docker builder copies only this package and installs the runtime
public archive, with no other theme or consumer source available. Each directory
has its own APF entry/configuration and standalone tsconfigs. Build outputs exclude
sources, tests and tools, and export declarations, CSS, manifest and evidence.

Styles activate only under the matching `aur-theme-shell.theme-cyberpunk` host or
this package's own component boundary. They do not import other theme styles.
Consumers must retain default CSS for fallback components. See the repository's
`docs/qa/optional-theme-extraction.md` for composition examples, CSS order, intended
differences, limits and human review. No 1.0 validation/document engine or theme
installation lifecycle is implemented. Captures remain pending human approval.

Source/license provenance is recorded in NOTICE and PROVENANCE.json. Historical
QA captures are comparison material only; no reference checkout is required. See
[engineering provenance](../../../docs/history/engineering-provenance.md).

## Optional semantic CSS tokens

Consumer `--aur-*` properties customize the existing presentation without new
providers or a complete catalog. Default fallbacks remain available. Load Default
CSS first, then additional themes, then consumer CSS. Legacy `--theme-*` palette
inputs remain supported; their new semantic counterparts win at consumption.
Palettes use public theme class scopes rather than a deep Default shell selector.
An ancestor override is inherited; a local component token can refine one instance.
No JavaScript style injection or automatic CSS loading is introduced.

## Synthwave presentation review

The shell uses the approved prototype's original decorative vector scene, with
curved cyan and magenta navigation tubes and luminous rounded work surfaces.
The shell retains application-owned projected regions and the tools follow the
workspace in document order. The landscape is static, embedded as a CSS image
with no external requests. The navigation renderer rotates the top-level tree
only when the application supplies a new `current` item (including a current
descendant). No routing or action semantics are inferred. Disabled branches
cannot become current; the first current branch in the supplied order anchors the rotation.
Nested entries retain their original order. Native links and action outputs
retain the public contract. Angular owns the keyed nodes; a 280 ms
animation presents a committed rotation and respects reduced-motion preference.
Compact navigation uses native details, with Escape returning focus to its
summary. Forced colors suppress decorative backgrounds, SVG tubes and glows;
text and current/focus affordances remain available. No public tokens or package
dependencies are added. Actual APF/browser validation and visual approval of the
integrated result remain required.

The approved reactive presentation uses contiguous rounded rhomboids on wide
screens, decorative SVG faces over stable native navigation targets, and short
hover transitions. Editable fields expand by 2%, buttons by 5% and native
check/radio controls by 8% when a fine pointer is present. Editing geometry is
stable while focused; read-only, disabled and inert controls do not react.
Selectable grid rows use illumination rather than scaling. Only AUR-owned
presentation surfaces within a Cyberpunk visual scope participate; nested
shells of other themes and nested explicit official palettes end that scope.
The compact disclosure closes on a different application-committed current
path while focus is inside it, returning focus to the summary. Reduced motion
removes scaling/transitions; forced colors removes decorative illumination.
The reactive CSS uses native CSS scoping and is validated in the Chromium APF
browser environment; browsers without CSS scoping retain the base presentation.

The optional `components.menu` presentation uses the same circular rail for
primary typed menus. It preserves the canonical input order and existing
explicit placement/overflow rules; secondary and account menus use the public
neutral presentation.

The native business BOOLEAN checkbox (legacy scalar and document editor) has a
switch face with red neon for false and green neon for true. A distinct
indeterminate mark uses the control accent where the native input exposes it.
The document editor continues to represent null/absence through its own
presence contract. Grid row selection remains a checkbox. Form tabs
use a skewed decorative face on the existing native tab buttons: selection,
keyboard navigation, focus and retained panels remain owned by the runtime.
Forced colors retain native surfaces. Neither presentation requires a
consumer override or an additional theme registration.

## Facade consumers

The standard `@alxarafe/aur` facade installs this theme and reexports
`CYBERPUNK_THEME`. Load `@alxarafe/aur/cyberpunk.css` explicitly.
With `@alxarafe/aur-minimal`, declare `@alxarafe/ui-theme-cyberpunk` directly,
import its definition and load its `theme.css`. Register it with
`provideAur({ themes: [CYBERPUNK_THEME] })` and activate it through `ThemeService`.
