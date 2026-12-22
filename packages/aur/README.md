# AUR standard presentation distribution (beta candidate)

`@alxarafe/aur` installs the minimal facade and all four additional official
themes at the exact candidate version. It reexports the minimal API and the
`ALTERNATIVE_THEME`, `CYBERPUNK_THEME`, `VINTAGE_THEME` and `HIGH_CONTRAST_THEME`
definitions. `provideAur()` registers Default only; register other themes
explicitly using `themes`. Load `@alxarafe/aur/theme.css` for Default and the
desired `alternative.css`, `cyberpunk.css`, `vintage.css` or `high-contrast.css`
subpaths under `@alxarafe/aur/`. No automatic CSS loading or activation occurs.
See the minimal facade documentation for provider semantics.

For a Default-only installation use `@alxarafe/aur-minimal`. Both facades
share the same provider and runtime identities. Third-party themes are installed
separately and registered through the same public `themes` option.
Public npm installation is conditional on confirmed publication.
