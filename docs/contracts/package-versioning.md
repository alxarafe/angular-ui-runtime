# APF package versions and compatibility

AUR-VERSION-001 establishes distinct version contracts after the extraction in
merged PR #11. The original six packages were private at that milestone. Publication, tags and
external distribution require separate authorization. AUR-NAVIGATION-001 adds the
optional synchronous link-activation capability in runtime `0.3.0-alpha.3`.
Default navigation and Default/Cyberpunk shells forward the port; their alpha.3
releases include those nonvisual adaptations. Alternative, Vintage and High
Contrast alpha.3 are metadata-only compatibility releases. All five retain exact
runtime peers. Alpha.1/alpha.2 and the focus fix remain historical provenance.
Old consumers need not supply the new callback. Old structural components remain
usable without interception; requesting it requires validated port capability
instead of silent loss. No renderer, theme identity, override key or focus policy
changes. See [the link contract](../public/en/themes/contracts/theme-composition-v1.md#optional-synchronous-link-activation-alpha3).

| Package | Published beta baseline | Runtime peer |
| --- | --- | --- |
| `@alxarafe/aur` | `0.9.0-beta.1` | — |
| `@alxarafe/aur-minimal` | `0.9.0-beta.1` | — |
| `@alxarafe/ui-runtime` | `0.9.0-beta.1` | — |
| `@alxarafe/ui-theme-default` | `0.9.0-beta.1` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-alternative` | `0.9.0-beta.1` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-cyberpunk` | `0.9.0-beta.1` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-vintage` | `0.9.0-beta.1` | `0.9.0-beta.1` |
| `@alxarafe/ui-theme-high-contrast` | `0.9.0-beta.1` | `0.9.0-beta.1` |

Angular Core remains a `^22.0.0` peer. See the [consumer toolchain guide](../public/en/getting-started/consumer-toolchain.md) for tested configurations.
Angular and runtime peers remain external to theme bundles. For the original six packages, only tslib is a
non-peer runtime dependency. No theme has an ordinary dependency on another AUR package or on a consumer.
The four optional official themes additionally peer on Default `0.9.0-beta.1`.
The runtime has no dependency on any theme. There are no cyclic package edges.

Each package's `package.json` owns its version and peers. Theme manifests repeat
their package version and runtime requirement for inspection; checks enforce
agreement. Build scripts derive archive names from each individual manifest via
`scripts/package-metadata.mjs`. There is no shared theme-version constant.
The workspace/lock root version follows the runtime; locked dependency versions,
resolutions and integrity values remain unchanged.

## Install and compose

Build in ephemeral Docker with `./bin/pack`. Generated archives include both facades and the six engine/theme packages:

- `artifacts/alxarafe-aur-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-aur-minimal-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-runtime-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-theme-default-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-theme-alternative-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-theme-cyberpunk-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-theme-vintage-0.9.0-beta.1.tgz`
- `artifacts/alxarafe-ui-theme-high-contrast-0.9.0-beta.1.tgz`

In a compatible Angular application's own isolated package workflow, install
runtime and Default archives together, adding only desired optional archives:

```sh
npm install --strict-peer-deps /archives/alxarafe-ui-runtime-0.9.0-beta.1.tgz /archives/alxarafe-ui-theme-default-0.9.0-beta.1.tgz /archives/alxarafe-ui-theme-alternative-0.9.0-beta.1.tgz
```

Do not bypass peer failures with force or legacy peer resolution. Register through
public exports, for example:

```ts
import { provideThemeRuntime } from '@alxarafe/ui-runtime';
import { DEFAULT_THEME } from '@alxarafe/ui-theme-default';
import { ALTERNATIVE_THEME } from '@alxarafe/ui-theme-alternative';
provideThemeRuntime([DEFAULT_THEME, ALTERNATIVE_THEME]);
```

Other exports are `CYBERPUNK_THEME`, `VINTAGE_THEME`, `HIGH_CONTRAST_THEME` from
their respective public package roots. Installation does not activate a theme.
Include `@alxarafe/ui-theme-default/theme.css` first, followed by each installed
optional package's `theme.css` in application global styles. Selectors are scoped
to their theme host/component boundaries. Existing browser regressions check
inactive themes and unrelated content. CSS inclusion remains application-owned.

Default supplies all 14 mandatory artifacts. Alternative overrides BOOLEAN only,
Cyberpunk shell/navigation/panel, Vintage none (CSS-only), High Contrast panel only. Missing
overrides resolve directly to Default. A runtime-only installation is supported
when the application supplies its own complete, validated protected `default`.
No particular visual package is hardcoded into the runtime.

`ThemeService.activate(id): boolean` is unchanged: unknown IDs return false and
restore `default`; the consuming application can observe the existing boolean
result and effective theme. No richer error contract is introduced. Projected
application content and editing state remain application-owned. Existing value
and structural-switch browser regressions remain required.

## Independent upgrades

A theme can increment its own version without increments to other themes. Its
exact runtime peer must identify a tested compatible runtime. A runtime change
requires affected themes to declare and test the new exact peer before they can
be installed together; a metadata-only compatibility release is still a release
of that theme. Do not equate all artifacts sharing an old version string.

The historical runtime `0.2.0` without structural ports is rejected by npm peer
resolution. Former local snapshots also labelled `0.2.0` are not supported by the
new exact contract. Active manifests no longer use a required Git revision or
snapshot-only flag as a substitute for compatibility. Historical extraction docs,
NOTICE and PROVENANCE retain original source identity; generated conformance
continues to record the actual runtime archive digest and source tree.

Broader ranges require an explicit compatibility decision after API stability,
Angular/compiler/APF compatibility and successful install/build/unit/browser
matrices across every proposed supported runtime release, including range bounds
and prerelease matching. A caret range is not inferred from one successful build.
Breaking public changes require separate authorization. Stable versioning remains
deferred; official beta publication follows the release acceptance policy.

## Reproducible evidence and limits

`./bin/test` covers metadata agreement and independent archive naming.
`./bin/check` builds/inspects eight actual APF archives, preserves installed lock
entries and validates runtime alone, Default, each optional independently with
Default, and all five themes together in disposable Angular 22 consumers.
Installed imports use public exports exclusively, with no source aliases.
It checks single Angular/runtime resolution, direct fallback and unknown-theme
behavior. A hash-pinned actual historical APF fixture is rejected with ERESOLVE
for each of the five exact theme peers. It is negative-test data only.

Evidence is outside all distributable packages:

- `artifacts/compatibility/runtime-only.json`, `matrix.json` and `rejected-*.log`.
- `artifacts/theme-*-build.json`, `theme-packages-build.json` and
  `artifacts/testbed/build-evidence.json`: versions, archive digests and source
  identity. Dirty validation source is identified by commit plus tree digest.
- Existing testbed Chromium desktop 1280×800/mobile 390×844 captures and reports
  under `artifacts/testbed/`; see extraction QA documents for human review.

When byte reproducibility is required, retain the first pack (including the one
inside `./bin/check`) and run a second independent `./bin/pack` with identical
source/provenance and tooling inputs. Compare all eight metadata-derived archives.
The [AUR-PACKAGE-REPRO-001 acceptance record](../qa/package-reproducibility.md)
documents byte-identical output from two independent pack runs and the
provenance-only differences relative to CONFORMANCE-001H.
Do not add another pack merely to duplicate acceptance; see the
[verification policy](../qa/verification-policy.md). Version contracts do
not replace archive provenance or grant visual approval. Screenshots remain
pending human review. Logical-focus mapping to replaced controls, full UI Runtime 1.0
validation/editing/menu/form/grid capabilities, dynamic theme installation and
consumer adoption remain outside this task.


## Current facade distribution

The standard facade `@alxarafe/aur` requires `@alxarafe/aur-minimal` and the four additional official themes as exact ordinary dependencies. The minimal facade requires runtime and Default as exact ordinary dependencies. Angular remains a peer. All eight published beta packages declare public beta metadata; publication requires separate authorization. Neither facade is a theme or a member of THEME_IDS.

Alternative, Cyberpunk, Vintage and High Contrast now require exact Default
`0.9.0-beta.1` as well as their existing runtime peer. Their visual implementations
are unchanged. Pinned npm 11 strict-peer tests directly install each optional theme
by name, without root runtime/Default declarations, and verify both auto-installed
peers, unique module identity and fresh-cache npm ci. Other managers are not
certified. The historical offline runtime rejection fixtures explicitly include
Default so missing peers cannot mask the intended version conflict.

See the [distribution contract](../public/en/getting-started/contracts/aur-distribution.md) for facade API/CSS, compatibility,
eight-package SHA/SRI inventory, provenance and real transitive-install matrix.
The legacy explicit-archive combinations above remain supported. No consumers,
including aur-showcase, are migrated by this task.

## Development candidates

The [development distribution contract](development-distribution.md) governs
coordinated local candidates during beta development. Its common-version rule
for the official eight-package distribution takes precedence over independent
upgrades within that distribution. The table above records the published
0.9.0-beta.1 baseline, not the current development branch version. Historical
release records and fixtures retain their original versions.
