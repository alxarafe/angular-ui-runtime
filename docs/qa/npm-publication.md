# Controlled npm publication — 0.9.0-beta.1

Use the accepted facades consumer kit and a separate temporary npm home containing
an authenticated organization owner session. Never include credentials in evidence.

```sh
./bin/publish-release KIT NPM_HOME --check
```

After explicit release authorization and human visual approval, use `--publish`
and type the requested confirmation. The launcher uses the pinned Node image,
committed distribution authority and read-only mounts. It does not rebuild packages.

Matching versions with the correct beta tag are skipped. Conflicting integrity or
tag, unexpected registry errors and unconfirmed publication stop the operation.
A registry E404 is a candidate absence, not proof of permission to publish.
Publication is not atomic; rerun the check before resuming. Do not repair tags
or overwrite versions automatically. The procedure is deliberately restricted to
this candidate; future versions require a new accepted authority and reviewed policy.

Registry integrity metadata is checked against the local archive SHA-512; a fresh
public installation and downloaded archive verification remain release gates.
Remove the temporary npm session after publication, and retain only non-secret evidence.

For this interrupted first release only, `--publish-themes` submits Alternative,
Cyberpunk, Vintage and High Contrast without waiting for public availability.
The runtime must already be verified. Default is excluded because it was submitted
before this mode existed. Both facades remain excluded. Before each submission a
persistent marker is created beside NPM_HOME in its `.publication-state-090-beta1`
sibling directory. Keep that directory and the same NPM_HOME on every resume.
A marker means attempted submission, not confirmed staging. Never remove a marker
without manually reconciling the exact version in npm's authenticated interface.
An npm failure stops the batch; subsequent batch runs skip marked submissions.
Before returning to `--publish`, manually confirm Default and all four batch themes
are public; the normal preflight also refuses unresolved marked submissions.
This mode does not query npm's staging API and must not be used for themes already
submitted outside this procedure unless their public versions are verified.

## First publication outcome and follow-up

On 2026-12-22 npm accepted submissions before their operational versions became
public. The registry temporarily exposed `0.0.0-stage` holding versions while
review was pending. A successful submission followed by `Publication not
confirmed` did not establish a failed upload. Public E404 responses during this
interval did not establish that a version could safely be submitted again.

Runtime and Default were submitted individually. The four independent themes
were submitted using the batch mode, then both facades individually in dependency
order. A repeated minimal-facade submission while review was pending returned
E409 (previously staged version); no overwrite was reported. All eight final
versions subsequently became public and passed integrity, tag, anonymous archive
and installation checks (see `aur-release-090-001e.md`, E9).

Do not submit an already accepted but unconfirmed version again. Reconcile its
status through the authenticated npm interface and use `--check` until public
availability is confirmed. Ordinary `--publish` submissions do not create the
persistent batch markers; this remains a limitation of the current launcher.

Track `AUR-PUBLICATION-001` as a local follow-up reference (not a confirmed remote
issue): extend persistent submission tracking to ordinary publication, distinguish
pending review from absence, and define bounded read-only retry and reconciliation
behavior. Do not automatically retry publication or change tags. This record
neither implements that follow-up nor authorizes another release.

Both `latest` and `beta` pointed to the first beta after publication. No tag
mutation was performed by this verification. Future release policy must explicitly
manage stable and prerelease tags. Retain non-secret evidence and remove the
temporary authenticated session after closure; cleanup is not yet confirmed.
