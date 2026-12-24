# Getting started with Angular UI Runtime

This guide covers the first public beta, **0.9.0-beta.1**, available on npm. The API may change before 1.0. Building AUR from source is optional for consumers.

## Requirements

Use an Angular 22 application with a compatible Node/npm and compiler toolchain.
See the [consumer toolchain guide](consumer-toolchain.md). Docker is required to build AUR itself, not to consume its published packages.

## Install in an Angular application

The normal distribution is the APF facade from npm:

```sh
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
```

This installs the minimal facade, runtime and all five official themes. For Default only, install `@alxarafe/aur-minimal@0.9.0-beta.1` instead. Use the chosen facade as the import root for `provideAur` and runtime APIs.
Configure `providers: [provideAur()]`. Load its `theme.css` once in global styles. The explicit
CSS order is Default (facade or original export), additional themes, consumer CSS.
No customization/tokens are needed. Installation does not register providers,
render components, activate themes or edit the application's Angular configuration.
For additional themes use `provideAur({ themes: [CYBERPUNK_THEME] })`, importing the
theme from the standard facade, or from its directly installed public package when using the minimal facade. A CSS-only theme requires
only id/cssClass. Call once per `EnvironmentInjector`; parent/child configurations
are independent. Do not also configure `provideThemeRuntime` in that injector.

The [distribution contract](contracts/aur-distribution.md) documents exact peers,
public reexports, optional controls, scope/conflict rules and the real registry
acceptance matrix. Supported npm 11 strict-peer installations also resolve runtime
and Default when directly installing one official additional theme. This is not a
pnpm/Yarn guarantee. The public beta was verified with both `beta` and `latest` pointing to `0.9.0-beta.1` at publication. Use the exact version for reproducible installation; neither tag implies production stability.

For local archive evaluation, copy all eight verified archives from one build into an otherwise empty `vendor/aur/` directory and install them together for the standard distribution:

```bash
npm install --strict-peer-deps ./vendor/aur/*.tgz
```

For minimal installation, explicitly install only the `aur-minimal`, runtime and Default archives. For an isolated local installation, supply the entire required dependency closure from the same distribution. The following explicit runtime/Default route is for advanced consumers.

For this route, copy the verified runtime and Default archives into the local
`vendor/aur/` directory.

From the **application's** root, using its chosen Node/npm environment:

```bash
npm install --strict-peer-deps \
  ./vendor/aur/alxarafe-ui-runtime-0.9.0-beta.1.tgz \
  ./vendor/aur/alxarafe-ui-theme-default-0.9.0-beta.1.tgz
```

Install desired optional themes as additional archives in the same application. Do not use `--force` or `--legacy-peer-deps` to bypass incompatible Angular/runtime peers. Commit the application's lockfile according to its own dependency policy. The repository's Docker-only rule governs **building AUR**, not the toolchain an independent consumer chooses for itself.

If you prefer a different complete `default` theme implementation, the runtime can be installed without the supplied visual default, provided your theme fulfills the public artifact contract.

## Configure the standard facade

```ts
import { ApplicationConfig } from '@angular/core';
import { provideAur, HIGH_CONTRAST_THEME } from '@alxarafe/aur';

export const appConfig: ApplicationConfig = {
    providers: [provideAur({ themes: [HIGH_CONTRAST_THEME] })],
};
```

```css
@import '@alxarafe/aur/theme.css';
@import '@alxarafe/aur/high-contrast.css';
```

Activate `high-contrast` through the public `ThemeService`. For Default only,
use `provideAur()` and the chosen facade's `theme.css`. Do not combine the
facade with the advanced provider below in the same injector.

## Advanced: register themes

In the application's Angular configuration:

```ts
import { ApplicationConfig } from '@angular/core';
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';

export const appConfig: ApplicationConfig = {
    providers: [...provideThemeRuntime([DEFAULT_THEME])],
};
```

To opt in to an additional theme:

```ts
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';
import { HIGH_CONTRAST_THEME } from '@alxarafe/ui-theme-high-contrast';

const themeProviders = provideThemeRuntime([
    DEFAULT_THEME,
    HIGH_CONTRAST_THEME,
]);
// Add ...themeProviders to your ApplicationConfig.providers array.
```

Load the default CSS once, before any optional theme CSS. For example in global `styles.css`:

```css
@import '@alxarafe/ui-theme-default/theme.css';
@import '@alxarafe/ui-theme-high-contrast/theme.css';
```

Styles are bundled with your application; installing or registering a theme does not automatically insert its CSS. Optional theme components resolve through active theme → `default` fallback. Activating a theme requires application code:

```ts
import { inject } from '@angular/core';
import { ThemeService } from '@alxarafe/ui-runtime';

const themeService = inject(ThemeService); // Use inside an Angular injection context.
themeService.activate('high-contrast');
```

