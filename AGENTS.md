# Working agreement

- Work on small tasks authorized in advance. Keep changes within the agreed scope.
- Develop, install dependencies, build and run tests exclusively through ephemeral Docker containers. Do not require Node.js, npm or Angular CLI on the host.
- During development, run focused tests appropriate to the change, exclusively in ephemeral Docker containers.
- Run a complete `./bin/check` acceptance of the final state when functional or infrastructure changes require it. It includes formatting, TypeScript checks, the Node suite, production APF build/pack verification, isolated installed consumers and Chromium. Do not require additional `./bin/test` or `./bin/pack` runs when `check` already supplies the needed coverage.
- At final review, first inspect the diff, exact source snapshot, manifest, coverage and evidence integrity. Do not repeat complete, valid checks of the same verified state. After corrections, rerun the invalidated checks; justify the scope and any additional executions or exceptions. Evidence reuse is a review decision, not an automatic cache or invalidation system.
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
