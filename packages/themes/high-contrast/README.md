# High Contrast: accessible variant of Default (experimental)

`@alxarafe/ui-theme-high-contrast@0.9.0-beta.1` is an optional APF package.
Import `HIGH_CONTRAST_THEME` from the public package and explicitly register it alongside
a complete `DEFAULT_THEME` using `provideThemeRuntime`. Installation does not
select it. Include the default CSS and this package's `theme.css` export once.
The identity is `high-contrast`. It is a CSS-only theme: every artifact and
presentation resolves directly to Default. The black/yellow palette, larger
root-relative text, stronger borders and focus outlines, and generous control
heights improve legibility without changing interaction or layout structure.
Links remain underlined; native controls, selected-state markers and semantic
labels preserve non-color cues. Browser forced colors remain enabled.
These are scoped accessibility design targets for 0.9, not WCAG conformance or
assistive-technology certification.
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

Use `./bin/theme-pack high-contrast` from the repository root to build only this package
against the already packed runtime; `./bin/pack` builds all five theme archives.
The shared locked Docker builder copies only this package and installs the runtime
public archive, with no other theme or consumer source available. Each directory
has its own APF entry/configuration and standalone tsconfigs. Build outputs exclude
sources, tests and tools, and export declarations, CSS, manifest and evidence.

Styles activate only within the matching public `.theme-high-contrast` scope.
They do not import other theme styles or depend on private Default selectors.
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
The active theme scope supplies internal presentation defaults. Public semantic
tokens inherited from a consumer ancestor or set on a local component take
precedence over those defaults.
No JavaScript style injection or automatic CSS loading is introduced.

## Facade consumers

The standard `@alxarafe/aur` facade installs this theme and reexports
`HIGH_CONTRAST_THEME`. Load `@alxarafe/aur/high-contrast.css` explicitly.
With `@alxarafe/aur-minimal`, declare `@alxarafe/ui-theme-high-contrast` directly,
import its definition and load its `theme.css`. Register it with
`provideAur({ themes: [HIGH_CONTRAST_THEME] })` and activate it through `ThemeService`.
