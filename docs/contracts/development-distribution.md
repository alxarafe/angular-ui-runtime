# Development distribution contract

AUR-DEV-DISTRIBUTION-001B defines the approved policy for local beta candidates.
The first local candidate has passed packaging, kit generation and disposable
consumer installation and rollback checks. See the [qualification record](../qa/aur-dev-distribution-001.md) for evidence and remaining gates.

## Versions and branches

- `main` represents the latest published release; `dev` integrates development.
  Feature and development fix branches originate from `dev`.
- Open development PRs from `feature/*` or `fix/*` to `dev`; open public
  release or urgent public fix PRs from `release/*` or `hotfix/*` to `main`.
  Specify the base explicitly and verify it before merging. A public hotfix
  must also be integrated into development through an authorized development PR.
  See the [branch policy and recovery procedure](../qa/aur-branch-protection-001.md).
- A local candidate targeting `0.9.0-beta.2` uses
  `0.9.0-beta.2-dev.N`, where N is a positive integer. Increment N for each
  newly distributed candidate in that release series; do not reuse an identity
  for different bytes. A commit alone does not require a new candidate.
- All eight official packages in a candidate share the exact version, including
  internal ordinary dependencies and exact internal peers. Preserve external
  dependency ranges, lock resolutions and integrity values unless separately
  authorized. Update active version metadata consistently, including workspace,
  lock root, theme manifests and runtime version export. Historical records and
  negative fixtures are not rewritten.
- Development versions are never published to npm. The staged package manifests
  must set `private: true` and omit publication configuration. Publication tools
  must reject development candidates independently of this manifest protection.
  Local packing and installation of these manifests require qualification.
- A public beta uses the official release version and public publication
  metadata. Changing from a development version to a public version requires
  separate authorization, a fresh build and release acceptance; renaming an
  archive is not promotion.

## Candidate identity and evidence

Reuse the existing Docker pack workflow, APF staging, package inventory and
verification manifests. Do not introduce source aliases, a parallel packer or
an additional registry as a prerequisite. A distributed candidate must contain
all eight archives, their SHA-256 and SHA-512 integrity values, and a reference
or copy of the exact execution manifest, source commit, source inventory digest,
lock and toolchain identity. Require a clean committed source for distribution;
focused dirty-tree builds remain valid development evidence but are not issued
candidates. Preserve the actual build provenance.

Use a new immutable candidate directory, not the mutable `current` export alias.
Maintain a retained candidate ledger mapping each version to its source identity
and archive digests. Refuse a conflicting reuse within that ledger, including
when issuing from another branch. Identical re-export may be allowed only after
integrity verification. A local ledger is not a global concurrency guarantee;
coordinate candidate numbers between maintainers and preserve the ledger across
workspaces or transfers. Do not silently overwrite an issued candidate.

The kit must carry the complete `docs/public/` tree (including English and Spanish
content and assets) from the matching source snapshot and identify its revision.
Include these files in `KIT-SHA256SUMS` and reject missing relative file links
in public Markdown guides. Retain the internal distribution contracts.
Keep historical official consumer kits and release authorities unchanged.
A development kit must not claim official release acceptance. A successful pack
is evidence of packing only, not a successful complete check.

## Consumer integration

The default consumer configuration uses the published npm version. An explicitly
authorized local integration imports the required archives from one verified
candidate. The standard facade requires all eight; the minimal facade requires
three. Use strict peer resolution and public exports only, without source links,
force, legacy peer resolution or consumer overrides of AUR behavior.

Consumer import must verify version, archive identity and hashes before changing
pins. Treat manifest, lock and inventory changes as one transaction; preserve
unrelated dependency resolutions and restore the prior state on failure.
Qualify fresh installation and npm ci for each supported facade and restoration
of the official pins. Consumers may remain on different candidates. Never mix
internal AUR versions in one installation. Consumer changes require their own
repository authorization.

## Acceptance and release

Use focused Docker checks for each change. Record the scope and limits of each
candidate's validation. Real consumer feedback informs the next beta's scope;
not every backlog item must be completed before a release. Before publication,
qualify the actual official release state under the existing verification and
reproducibility policies, including independent builds where required. Preserve
separate authorization for version changes, pushes, merges and npm publication.

## Implementation gates

- Coordinated version management and regression tests, including malformed
  versions and preservation of unrelated metadata.
