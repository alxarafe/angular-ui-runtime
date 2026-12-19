# Independent consumer acceptance for 0.9.0-beta.1

## D1 — Protocol

Use the seven archives accepted in [C5](aur-release-090-001c.md#c5--distribution-acceptance-and-reproducibility).
Verify their SHA-256 hashes against that report before installation. Preserve the archives and
record the exact public documentation revision separately from the package source revision.
Do not rebuild or substitute packages during this exercise.

### Isolation and evidence

- Use a disposable Angular 22 consumer outside the library repository, with the pinned Docker
  toolchain and a retained consumer lockfile. No host Node.js or Angular CLI is required.
- Supply only the accepted archives, public documentation, and public package exports and types.
  Do not mount runtime source, internal QA fixtures, or existing consumer implementations.
- Record installation commands, package inventory, source and lockfile hashes, toolchain,
  build and test logs, and observable results. Retain failures and any assistance provided.
- Use strict peer resolution and verify a single Angular Core and runtime installation. Do not
  use forced installation, private imports, consumer overrides of official themes, or copied
  runtime behavior to make an example pass.

### D2 — Independent Angular application

Start with a minimal application using the documented facade installation. Exercise automatic,
mixed and manual fields, bound editing, validation, exact values and submission. Demonstrate
consumer-owned action requests, rejection, correction and retry without losing drafts or stable
identities. Verify keyboard interaction, focus, read-only admission and live theme, language and
locale changes. Exercise all five official themes with the same business behavior.

### D3 — AI-guided integration

Start a separate consumer with no access to the D2 implementation or library source. Give the
assistant the public entry documentation and [AI integration guide](../ai-integration.md),
accepted packages and a functional brief, not implementation instructions. Retain the brief,
responses, generated changes and execution evidence. Record any undocumented API assumptions,
failed commands or maintainer interventions. A corrected guide requires a fresh independent
attempt at the affected task; do not silently repair the generated consumer and count it as
an unassisted success.

### D4 — Showcase reconciliation

In the separate Showcase repository, explicitly pin the accepted archives and verify their
identity. Reconcile #92, #93 and Showcase #13 against the remaining criteria in
[the release reconciliation](aur-release-090-001b.md#remaining-release-acceptance).
Verify login, logout with dirty drafts, About, secret handling, settings, CRUD and external
specialization through public APIs. Preserve official themes unchanged and keep Custom
specialization and instance-local customization distinct. Record the exact Showcase revision.

### D5–D6 — Visual approval and closure

Record human approval of the five themes separately from automated results. Resolve the
historical High Contrast reference discrepancy (#94) by explicit acceptance of a revised
criterion or verified restoration; do not imply that a passing suite restores historical files.
Record each issue's evidence, remaining limitations and any explicitly approved deferral.
A blocking contract, documentation or integrity defect prevents acceptance of the affected
consumer. Correct it in a separately reviewed task and repeat affected checks. Package changes
require renewed distribution acceptance appropriate to the change.

D1 defines the protocol only. No independent consumer, visual approval, issue closure,
publication or Git tag is accepted or authorized by this document.

## D2A — Isolated input kit

Run `bin/consumer-kit ACCEPTED_EXPORT NEW_OUTPUT_DIRECTORY` from the maintainer checkout.
The destination must be new and outside the repository. The command selects exactly the seven
beta archives, checks their C5 hashes, exports committed public Markdown guides and contracts,
and records the documentation commit and kit inventory. It excludes historical archives,
internal QA, design drafts and existing consumer implementations. References to excluded
material in the unchanged public guides are intentionally unavailable during this exercise.
Record any resulting documentation gap rather than silently supplying internal material.
The kit is input evidence only; it does not establish consumer acceptance.
