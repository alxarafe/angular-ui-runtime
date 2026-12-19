# Mandatory Default distribution (AUR-THEME-PACKAGING-001)

See [theme presentation architecture](../architecture/theme-presentation.md) for
the approved presentation direction and pending extension points. This contract
remains the reference for current distribution and configuration rules.

## Packages and boundaries

The normal presentation distribution is `@alxarafe/aur@0.9.0-beta.1`, a minimal
APF facade with exact ordinary dependencies on `@alxarafe/ui-runtime@0.9.0-beta.1`
and `@alxarafe/ui-theme-default@0.9.0-beta.1`. Angular Core remains a `^22.0.0`
peer; tslib retains the existing `^2.8.1` helper dependency. No implementation is
copied into the facade. Its entry point reexports all public runtime and Default
exports, plus `provideAur` and `AurOptions`. Classes and tokens keep their original
identity. The package is a distribution, not a theme and not an entry in THEME_IDS.

All seven packages declare public beta publication metadata. Nothing is published
by build/check; publication requires separate authorization. Exact candidate
versions alone do not identify snapshot bytes: retain source identity and archive hashes. Never silently
replace a previously pinned archive with different bytes under the same version.

```text
application -> aur -> ui-runtime
                  -> ui-theme-default --peer--> ui-runtime
application -> optional theme --peers--> ui-runtime + ui-theme-default
all Angular-facing packages --peer--> Angular Core
```

The runtime has no theme dependency. The six original packages have no ordinary
AUR dependencies. Only the facade may have the two ordinary AUR edges above.
The four additional official themes now require Default `0.9.0-beta.1` as a peer,
retaining their exact runtime peer. There are no ordinary theme-to-theme edges or
cycles. Default itself never peers on itself or on the facade.

## Install, register, render and activate are separate

Only after publication is confirmed, the normal install is:

```sh
npm install --strict-peer-deps --save-exact @alxarafe/aur@0.9.0-beta.1
# Optional:
npm install --strict-peer-deps --save-exact @alxarafe/ui-theme-cyberpunk@0.9.0-beta.1
```

The intended public tag is `beta`, not `latest`. The test registry supplies a
controlled local latest tag; no public tag is created by verification. Public registry availability or
publication approval is not implied. Installing only the facade tarball offline
is insufficient unless its exact dependencies are also available to the resolver.
The explicit runtime/Default archive route remains supported for private consumers.

Supported verification uses the pinned Docker npm 11.19.1 with automatic peer
installation and strict peer checking. Direct installation of each official
additional theme is tested without declaring runtime or Default in the root
manifest: npm installs both exact peers. Neither ignored peers nor another package
manager is covered by this guarantee. Do not use force or legacy-peer-deps.

Consumers declaring only the facade import runtime/Default APIs from its public
root, avoiding reliance on transitive dependency hoisting. Themes are imported
from their own declared public packages. No workspace/source aliases are supported.

```ts
import { bootstrapApplication } from '@angular/platform-browser';
import { provideAur, ThemeService, type ThemeDefinition } from '@alxarafe/aur';
import { CYBERPUNK_THEME } from '@alxarafe/ui-theme-cyberpunk';

const CORPORATE_THEME: ThemeDefinition = {
  id: 'corporate', cssClass: 'theme-corporate',
};
bootstrapApplication(App, {
  providers: [provideAur({ themes: [CYBERPUNK_THEME, CORPORATE_THEME] })],
});
// Default alone: providers: [provideAur()].
// Inject ThemeService in a component/service and call activate('corporate').
```

Installation downloads packages. Providers register presentation. The application
still renders public AUR components/outlets and handles their inputs/intents.
Registering a theme does not select it; initial selection is Default. Activation
changes selection, with unknown IDs returning false and restoring Default.

## Provider contract