- Development manifest protection and explicit publication rejection.
- Immutable development kit generation and conflict detection against retained
  candidate evidence, reusing existing inventory and verification mechanisms.
- Qualification of the first local candidate and both facade installations.
- Independent L4B FRONT integration and rollback to the published distribution.

## Maintainer workflow

Use `./bin/version` to inspect the active version. With separate authorization,
use `./bin/version VERSION`, review the coordinated diff and commit it before
packing. Run `./bin/pack` and retain its exact run directory. From the same clean
commit, run `./bin/dev-kit PACK_RUN NEW_OUTPUT_DIRECTORY RETAINED_LEDGER_DIRECTORY`
with actual paths. The output must be new; its parent and the persistent ledger
must already exist outside the repository. Verify `KIT-SHA256SUMS` from the kit
root before transfer. Preserve the ledger and issued archives beyond temporary
transfer storage.

In the consumer Docker workflow, install the selected facade archive and its
complete local dependency set together with `npm install --strict-peer-deps
--save-exact` and verify with `npm ci --strict-peer-deps` and `npm ls --all`.
Retain the original manifest and lockfile before migration; restore both and run
`npm ci --strict-peer-deps` to roll back. Real consumer transactions must also
preserve unrelated dependency resolutions and inventory.

The development naming convention has a SemVer caveat: `0.9.0-beta.2-dev.1`
sorts above `0.9.0-beta.2`. Use exact candidate references, not range-based
promotion or automatic selection.

## Automated local issuance

Run `./bin/dev-release --issue DISTRIBUTION_DIRECTORY` to explicitly authorize
one local issuance (including its coordinated version change and local commit).
The directory must already contain the retained `ledger/`. The command fetches
`origin/dev`, uses an isolated detached worktree, and serializes cooperating
issuers with `flock`. It requires Git, Docker, Python 3 and standard Linux utilities.
It never pushes, publishes or modifies the development branch.

The highest existing candidate in the active release series may be reused when
its retained commit has the selected development commit as its parent and its
kit checksums and ledger copy agree. The candidate tree must equal the result
of the official version command and deterministic release notes on the selected source. Archive SHA-256 and
SHA-512 are independently checked against the ledger. Otherwise a new identity
is allocated when no matching candidate exists; a failed verification stops issuance.
Successful new issuances retain execution evidence under `evidence/VERSION/`
and the local commit under `refs/aur/candidates/VERSION`. Reuse also retains
this reference. Abandoned identities with a retained reference, ledger record
or output are skipped, never overwritten. The `latest` text file
is updated atomically only after kit verification; consumers must still verify
and pin the selected immutable candidate. Failed workspaces are retained for
manual diagnosis; do not delete ledger reservations or reuse their identities.
Run `python3 tests/dev-release-host.py` on the Linux host to qualify orchestration
with temporary Git repositories and simulated Docker-backed commands. These
tests do not issue real candidates or replace Docker packaging verification.
The lock coordinates only invocations using the same ledger and does not replace
coordination with manual issuers or other machines. This is not release acceptance.

## Cumulative change record

Maintain stable, unique entries under `Development changes` in `CHANGELOG.md` for
consumer-relevant changes. This is an append-only cumulative development record,
not a list of changes exclusive to the next candidate. Do not rewrite issued
entries. Candidate issuance compares the record with the preceding ledger
candidate's retained Git snapshot and generates `RELEASE-NOTES.md` before
committing and packing. Both files are mandatory in the kit and checksummed.
For the initial transition from historical candidates without a changelog,
all cumulative entries are included. A missing retained commit blocks issuance.
Prefer automated issuance. For an explicitly authorized manual issuance, select
the highest preceding ledger candidate in the same release series, read its
`commit` from the ledger and verify that the retained Git commit exists. From
the candidate worktree, before committing and packing, run:

```sh
python3 scripts/candidate-notes.py "$VERSION" "$PREVIOUS_VERSION" "$PREVIOUS_COMMIT"
git add -f RELEASE-NOTES.md
```

If the preceding commit exists but has no `CHANGELOG.md`, omit the third
argument. If no preceding candidate exists, use `none` as the second argument
and omit the third. Never omit an unavailable preceding commit to bypass
validation. Review the staged notes alongside the version changes. Preserve
all existing manual issuance, ledger and verification requirements.
No commit or PR merge requires issuance; explicit authorization remains required.
