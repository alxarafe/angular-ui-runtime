# AUR 0.9.0-beta.1 — Eight-package distribution authority

**PASS — global acceptance and independent archive reproduction.** This authority
supersedes the seven-package candidate for new consumer kits. Historical authorities
remain unchanged. This archive authority is not authorization to publish. Human visual acceptance
is recorded separately in `aur-release-090-001e.md`.

## Build identity

- Source commit: `44eab6dadac2a046e9b9312e7849690a49738c96` (clean in all three runs).
- Source inventory: 826 files, identical in all three runs.
- Source tree SHA-256: `3ea8bd85827429f25fa7c53e403bcc7b7861ba9858f3defc19dae91881782164`.
- Toolchain lock SHA-256: `4bb3ffc23b86689059e93e65e2dde64ea07b8318dbb0e19a877cb8267d399101`.
- Node 24.22.2, npm 11.19.1, Linux x64; identical pinned Node image.

## Acceptance and reproduction

| Scope | Run identifier | Result | Accepted |
| --- | --- | --- | --- |
| Global check | `20261222T110756Z-check-f8CN3O` | PASS | true |
| Independent pack A | `20261222T113442Z-pack-5cAZ4t` | PASS | false |
| Independent pack B | `20261222T113542Z-pack-eTMhA5` | PASS | false |

All three runs exited zero. The maintainer reported 844 passing and six skipped
browser tests. The reviewer independently checked 2,478 source file hashes,
nine log hashes and 421 artifact hashes against the manifests. All 24 archive
instances match by SHA-256 and SHA-512 across the three runs. The pack runs do
not themselves establish global acceptance.

## Authorized archive identities

All packages have version `0.9.0-beta.1`.

| Package | SHA-256 | Bytes |
| --- | --- | ---: |
| `@alxarafe/ui-runtime` | `e2e6477c07b32cd4bbfc8121b918a19c23369e621c4703414f84bf8381079fb2` | 440167 |
| `@alxarafe/ui-theme-default` | `b7e9ac01d63854cf24ad52f7696066bc43a53f7b42a7a30ae80e49cb17e3fe2d` | 32250 |
| `@alxarafe/ui-theme-alternative` | `60759d12640e05e3dda9d4cc06612a763f560db741b77fc826beef1600c08c48` | 8518 |
| `@alxarafe/ui-theme-cyberpunk` | `fcd5f418e6ef5c43d397ff8cee287dd1701677aac2f7d9c0214c6879f05f8744` | 38809 |
| `@alxarafe/ui-theme-vintage` | `52972b35678009b19917272e786eef1ec42201fb83f85017ed423f717655b339` | 33363 |
| `@alxarafe/ui-theme-high-contrast` | `f46b5817a5bd51c0c4b9f6d3c6f16c6c6f1b4589eb7a0bdd51f208a867c06825` | 8732 |
| `@alxarafe/aur-minimal` | `2094337c88d37ec23da2c63d733caa7f59801919221c69ca46f07c46593f2d56` | 7585 |
| `@alxarafe/aur` | `d45ec0b9c3fce1d04c8d9531ece816777846c7de37ca556d2b3aa25145a87b16` | 5385 |

Use the eight archives from the accepted check with the `facades` kit authority.
The documentation commit may differ from the build commit; do not rebuild merely
to embed it. The final eight-package kit and the D2, assisted D3 and Showcase consumers
have been qualified as recorded in `aur-release-090-001e.md`. The autonomous
OpenCode evaluation has met its beta integration objective, with visual and
reproducibility limitations recorded in `aur-release-090-001e.md`. Remote badge
verification remains pending. Human visual acceptance for the first public beta
is recorded in `aur-release-090-001e.md`, including the known detail-grid
observation. No version, dependency or publication change is authorized.

## Public registry verification

On 2026-12-22 the maintainer reported successful authenticated verification of
all eight published versions, followed by anonymous downloads and eight matching
SHA-256 checks against the accepted kit. Independent public installations of the
standard and minimal facades also passed. Both registry tags, `latest` and `beta`,
pointed to `0.9.0-beta.1` for all eight packages at verification time. See the E9
record in `aur-release-090-001e.md`. This supplements the archive authority;
it does not change any accepted hash, build identity or package version.