```ts
interface AurOptions {
  readonly themes?: readonly ThemeDefinition[];
  readonly controls?: readonly OptionalControlDefinition[];
  readonly icons?: IconCollection;
}
declare function provideAur(options?: AurOptions): EnvironmentProviders;
```

The facade delegates to `provideThemeRuntime([DEFAULT_THEME, ...themes], controls)`.
When `icons` is supplied, the facade first validates and composes that explicit
override map with Default's complete icon catalog in a detached local definition.
No shared Default object is mutated. See [semantic iconography](semantic-icons.md)
for the 53 identities, qualified extensions, legacy capability and failure contract.
It does not introduce another registry/resolver, instantiate visual components,
access DOM or register AurI18n/AurFormatter again. Existing root defaults and
explicit provideAurI18n language/locale/catalog configuration remain available.
Children inherit i18n unless explicitly provided independently.

One call is allowed per EnvironmentInjector. A local multi-provider guard runs at
environment initialization, checks only that injector and rejects repeated calls.
Parent/child and sibling configurations therefore remain independent. Registration
is validated eagerly using the same ThemeRegistry. Duplicate theme identities,
including a Default supplied again, throw instead of being silently merged or
replaced. Arrays of additional themes are copied; registry-owned snapshots retain
the established runtime immutability guarantees.

Omitted options, empty options and empty collections are equivalent. Invalid
non-record options (including Date, Map and Set) and malformed supplied collections
are rejected rather than silently interpreted as an empty configuration.

Optional controls remain explicit definitions. Their active/Default fallback,
ordered alternatives, domain semantics, exact value coverage and capabilities
are unchanged; a definition does not invent an unavailable renderer. Default has
no automatic optional-control renderer additions.

Advanced consumers may keep `provideThemeRuntime` with a complete custom Default,
including control renderers added to Default. Do not superimpose both composition
APIs in one injector. The facade guard does not detect every manual legacy provider
overwrite. EnvironmentProviders are for environment injectors, not component
providers. No runtime registration or registry of installed npm packages is added.

## CSS

Load once in the consumer's global stylesheet:

```css
@import '@alxarafe/aur/theme.css';
@import '@alxarafe/ui-theme-cyberpunk/theme.css';
/* Consumer CSS follows. No token configuration is required for Default. */
```

The facade CSS imports the original `@alxarafe/ui-theme-default/theme.css`. It
neither copies nor merges that content. Alternatively import Default's original
export, but do not load both. Order: Default, additional theme styles, consumer
styles. Existing theme CSS exports remain unchanged. The facade marks its CSS as
a side effect and keeps JavaScript free of global style injection. Installing or
registering packages never configures the consumer's styles or Angular project.
The distribution provides no postinstall, ng add or DOM initializer. Optional
semantic CSS customization is defined by the design-token contract below.

## Build and evidence

`./bin/pack` builds runtime, five independent themes and the facade. The facade is
built in a copied disposable workspace against installed runtime/Default APF
archives. It uses no source aliases. ng-packagr allows only the two exact AUR
ordinary dependencies; existing original-package restrictions remain intact.

`artifacts/distribution-packages.json` lists exactly seven production artifacts,
versions, private manifests, dependency edges, SHA-256 and SHA-512 SRI. It records
source commit/status/tree digest, facade source digest, tooling lock digest and
the exact two build-input archives. Default conformance must refer to the same
runtime archive and source identity. Package checks reject embedded runtime/theme
implementations, missing public/CSS exports and development files.

The existing six legacy consumer combinations and five historical-runtime peer
rejections are retained. The negative optional-theme fixtures also supply the
actual Default archive so the offline rejection continues to isolate runtime
incompatibility rather than a missing new peer. assertConsumerLockPreserved is
unchanged: new tests pass explicit, closed sets of permitted additions.

## Real installation matrix

`./bin/check` also runs `scripts/distribution-compatibility.mjs`. For an additional
run against already built archives use `./bin/run distribution-check`. This is a
Docker-only task, not a persistent registry command.

