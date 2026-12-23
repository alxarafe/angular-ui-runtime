# Branch policy and recovery procedure

## Incident and recovery

PR #134 accidentally merged the development distribution into `main` instead
of `dev` (merge `f886950`). PR #135 restored the public tree by reverting that
merge (`3e089c7`, integrated by `0c595e5`). The maintainer verified that the
restored tree matches `c90dbc4`. PR #136 integrated the intended changes into
`dev`; the maintainer reported green CI and `DEV INTEGRATION: PASS` with
`0.9.0-beta.2-dev.1`. No history rewrite was required.

## Integration policy

Keep `main` as the public default branch. Use explicit PR bases: for example,
`gh pr create --base dev --head feature/EXAMPLE`. Verify the base and head
before authorizing a merge. Use merge commits for protected branches.

The branch policy validator checks coordinated version metadata on the proposed
merge tree or manually selected protected branch tree. PRs to `dev` require `feature/*` or `fix/*`; PRs to
`main` require `release/*` or `hotfix/*` and a public beta. Private development
versions cannot enter `main`. The CI policy job precedes quick verification for PRs to `dev` and full
acceptance for PRs to `main`.

The maintainer reports rulesets created for both branches. The five focused
validator tests and workflow formatting passed locally. The maintainer reported green CI for PR #137, integrated into `dev` at
`6753f59`. Installation on the public baseline and mandatory status check
configuration remain pending. A PR-controlled workflow is not an
independent security boundary against deliberate modification. Do not claim
that protection until a trusted enforcement mechanism has been qualified.

## Future release integration

Do not merge the incident revert from `main` into `dev` indiscriminately.
Git records the original development merge as an ancestor of `main`, even
though its content was reverted. An ordinary merge alone may not restore it.

For the next authorized release, create a release integration branch from the
current public baseline. Review the current history and tree, then deliberately
revert `3e089c7` on that branch to restore the previously reverted changes.
Integrate the intended development state, resolve conflicts and review the
result against the approved release tree. Coordinate the public version change
and metadata separately; never merge an intermediate private tree into `main`.
Run complete acceptance and reproducibility checks on the actual release state
before separately authorized integration and publication. Do not rewrite the
public history or move the existing release tag.

This procedure is a planned recovery path, not evidence of a completed release
integration. Reassess it if the branch history changes.
