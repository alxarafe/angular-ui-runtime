# AUR standard presentation distribution (published beta)

Start with the [canonical README](https://github.com/alxarafe/angular-ui-runtime/blob/main/README.md) or [Spanish README](https://github.com/alxarafe/angular-ui-runtime/blob/main/README_es.md) for the current public integration rules. For the API of an installed version, use its matching release documentation and public declarations.

`@alxarafe/aur` installs the minimal facade and all four additional official
themes at the exact candidate version. It reexports the minimal API and the
`ALTERNATIVE_THEME`, `CYBERPUNK_THEME`, `VINTAGE_THEME` and `HIGH_CONTRAST_THEME`
definitions. `provideAur()` registers Default only; register other themes
explicitly using `themes`. Load `@alxarafe/aur/theme.css` for Default and the
desired `alternative.css`, `cyberpunk.css`, `vintage.css` or `high-contrast.css`
subpaths under `@alxarafe/aur/`. No automatic CSS loading or activation occurs.
See the [distribution contract](https://github.com/alxarafe/angular-ui-runtime/blob/main/docs/public/en/getting-started/contracts/aur-distribution.md) for provider semantics.

For a Default-only installation use `@alxarafe/aur-minimal`. Both facades
share the same provider and runtime identities. Third-party themes are installed
separately and registered through the same public `themes` option.
The beta is available from npm.
