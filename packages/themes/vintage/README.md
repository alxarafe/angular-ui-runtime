# HAL NR/1 — independent vintage theme (experimental)

`@alxarafe/ui-theme-vintage@0.9.0-beta.1` is an optional APF package.
Import `VINTAGE_THEME` from the public package and explicitly register it alongside
a complete `DEFAULT_THEME` using `provideThemeRuntime`. Installation does not
select it. Include the default CSS and this package's `theme.css` export once.
The visible name is HAL NR/1; the technical identity remains `vintage`.
The classic-desktop review owns the shell, navigation and panel through
`VintageShell`, `VintageNavigation` and `VintagePanel`. Field renderers still
resolve directly to Default. Navigation uses native disclosure menus with
keyboard activation and Escape, ordered branches and original link/action
semantics. Typed menus use `VintageMenuPresentation` and
`VintageMenuOverflowPresentation`, with horizontal wrapping menu bars and flat,
full-width dropdown rows. The host retains placement, expansion, admission and
focus ownership. On desktop (900px or wider, fine pointer and hover), top-level
branches in the window navigation region overlay the workspace without moving it.
The group width bounds its popup; long branches scroll, and nested branches stay
in flow. Other placements, narrow screens and touch retain in-flow disclosures. No third-party
artwork or fonts are bundled.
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

Use `./bin/theme-pack vintage` from the repository root to build only this package
against the already packed runtime; `./bin/pack` builds all five theme archives.
The shared locked Docker builder copies only this package and installs the runtime
public archive, with no other theme or consumer source available. Each directory
has its own APF entry/configuration and standalone tsconfigs. Build outputs exclude
sources, tests and tools, and export declarations, CSS, manifest and evidence.

Styles activate only under the matching `aur-theme-shell.theme-vintage` host or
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

VINTAGE-001D adds raised command buttons and inset editable controls using scoped
CSS. Hover and pressed colors respect public tokens. Native checkboxes, select
options, focus, disabled/readonly behavior and field value ownership are retained.
Navigation and semantic toggle/selection buttons keep their own presentation;
forced colors remove decorative bevels. No new artifact or public token is added.

VINTAGE-001E styles the neutral list/detail tables and form tabs with raised
headers, cell separators and explicit selected colors. The runtime still owns
row selection, cell editors, tab focus and retained panels. Grid sizing and
wrapping policies remain controlled by the existing public tokens; external
presentations retain their own markup and layout. Forced colors remove bevels
and retain visible selection boundaries.

VINTAGE-001E2-fix02 gives the native Boolean field, document editor checkbox
and list selection checkbox a classic inset face. The existing checked and
indeterminate properties drive the marks; no value conversion, ARIA role
replacement or event handler is introduced. Document input presence remains
owned by its editor. Forced colors retain native rendering and focus.

## Facade consumers

The standard `@alxarafe/aur` facade installs this theme and reexports
`VINTAGE_THEME`. Load `@alxarafe/aur/vintage.css` explicitly.
With `@alxarafe/aur-minimal`, declare `@alxarafe/ui-theme-vintage` directly,
import its definition and load its `theme.css`. Register it with
`provideAur({ themes: [VINTAGE_THEME] })` and activate it through `ThemeService`.