A read-only registry bound to container loopback serves package metadata,
controlled dist-tags and unmodified original tgz buffers with matching integrity.
It accepts GET/HEAD only. All @alxarafe resolution is scoped to this server; an
unknown package returns 404, never public-registry fallback. No port is published,
no package is uploaded/published, no private flag is changed and no service remains.
The registry protocol itself has a unit regression for bytes, SRI, 404 and 405.

Consumers have separate temporary workspaces and caches. Baseline Angular/tooling
is installed from its existing lock, then only scenario-direct AUR names are
passed to npm. Tests verify the root manifest did not gain manually specified
transitives, each required archive was downloaded, lock SRI matches original
bytes, baseline installed dependency versions/resolutions/integrities are preserved,
and no nested AUR or Angular Core copies exist. Public-module identities are
checked from each package. npm install success alone is never sufficient.

| Case | Direct AUR dependencies | Expected AUR resolution / evidence |
| --- | --- | --- |
| A | aur only | runtime + Default automatically; facade-only public imports; Angular build; fresh-cache npm ci |
| B | aur + Cyberpunk | automatic base; independent fallback and Angular build |
| C | aur + four additional themes | all seven; single Angular/runtime, Angular build |
| D | each additional official theme alone | runtime + Default auto-installed as peers; four separate root manifests and fresh-cache npm ci runs |
| E | aur + external CSS-only fixture | public APF definition, CSS and complete fallback; Angular build/browser |
| F | aur + external renderer fixture | single STRING override through public APF; Angular build/browser |
| G | runtime + Default explicitly | legacy provider composition and public Angular build |
| H | runtime alone | no Default installed; low-level state API and legacy consumer build |
| I | real historical runtime + incompatible peers/facade | ERESOLVE, or rejection of an installed incompatible/nested graph; no forced install |
| J | missing/incomplete or duplicate Default | installed API assertions reject low-level absence/incompleteness and facade duplication |
| K | sibling and hierarchical injectors | installed APIs retain independent selection and reject repeated local calls |
| L | clean AUR installation/reinstallation | original registry downloads and unchanged npm ci lockfiles with fresh caches in A and all D cases |

Two external APF packages are generated solely as disposable test data. They are
not distribution artifacts or entries in THEME_IDS. Matrix/logs under
`artifacts/distribution/` record actual commands, requests, source identity,
versions, checksums and reinstall downloads. Registry-installed facade consumer
builds are served only for the existing headless browser validation. Testbed also
has an opt-in `facade=1` environment for its regional/session regression; its
legacy compositions remain intact.

Browser checks cover effective Default/external CSS, exact edits, feedback,
owned draft/focus/caret, dynamic theme switching, language/locale, authoritative
session identity, validation/event counters and no new functional intents.
Historical browser regressions still run against the original public APIs.
The external CSS-only case also loads consumer CSS last and verifies an existing
Default CSS variable overrides the original stylesheet, without adding tokens.

## Limits and consumer migration

No pnpm, Yarn, SSR or hydration certification is implied. Peer auto-installation
can differ or be disabled. Runtime-only consumers still retain Angular's declared
peer. DocumentInput, DocumentControl, DocumentSession and current renderer/state
ownership limitations are unchanged. No dynamic npm installation or theme discovery
is implemented.

No existing consumer must adopt the facade. In particular aur-showcase continues
using its pinned six archives and its customized Default/control composition.
A separate authorized migration can update its inventory and installation path;
this repository never modifies it. The new distribution does not authorize public
publication, tags or replacement of immutable published versions.

## Semantic CSS customization

Optional `--aur-*` properties customize existing presentation without additional
TypeScript configuration. Missing properties keep contextual fallbacks; legacy
`--theme-*` inputs remain supported. New properties win at consumption, with no
shell-specific DOM dependency. See the [design-token contract](design-tokens.md)
for the 55 implemented tokens, scope/precedence, partial density and local examples.
