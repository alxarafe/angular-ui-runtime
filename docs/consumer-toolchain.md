# Consumer toolchain and reproducible installation

AUR requires a compatible Angular 22 application. The following reference
configurations were exercised with the historical seven beta candidate archives;
they are not additional peer requirements or acceptance of a later build.

| Consumer | Node / npm | Angular framework | Angular CLI / Build | Browser tests |
| --- | --- | --- | --- | --- |
| Independent D2 (initial) | 24.22.2 / 11.19.1 | 22.2.5 | Not recorded here | 12 passed |
| Independent D3 (assisted) | 24.15.0 / 11.12.1 | 22.3.4 | 22.3.2 | 6 passed |

D3 used compiler-cli 22.3.4, TypeScript 6.0.3 and Playwright 1.58.2.
The initial D2 dependency audit had findings; its later Angular 22.3.2
maintenance run passed all 12 tests and reported zero known vulnerabilities.
D3 also reported zero known vulnerabilities in its complete and production audits.
These are historical results, not security guarantees or autonomous integration
acceptance. Node 24.14.0 failed the Angular engine check in D3.

## Retain and replay the consumer lockfile

Use the same Node/npm versions, package manifests, archive bytes and relative
archive paths when replaying an installation. Verify the archive checksums against
the supplied acceptance inventory before installing. After installing the desired
archives with strict peer resolution, retain `package.json`, `package-lock.json`,
the archive inventory and the toolchain identity together. Keep the actual archives
available separately. In the consumer root, replay and inspect the installation:

```bash
npm ci --strict-peer-deps
npm ls --all
npm ls @angular/core @alxarafe/ui-runtime
npm audit
npm audit --omit=dev
```

Check that the application uses one Angular Core and one AUR runtime installation.
Investigate audit findings and dependency-tree errors before accepting the build.
Do not use forced upgrades, `--force` or `--legacy-peer-deps` to hide conflicts.
Run the application build and browser tests with its retained toolchain and locks.

## Conditional upstream dependency conflicts

In the historical Angular Build 22.3.2 graph, Oxc 0.158.0 requested an EMNAPI
alpha version while the optional WASI runtime accepted a beta version. The
assisted D3 resolution scoped npm overrides for `@emnapi/core` and
`@emnapi/runtime` at `2.0.0-beta.3` to Angular Build and its Oxc WASI dependency.
This describes the tested resolution, not a universal override recipe. Inspect
the actual dependency ancestry before applying an equivalent scoped override;
do not globally replace EMNAPI or change AUR package peers. Linux installation
success does not establish WASI execution compatibility.

D2 and Showcase also encountered a Chokidar 5 installation conflicting with
Angular DevKit's optional `^6.0.0` peer. An exact consumer development dependency
on `chokidar` 6.0.1 resolved that graph while Sass retained version 5. D3 resolved
with Chokidar 6.0.0 without an explicit dependency. Apply the extra dependency
only if the conflict occurs; it is not an AUR requirement. Retain the resulting
lockfile and repeat strict installation, tree inspection, audits and affected tests.

A consumer kit contains public Markdown guides and contracts, not the historical
example source, internal QA reports or private testbed. References to those
repository-only materials are historical context, not prerequisites for building
an independent application. Use the inline examples and installed public types.
