# Theme accessibility acceptance — 2026-12-09

**AUR-THEME-ACCESSIBILITY-001: PASS within the exercised scope.**

## Scope and evidence

The [baseline audit](theme-accessibility-audit.md) identified A11Y-01 (insufficient
sampled control-boundary contrast) and A11Y-02 (High Contrast styling Default
navigation's private DOM). Both are resolved for the exercised official themes.
This is not a complete WCAG 2.2 certification or a final theme design approval.

- Evaluated clean commit: `5f5d4cae36080ee57187609fd37916e44846f5b3`.
- Source tree SHA-256: `857a4506b1e773fd84407830eb4ec37d007b35334fda0664b4cfdc59f277744e`.
- Run: `20261209T090859Z-check-EvDej1`, `accepted: true`, `status: success`, `exitCode: 0`.
- Node image: `node:24.22.2-bookworm-slim@sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9`.
- Browser image: `mcr.microsoft.com/playwright:v1.58.2-noble@sha256:65cefd09a5e943921ecd3a6e5414c603db2eb161e9eb48f2e2ccc63486dc7dc0`; Linux amd64.
- 932 recorded file digests independently checked: 638 source, 250 artifacts,
  five logs and 39 external inputs. All matched.
- 587 runtime unit tests, 14 package unit tests, 537 Chromium functional tests
  and 10 capture tests passed (1,148 total). One intentional mobile duplicate
  numerical comparison skipped; zero unexpected or flaky browser results.
  The desktop comparison covers both viewports.

## Measured boundaries

Ratios below are rounded computed-color measurements from
`artifacts/tokens/accessibility-desktop.json` and `accessibility-mobile.json`.
They agree across the two viewports. The relevant threshold is 3:1 for
necessary visual control cues.

| Theme | Control border vs fill | Border vs adjacent surface |
| --- | ---: | ---: |
| Default | 3.76 | 3.46 |
| Alternative | 3.74 | 3.46 |
| Cyberpunk | 4.09 | 4.74 |
| Vintage | 4.42 | 3.93 |
| High Contrast | 21.00 | 21.00 |

The light shared border changes from `#dce3ed` to `#76859a`, and Cyberpunk
from `#645b7b` to `#897e9d`. Decorative separators sharing those values
also change intentionally. The colors remain provisional pending individual
theme design reviews. The public token contract retains inherited precedence.

A11Y-02 is closed by `--aur-navigation-link-decoration` and
`--aur-navigation-link-weight`. The 54-token catalog, selected-state semantics,
keyboard operation, isolation, theme switching and external presentation
composition are exercised by the installed-package browser suite.

## Visual acceptance

The authorized reference bundle is `official-themes-accessibility-001d`.
See `tests/visual-references/official-themes/manifest.json` for its capture
provenance and hashes. The reference update was reviewed before the final
check. The final report `artifacts/icons/official-visual-comparison.json`
contains 20 comparable viewport/full-page pairs: 19 pixel-identical and
one desktop Alternative viewport with one changed pixel and maximum
channel delta 1. No further baseline or tolerance change is needed.

## External consumer

The Showcase ACCESSIBILITY-001D check used the same seven APF archives.
The current `artifacts/installed-packages.json` records the same commit and
source-tree digest. Each archive SHA-256 matches the independently verified
runtime artifacts below. Historical clean-install inventories retained in
the evidence directory refer to older runs, not this acceptance.

Showcase passed 29 unit tests and 92 Chromium tests (46 desktop, 46 mobile);
the browser report records zero unexpected, skipped or flaky results.
The import changes only `package-inventory.json` and `package-lock.json`,
not consumer source. Of 36 comparable gallery captures, 17 are pixel-identical;
18 show the intended light border changes, and one Custom desktop feedback
capture differs by 42 pixels (maximum channel delta 2). The largest changed
pixel share is 0.5186%; dimensions are unchanged.

| Archive | SHA-256 |
| --- | --- |
| `alxarafe-aur-0.1.0-alpha.1.tgz` | `10752a151503f7e80bbbac4845d62d1c8559cf278781ab1b31e09e326a3b18ce` |
| `alxarafe-ui-runtime-0.3.0-alpha.3.tgz` | `b977307cb0d50bd071f1571641ea511350bee14ee8b11302820fd55b8a4f4449` |
| `alxarafe-ui-theme-alternative-0.1.0-alpha.3.tgz` | `daeac140eb7a723800bbd6a42abd2ee97640065101c3895cc8aa7b96d18aa5e5` |
| `alxarafe-ui-theme-cyberpunk-0.1.0-alpha.3.tgz` | `b1db4ad30e3131265a5c9c620d8b4dd9ac8e7178208f8d0ae076108f570448e1` |
| `alxarafe-ui-theme-default-0.1.0-alpha.3.tgz` | `90b224f9e7d2652a30f57bbb9ef11541d378a96d89902e6b712ab33282bd2a10` |
| `alxarafe-ui-theme-high-contrast-0.1.0-alpha.3.tgz` | `c02a8bcbf2c1db13f957da3b33406b24a10feb8b627c5e58be921f1d065440fa` |
| `alxarafe-ui-theme-vintage-0.1.0-alpha.3.tgz` | `a01b97aedf94543968b7c288da9511d53d6e67353fb9e11997aaa66d1e373f27` |

## Limits and next steps

The acceptance covers sampled surfaces and states, not every custom palette,
browser, renderer or assistive technology. Individual theme design reviews
must preserve the tested accessibility and public extension guarantees.
Review Default, Alternative, Cyberpunk, Vintage and High Contrast before
the planned 0.9.0 distribution; real quickstart examples and API ergonomics
review follow publication. ARP integration and 1.0 stability remain separate.

This documentary closure does not alter production source, package versions,
dependencies, references or the consumer pin. Future source commits may change
package provenance even for documentation-only changes; release acceptance
must verify the exact archives intended for publication.
