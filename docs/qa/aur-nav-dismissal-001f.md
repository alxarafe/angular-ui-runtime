# Navigation dismissal — repository acceptance

Source: `5a1d38c` (maintainer-reported HEAD, archived source reviewed).
Maintainer-reported Docker run `20261219T130343Z-check-y1Rxfb`: 789 passed,
1 skipped, 15.1 minutes, exit 0. The complete run manifest, source hash and
skip reason were not supplied for this documentation review.

## Criteria and evidence

| Criterion | Repository evidence |
| --- | --- |
| NAV-01 outside dismissal and independent scopes | `menu-presentation-gate.test.mjs`; mixed-root browser scenarios across five themes |
| NAV-02 admitted terminal dismissal | Gate admission tests; mixed-root, legacy opt-in and compact primary browser scenarios |
| Permanent expansion and nested ancestors | Gate exclusive/multiple tests; menu popup expansion scenarios |
| Native links and stale requests | Gate link admission and retirement tests; legacy browser cancellation |
| Focus and wrapper Escape | Gate lifetime tests; Cyberpunk compact primary desktop/mobile scenario |
| Sparse inheritance and application precedence | `navigation-interaction-policy.test.mjs` |
| Reactive theme changes | Account-menu transition scenarios, five destinations, desktop/mobile |
| Focused verification isolation | `verification-focused.test.mjs`; maintainer reported 32 focused/run tests passed |

NAV-01 and NAV-02 are accepted at repository level on the reported successful
run and reviewed source. The browser transition matrix is representative, not
all theme pairs or all menu presentations. Native link coverage combines gate
and mounted tests; no exhaustive browser matrix for modifiers, downloads and
alternate targets is claimed. Legacy path switching has no continuity guarantee.
The focused-run interruption test uses a controlled subprocess, not an actual
interrupted Chromium container. No accessibility conformance or new visual
approval is claimed. NAV-03 is outside this acceptance.

## Remaining capabilities and manual locations

| Family | Status | Manual location for future consumer and theme-author guidance |
| --- | --- | --- |
| Tabs | Policy specialization pending | [Navigation guide](../public/en/navigation/navigation-presentation-specialization.md) and [tabs contract](../public/en/forms/contracts/form-tabs-presentation.md) |
| Panels | Policy specialization pending | [Manual composition guide](../public/en/composition/manual-page-composition-guide.md) |
| Windows | Policy specialization pending | [Theme composition contract](../public/en/themes/contracts/theme-composition-v1.md) |
| Toolbars | Policy specialization pending | [Action specialization guide](../public/en/composition/action-presentation-specialization.md) |
| Other transient surfaces | Policy specialization pending | [Interaction policy contract](../public/en/themes/contracts/theme-interaction-policies.md) |

These are local pending records, not authorization to implement or claims that
remote issues exist. Reconcile canonical issues before creating or closing any.
Final release acceptance must verify the exact distribution, independent
consumer and AI integration instructions. No remote state or package versions
are changed by this documentation block.
