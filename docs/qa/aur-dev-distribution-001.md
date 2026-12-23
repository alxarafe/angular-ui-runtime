# AUR-DEV-DISTRIBUTION-001 — First local candidate qualification

## Scope and provenance

On 2026-12-23 the maintainer generated `0.9.0-beta.2-dev.1` from clean
commit `d288319f6b15d08642c9eec44a297fc145d3520f`. The published baseline remains
`0.9.0-beta.1`. This record is not public release acceptance.

- Contract: `454f4b9`; coordinated version management: `d5eb170`.
- Publication protection: `d5f0425`; kit generation: `33ad2d6`.
- Version preparation: `d288319` (16 metadata files, no external dependency changes).
- Pack run: `20261223T083854Z-pack-5Z2rMR`, exit 0.
- Source inventory SHA-256: `d7180b7dae2fe0517a40f9d663c999731b9ee1447d985e7dd10c2140c53c51e2`.
- Toolchain: `node:24.22.2-bookworm-slim` pinned to digest
  `sha256:01d566e8d94d8c619591d78652babfccd3c6992a3dffa9ed5ab39e11cf6c70e9`.

## Evidence

| Check | Result | Evidence |
| --- | --- | --- |
| Version management | 8 passed | `20261222T195756Z-test-hovMD6` |
| Publication protection | 29 passed | `20261223T074146Z-test-schybk` |
| Kit and inventory tests | 4 passed | `20261223T074730Z-test-sgcKOz` |
| APF pack | Eight archives, 23 embedded tests passed | Pack run above |
| Development kit | PASS; checksum verification PASS | Maintainer kit generation transcript |
| Standard strict install and npm ci | Eight AUR packages, 11 total, zero audit findings | Maintainer Docker transcript |
| Minimal strict install and npm ci | Three AUR packages, six total, zero audit findings | Maintainer Docker transcript |
| Standard upgrade and rollback | PASS, zero audit findings | Maintainer final output |
| Minimal upgrade and rollback | PASS, zero audit findings | Maintainer final output |

The kit contains `CANDIDATE.json`, `KIT-SHA256SUMS`, `manifest.json`,
`distribution-packages.json`, the lockfile, documentation revision and eight
archives. Retain these as the candidate evidence rather than copying digest
lists into this report. The maintainer used a persistent sibling ledger at
`~/Desarrollo/Alxarafe/aur-development-distributions/ledger` and a temporary
transfer kit at `/tmp/AUR-0.9.0-beta.2-dev.1`.

Both rollback commands restored the original manifest and lockfile, ran strict
npm ci and compared the restored files. Only their final output was supplied;
full intermediate logs are not retained in this review. The post-version-change
focused test transcript was not supplied. Optional Angular compiler and zone.js
peers were absent in the disposable installation checks, not resolution errors.

## Remaining gates and limitations

The source snapshot and execution digest are declared by the evidence; independent
comparison of every frozen source file against the original Git tree remains
outstanding. The local ledger is not a distributed concurrency mechanism.
No second independent pack or full release check was performed for this candidate.
The disposable checks do not qualify real application compilation, behavior,
visual acceptance or preservation of application-specific dependency resolutions.
L4B FRONT integration and rollback require separate consumer authorization.

Do not publish this candidate. Follow the [development distribution contract](../contracts/development-distribution.md)
for future issuance and separately authorized public beta preparation.
