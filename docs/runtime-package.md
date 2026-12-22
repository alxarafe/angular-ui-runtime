# @alxarafe/ui-runtime

Standalone declarative Angular UI engine, candidate `0.9.0-beta.1`. Angular Core is a `^22.0.0` peer. This package contains no official theme and does not depend on either facade.

For normal applications choose `@alxarafe/aur` (all five official themes) or `@alxarafe/aur-minimal` (Default only). Advanced consumers can import public runtime APIs directly and configure `provideThemeRuntime` with a complete protected `default` theme. Do not combine this provider with `provideAur` in the same injector. Load theme CSS explicitly. The application owns business rules, permissions, transport and persistence.

Before confirmed npm publication, use verified local APF archives from one build and strict peer resolution. Do not import private source paths or bypass peer conflicts.

Public guides and contracts: https://github.com/alxarafe/angular-ui-runtime/tree/main/docs . For candidate evaluation use the documentation from the same source revision as the archives.
