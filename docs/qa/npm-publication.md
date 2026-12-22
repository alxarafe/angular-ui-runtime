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
