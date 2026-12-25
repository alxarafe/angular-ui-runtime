# AUR presentation distribution (published beta)

Start with the [canonical README](https://github.com/alxarafe/angular-ui-runtime/blob/main/README.md) or [Spanish README](https://github.com/alxarafe/angular-ui-runtime/blob/main/README_es.md) for the current public integration rules. For the API of an installed version, use its matching release documentation and public declarations.

Before implementing UI, read `docs/public/en/getting-started/contracts/consumer-integration.md` in the matching release documentation or local candidate kit. Do not assume the development branch describes an installed release.

Semantic icons need no extra provider: `provideAur()` supplies the complete Default
reference catalog, and `AurIcon` is reexported with the original runtime identity.
Optional `provideAur({ icons: { save: MySaveIcon } })` overrides compose with a
detached Default catalog. Invalid collections reject rather than disappearing.
See [semantic iconography](https://github.com/alxarafe/angular-ui-runtime/blob/main/docs/public/en/themes/contracts/semantic-icons.md). Existing UI
surfaces are not converted to icon-only controls by this infrastructure.

`@alxarafe/aur-minimal` depends on runtime and Default at its exact version. Both are required ordinary dependencies; Angular Core is a peer.
This APF facade reexports the complete public runtime and Default APIs without
embedding their implementations. The first public beta is `0.9.0-beta.1`; local development candidates are not published.

In a compatible Angular application, install
`npm install --strict-peer-deps --save-exact @alxarafe/aur-minimal@0.9.0-beta.1`. Configure presentation explicitly:

```ts
import { provideAur } from '@alxarafe/aur-minimal';
bootstrapApplication(App, { providers: [provideAur()] });
```

Load `@alxarafe/aur-minimal/theme.css` once in global styles. It imports the original
Default CSS. Then load CSS for additional themes, then consumer CSS. Installation
never edits the Angular project, loads CSS, registers providers or activates themes.
No postinstall or JavaScript style injection is provided. No token configuration
or CSS customization is needed to use Default.

`provideAur({ themes: [CYBERPUNK_THEME, CORPORATE_THEME], controls: [...] })` adds
optional themes and registered control definitions. A CSS-only theme requires
only `id` and `cssClass`. Import additional themes from their own public packages.
Default is incorporated once; supplying Default again or duplicate identities
throws. Repeated calls in one EnvironmentInjector throw. Parent/child environments
may configure independent themes. The initial selection is Default; activate
additional themes through the reexported ThemeService. Missing/incompatible
optional renderers still follow the runtime's existing capability/fallback rules.

AurI18n and AurFormatter are not registered again. Their existing defaults and
explicit provideAurI18n configuration remain available. No provider accesses DOM.
Advanced consumers may continue using provideThemeRuntime with their own complete
Default, including Default control renderers. Do not combine the two composition
APIs in one injector. The facade guard does not detect every manual legacy provider
overwrite. Its EnvironmentProviders target environment injectors, not component
providers.

The supported install verification uses pinned npm 11 with auto-installed peers
and strict peer checking. Each optional official theme requires both runtime and
Default as exact peers. Other managers, ignored peers, SSR and hydration are not
certified. Pure low-level runtime consumers can still install runtime alone.
DocumentInput/DocumentControl limitations and existing state ownership are unchanged.

## Consuming themed controls

Use applicable public semantic controls before independently authored native
controls. Native markup may participate through documented public presentation
roles where the functional contract permits it. See
`docs/public/en/themes/contracts/common-presentation-roles.md` at the matching documentation
revision. Bare HTML is not implicitly themed; do not copy private markup or
repair official theme geometry with consumer CSS.
