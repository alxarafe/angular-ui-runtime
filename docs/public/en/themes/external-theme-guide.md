# External theme authoring

An independent theme uses the public `@alxarafe/ui-runtime` API, not either
facade or private source paths. See the [theme package contract](contracts/theme-package-v1.md)
for manifest, compatibility, licensing and conformance obligations.

A CSS-only theme can export a definition from its public entry point:

```ts
import type { ThemeDefinition } from '@alxarafe/ui-runtime';

export const CORPORATE_THEME: ThemeDefinition = {
  id: 'corporate',
  cssClass: 'theme-corporate',
};
```

Declare compatible runtime peers (for the published beta, use the exact
`0.9.0-beta.1` version); declare Angular and Default peers when the theme
uses their APIs. Publish CSS through a public package export and scope styles
to the theme identity. Structural themes use the public presentation contracts.
Do not replace application state, permissions or business operations.

The consumer declares the external package directly, imports its definition
and passes it to `provideAur({ themes: [CORPORATE_THEME] })` from either facade.
Load Default CSS first, external theme CSS second and application CSS last.
Use `ThemeService.activate('corporate')` to select the registered theme.
Installation does not register or activate themes. Unknown compiled packages
cannot be installed into a running application without a rebuild.

Validate against installed public archives, strict peers, both facades and
keyboard/accessibility contracts. Do not claim conformance solely from compilation.

## Consumer-owned presentation

A theme may supply semantic overrides, but official themes do not populate every
`--aur-*` token. Custom application markup must resolve the documented palette
fallbacks for both text and surfaces. See the
[consumer token examples](contracts/design-tokens.md#consumer-owned-components).
Do not use private theme properties or require changes to official themes.
