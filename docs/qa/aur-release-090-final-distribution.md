# AUR 0.9.0-beta.1 — Final distribution authority

**PASS — global acceptance and independent archive reproduction.** This report
authorizes the exact archive identities for final consumer kits, not npm
publication. Installed consumer revalidation and human visual approval remain
pending.

## Build identity

- Source commit: `3d3734a0f1a7868d80b60e1954c372aa3951172f` (clean in all three runs).
- Source inventory: 804 files, identical in all three manifests.
- Source tree SHA-256: `c81b84488417a93558390f8fe0ac0b667269d4e43fbf289bdbe9f9ba11c29988`.
- Toolchain lock SHA-256: `4bb3ffc23b86689059e93e65e2dde64ea07b8318dbb0e19a877cb8267d399101`.
- Node image: `node:24.22.2-bookworm-slim@sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9`.
- Browser image: `mcr.microsoft.com/playwright:v1.58.2-noble@sha256:65cefd09a5e943921ecd3a6e5414c603db2eb161e9eb48f2e2ccc63486dc7dc0`.
- Node 24.22.2, npm 11.19.1, Linux x64; all themes selected.

## Acceptance and reproduction

| Scope | Run identifier | Result | Accepted |
| --- | --- | --- | --- |
| Global check | `20261221T202822Z-check-8PTSKI` | PASS | true |
| Independent pack A | `20261221T205150Z-pack-pgDyLd` | PASS | false |
| Independent pack B | `20261221T205249Z-pack-69N2X2` | PASS | false |

All three commands exited zero. The maintainer reported 844 passed and six
skipped browser tests in the global check. The two independent pack runs are
not global acceptance gates. All 21 candidate archive instances were checked
against their manifest SHA-256 and size and distribution SHA-512/SRI; the
seven package identities match across all three runs. The historical runtime
archive is not part of this authority. Source inventory equality is based on
the manifests, not a fresh checkout build by the reviewer.

## Authorized archive identities

All packages below have version `0.9.0-beta.1`.

| Package | SHA-256 | Bytes |
| --- | --- | ---: |
| `@alxarafe/ui-runtime` | `825e4bc981be6346df96d7da960c33bd1ce5d720aaa3262bbd39a4dbd799870c` | 440609 |
| `@alxarafe/ui-theme-default` | `86100d0714f6aea5467eba380a8a03345948322ea60873fb7b06d7fa993f1e63` | 32131 |
| `@alxarafe/ui-theme-alternative` | `ac631d0973693fc4bc3710f4cc94bf816710602879a79ce7b27af55edaa72c7d` | 8384 |
| `@alxarafe/ui-theme-cyberpunk` | `083397b75ba1e4c9a2c13efa9813e151b47c24a15dacb11bc1e55674675ea6a0` | 38480 |
| `@alxarafe/ui-theme-vintage` | `d13d35afdc95856a92b7bfa0a9764d2660229ac3b392162f620524fdba2c4329` | 33208 |
| `@alxarafe/ui-theme-high-contrast` | `c9a922499cc8b37b1373d23ba93b67087dd8b6f0ecd06f3843a6e77e68b4daae` | 8593 |
| `@alxarafe/aur` | `79486c63b281009215ea3551b1691d4091699f7c8249fbaea06ebff2363c3037` | 7579 |

Use the seven archives from the accepted check, not a later rebuild. The
committed documentation authority may have a different commit from the build
source. Do not rebuild merely to embed that documentation commit. The final
consumer kit must verify these hashes and record its documentation commit.
No version, dependency, lockfile, runtime or theme change is authorized.
