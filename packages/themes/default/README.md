# Independent default theme (experimental)

`DEFAULT_ICONS` and `DefaultIcon` provide the complete 53-name semantic reference
collection through `DEFAULT_THEME.icons`. Drawings are original Apache-2.0 SVGs,
require no downloads and inherit currentColor. They are functional reference art,
not approval of the final Default visual identity. See the repository's
[semantic icon contract](../../../docs/public/en/themes/contracts/semantic-icons.md) for public
consumption, qualified identifiers, overrides, resource diagnostics and author limits.
Existing functional templates retain their text; icons do not implement operations.

`@alxarafe/ui-theme-default@0.9.0-beta.1` is a separate APF package,
providing a complete default presentation under Apache-2.0. It ships no application,
backend, routing, generator or domain service. See NOTICE and PROVENANCE.json.

## Compatibility and distribution status

The exact runtime peer is `@alxarafe/ui-runtime@0.9.0-beta.1`. Historical
`0.2.0` archives do not satisfy it. Each theme is independently versioned;
installation never activates it. `conformance.json` records the tested runtime
archive digest and source identity. The beta candidate is configured for public npm distribution; publication
requires separate authorization. See the repository's
`docs/contracts/package-versioning.md` for compatibility and upgrade policy.

Angular 22 is a peer; only tslib is a runtime dependency. The theme consumes the
public `@alxarafe/ui-runtime` entry, never repository source aliases. Both Angular
and UI Runtime stay external to its ESM bundle.

## Build and install

In this repository use Docker only:

```sh
./bin/pack            # core APF archive, then five separately built/packed themes
./bin/theme-default   # theme only, using the already built runtime archive
./bin/check           # includes both archives, tests, installed consumers and Chromium
```

The theme-only builder copies this directory and the locked root toolchain into
an ephemeral workspace, installs the supplied runtime archive, checks its public
ports and preserves all toolchain lock entries. It compiles/tests/packs with its
own `ng-package.json` and standalone tsconfigs. Core sources are not present in
that workspace. No reference checkout or QA branch is a build input. For a
standalone source build in another Docker toolchain, place this directory under
a workspace with matching Angular/compiler/ng-packagr/TypeScript tooling and the
tested runtime installed; generate `conformance.json` from that archive's digest,
then run `ng-packagr -p ng-package.json -c tsconfig.lib.json`. The authoritative
reproducible toolchain/lock and evidence builder are this repository's scripts.

Artifacts are `artifacts/alxarafe-ui-runtime-0.9.0-beta.1.tgz` and
`artifacts/alxarafe-ui-theme-default-0.9.0-beta.1.tgz`. Install both into a
compatible application using its own Docker/package workflow; include
`@alxarafe/ui-theme-default/theme.css` once in application styles.

```ts
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';
// Application providers:
provideThemeRuntime([DEFAULT_THEME]);
```

Use `ThemeShellOutlet` with application TemplateRefs/navigation/intent handling.
Application state and extension registration remain outside visual components.
Additional partial themes fall directly back to this complete `default`.

## Public contents

Root exports: `DEFAULT_THEME`, `DEFAULT_ARTIFACTS`, `DefaultShell`,
`DefaultNavigation`, `DefaultPanel`, and DefaultBoolean/String/Text/Number/Date/
Time/Enum/BinaryRenderer. The complete definition has exactly 15 required mappings.
UUID/DATETIME use string rendering; INTEGER and DECIMAL share exact text-number
rendering. BINARY remains labelled output-only, not a file editor.
Subpath exports: `theme.css`, `theme-package.json`, `conformance.json`.

All standard named regions are optional: topbar-start/actions, navigation-before/
after, content-before/after, contextual-actions, floating-actions and footer.
Unknown regions remain in the visible catch-all. These are projection names,
not a new extension registry. Floating actions are deliberately in normal flow
to avoid the overlapping mobile fixed controls observed in historical QA.

## Value semantics and intentional adaptations

`context` / `valueChange` and string/boolean/null remain unchanged. BOOLEAN null
is indeterminate; text-like null displays empty without emitting a replacement.
Integers/decimals never pass through Number; DATETIME remains exact text. DATE and
representable TIME use native inputs; TIME with more than three fractional digits
uses text to retain precision native Chromium cannot display. No local semantic
validation, numeric normalization, transport or 1.0 editing engine is added.
Native DATE editing still has browser-controlled intermediate-value behavior.

ENUM uses selected index, not a colliding empty-string sentinel: Not set emits
null and a declared empty-string choice emits `""`. This explicitly corrects the
historical empty-string/null ambiguity without changing the public value type. Disabled/read-only
renderers cannot emit edits. Navigation uses native hrefs and action intent, with
the application responsible for validated data, routing and authorization.

Generic original colors, system typography, sidebar/workspace proportions,
controls and mobile stacking remain. CSS selectors target only this package's
components/classes. Resource/list/form/login/business selectors are excluded;
applications style their own content. Appearance comparison, browser evidence and
remaining limits are documented in the repository's extraction QA procedure.
Generated captures and conformance records remain pending human visual review;
they are not approved references or a full 1.0 conformance certificate.

## Optional semantic CSS tokens

Consumer `--aur-*` properties customize the existing presentation without new
providers or a complete catalog. Default fallbacks remain available. Load Default
CSS first, then additional themes, then consumer CSS. Legacy `--theme-*` palette
inputs remain supported; their new semantic counterparts win at consumption.
Palettes use public theme class scopes rather than a deep Default shell selector.
An ancestor override is inherited; a local component token can refine one instance.
No JavaScript style injection or automatic CSS loading is introduced.

## Facade consumers

The standard `@alxarafe/aur` facade installs this theme and reexports
`DEFAULT_THEME`. Load `@alxarafe/aur/theme.css` explicitly.
Both facades register Default through `provideAur()`; do not register it twice.
The minimal facade exposes `@alxarafe/aur-minimal/theme.css`.