`activate()` returns `false` and restores `default` for unknown IDs. The `current` property is a readonly Angular signal. Registration does not render the UI: the application must instantiate AUR's public outlets/components and connect them to its own inputs, events, and view data. See [API overview](../reference/api-overview.md) for the available public components and integration boundary. For concrete outlet bindings, use the public Angular/TypeScript declarations in the installed package.

For consumer-only CSS, minimal CSS theme definitions and single-component overrides,
see [minimal configuration and progressive resolution](../themes/contracts/theme-composition-v1.md#minimal-configuration-and-progressive-resolution-aur-theme-base-001).
No additional presentation configuration is required beyond the usual installation above.
The [theme presentation architecture](../themes/theme-presentation.md) separates
these implemented customization levels from future editor/composition/icon ports.

## Compose a screen

Start with the [form quickstart](../forms/form-quickstart.md) and the [field configuration guide](../forms/field-configuration-guide.md). Use the existing semantic contracts rather than hard-coding replacements in HTML or CSS.

`ThemeScope` allows application-owned content to use the active theme without mounting a full application shell. `SemanticField` (`aur-field`) uses the same field engine as declarative forms. `PasswordField` (`aur-password-field`) explicitly consumes and clears passwords without putting them into document values. See the [manual and mixed composition guide](../composition/manual-page-composition-guide.md) and the [presentation specialization guide](../themes/presentation-specialization-guide.md). Login examples demonstrate composition, not an authentication service.

For navigation, consult the [menus contract](../navigation/contracts/menus.md) and these specific interaction contracts before implementing a custom shell or menu presentation:

- [External transient navigation containers](../themes/contracts/theme-interaction-policies.md#external-transient-navigation-containers): `AurNavigationContainer` coordinates dismissal of a transient wrapper; the presentation owns open state, visibility and accessibility. Physical DOM ancestry is required; detached portals and permanent navigation are not covered.
- [Presentation default interaction mode](../themes/contracts/theme-interaction-policies.md#presentation-default-interaction-mode) and [focus leaving a controlled menu](../themes/contracts/theme-interaction-policies.md#focus-leaving-a-controlled-menu): explicit modes take precedence; outside focus handling is scoped and is not a general window-blur guarantee.
- [Empty standalone navigation](../themes/contracts/theme-interaction-policies.md#empty-standalone-navigation): an empty `items` input unmounts the navigation presentation, not the outlet host. Presentation-local state is not guaranteed to survive remounting.

To try AUR without developing an application, see [Try AUR in the README](../../../../README.md#try-aur), including the separate Showcase consumer.

## Understand the integration boundary

The library provides reusable presentation and local editing/validation utilities; applications provide their own:

- Data definitions and value-to-widget mapping, including absence/null/raw-edit handling.
- Effective permissions, contextual actions, routing, and navigation policies.
- HTTP/API transport, authentication, persistence, transactions, and concurrency rules.
- Server-side validation and mapping of backend errors to the UI.
- Connect `DocumentSession` to application-managed submission/readback and map accepted data to stable UI keys; see the [save lifecycle contract](../forms/contracts/document-state.md#operational-save-lifecycle-aur-state-save-001). Confirmation before discarding changes and navigation protection are available through `DocumentSession.requestDiscard` and `NavigationProtection.requestLeave`; the application owns the confirmation dialog and navigation adapters.

Do not treat `validateField()` or `validateDocument()` as server authorization or successful persistence. A `pending` result still requires deferred server validation; successful local validation alone is not permission to claim a save succeeded.

For browser unload protection, call `protectBeforeUnload(session, window)` in a
browser-owned lifecycle and call the returned cleanup function on destruction.
Omitting the target is SSR-safe but installs no browser listener. See the
[document protection contract](../forms/contracts/document-state.md).

For consumer-owned markup, follow the [token fallback examples](../themes/contracts/design-tokens.md#consumer-owned-components).
Do not assume optional `--aur-*` properties are populated by official themes.

## Troubleshooting

| Symptom | Check |
| --- | --- |
| Peer dependency conflict | Angular major, core/theme versions, and exact runtime peer required by theme archives |
| `Cannot find module '@alxarafe/ui-runtime'` | Install the selected distribution in the **consuming** Angular application and import its public package root |
| Theme falls back unexpectedly | Ensure the optional theme is registered and its identity is correct; unknown IDs restore `default` |
| Theme markup appears unstyled | Add the theme's exported CSS to global styles, default first |
| Tests pass but visual output is poor | Browser assertions are not a substitute for reviewing screenshots and layout at desktop/mobile widths |

For technical details, consult [API overview](../reference/api-overview.md) and the public declarations shipped in the installed APF package.

See the [consumer internationalization guide](../internationalization/internationalization-guide.md) for external integration, additional languages and asynchronous catalogs.

For additional guidance, consult the [AI integration guide](ai-integration.md) and the [public documentation index](../../README.md).
