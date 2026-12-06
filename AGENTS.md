# Working agreement

- Work on small tasks authorized in advance. Keep changes within the agreed scope.
- Design for anticipated evolution without imposing unnecessary future constraints, but do not implement features or abstractions ahead of the current authorized scope.
- Develop, install dependencies, build and run tests exclusively through ephemeral Docker containers. Do not require Node.js, npm or Angular CLI on the host.
- During development, run focused Docker tests according to the affected functionality.
- Have candidate diffs reviewed externally before full acceptance.
- Run full `./bin/check` only at explicitly authorized functional milestones or release acceptance. Full acceptance may be executed manually outside Codex. Do not require additional `./bin/test` or `./bin/pack` runs when `check` already supplies the needed coverage.
- Require distribution, Angular compatibility and reproducibility checks when relevant to the change or release.
- After corrections, rerun affected checks. Do not automatically restart full acceptance.
- Report failures promptly. Do not enter autonomous cycles of correction and full acceptance without authorization.
- Preserve all existing tests, Docker isolation, evidence integrity and public API guarantees.
- Keep reports concise.
- At final review, first inspect the diff, exact source snapshot, manifest, coverage and evidence integrity. Do not repeat complete, valid checks of the same verified state. Justify the scope and any additional executions or exceptions. Evidence reuse is a review decision, not an automatic cache or invalidation system.
- When byte reproducibility is required, retain two independent clean builds with identical source/provenance, lockfiles and toolchain inputs, and compare their actual archives. Hashes identify evidence; they do not replace execution.
- Review the complete diff, including new files, and run `git diff --check` before committing.
- Make a local commit when each authorized task is complete and its required checks pass.
- Obtain separate explicit authorization for push, pull request creation, merge, npm publication and deployment. Local task authorization does not include those actions.
- Write public documentation and code documentation in English.
- Before presentation or theme work, consult [Theme presentation architecture](docs/architecture/theme-presentation.md) and its specialized contracts. Distinguish implemented ports from approved future goals; roadmap entries do not authorize implementation or visual redesign.
- Keep this shared library strictly separate from consumer applications. Do not add application-specific business logic, permanent demo applications or unapproved metadata contracts.
- A future `apps/testbed/` is authorized only as a repository-local, non-distributed Angular QA fixture for the UI Runtime 1.0 contract. It must consume the built APF package through public exports, run in ephemeral Docker through the validation workflow, and remain excluded from the npm package. This exception does not authorize an ERP, production/demo application or implementation in AUR-CONTRACT-001.
- Keep Angular packages as peer dependencies where required by the library. Use the official Angular Package Format tooling and the public entry point; consumers must not depend on repository source paths.
- Keep test consumers disposable and isolated. Never modify reference repositories as part of library validation.
- Do not remove containers, images or volumes belonging to other projects.

## Architecture and presentation review

- Keep application data, business rules, authorization, routing, persistence and query policy in consumers. AUR owns reusable semantic UI contracts and behavior; themes own the representation provided through implemented presentation ports. A visual port must not acquire business or document-state ownership.
- Preserve stable identities, typed paths, public events, interaction state, focus, accessibility, exact values and localization when changing presentations. Keep the technical Default fallback distinct from a selected visual theme. Do not infer full structural replaceability from a projecting frame or CSS tokens.
- Use existing public contracts before adding new abstractions or registries. Extend contracts compatibly and only within authorized scope. Do not duplicate an existing engine or expose internal DOM or CSS as a substitute for a public presentation port.
- Keep each theme's artwork, icon collection, templates and styles in its own package, without dependencies on sibling alternative themes. Shared runtime contracts and documented fallback dependencies are allowed. Preserve semantic icon identities and accessible labels; integrate new artwork only after approval and package validation. No remote icon loader or theme-specific artwork in the shared runtime.
- Do not introduce dependencies on another presentation's private DOM, classes or selectors. Theme-owned markup and styles, documented public tokens and runtime safety/legibility defaults are legitimate. Record any existing or explicitly authorized temporary exception with its reason, scope, limitations, validation and intended removal path; do not silently generalize it into a contract.
- Keep canonical values lossless, including large integers and exact decimals. Regional formatting is presentation only and must not silently change validation, arithmetic, sorting, persistence or emitted values. Preserve independent language and locale configuration.
- Distinguish semantic/functional tests from presentation-specific tests. Common tests must assert observable behavior, stable identities, permissions, focus and accessibility without requiring a particular private markup structure; dedicated presentation tests may inspect their own DOM, layout, responsive behavior and contrast. Do not weaken existing assertions or remove coverage merely to make a new presentation pass.
- In review, distinguish implemented capabilities, documented limitations, approved temporary exceptions and proposed future ports. Do not claim visual approval, accessibility conformance or complete architecture acceptance solely from a successful build or automated suite.
- Do not change package versions, dependency declarations, lockfiles, package provenance or consumer pins without separate explicit authorization. Keep such changes separate from unrelated refactors.
