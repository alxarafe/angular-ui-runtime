# Application validation and submission admission

CTR-03-APP-01 completes the application-issue boundary required by GRID-003 and
proposed in [AUR-DESIGN-001 (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/design/ui-runtime-v1-api.md). It extends the existing
session and feedback contract, not the business rules or transport of a consumer.

## Public contract

```ts
import {
    createDocumentState, DocumentSession,
    type ApplicationDocumentValidator,
    type ApplicationValidationIssue,
} from '@alxarafe/aur';

const evaluate: ApplicationDocumentValidator = (document, local) => {
    const issues: ApplicationValidationIssue[] = [];
    const lines = document.properties['lines'];
    if (lines?.kind === 'collection' && lines.rows.length === 0) {
        issues.push({
            source: 'application',
            code: 'application:lines-required',
            path: [{ kind: 'property', name: 'lines' }],
            message: 'Add at least one line.',
        });
    }
    // Use local.fields and their parsed slots for rules involving exact values.
    // Invalid local fields have no parsed fallback; skip dependent calculations.
    return issues;
};

// acceptedDocument and plan use the existing public document and plan types.
const session = new DocumentSession(createDocumentState(acceptedDocument), evaluate);
const validation = session.validate(plan);
const result = session.submit(plan);
if (result.kind === 'ready') {
    // The consumer may dispatch using result.submission.document.
    // It still owns backend validation, authorization and response reconciliation.
}
```

The second constructor argument is optional and belongs to one editing lifetime.
`session.validate(plan)` and `session.submit(plan)` invoke the same evaluator on the
same current immutable document supplied to the local validator; they do not reuse
an earlier validation result. `bindDocumentEditor(session, options)` uses that
boundary as well. Call it again after edits or changed application rule inputs.
`validateDocument({ document, plan })` remains the standalone **local** validator.

The synchronous function receives immutable local evidence before application
issues are added. It must return a dense array of blocking issues (empty means no
application error). It is a pure application-owned function: do not mutate a session,
perform I/O, dispatch actions, or start asynchronous validation in it. The session
rejects reentrant validation, edits, submission and save-outcome transitions during
evaluation; discard requests are blocked. No configurable rules are executed from
remote metadata. A trusted consumer can still bypass AUR by calling its own API;
this is not a security or authorization boundary.

A rule can use exact parsed local slots when they exist. Numeric strings must not
be converted to floating point when exact arithmetic is required. Raw, absent,
null and invalid values retain their documented meanings. Validation does not
normalize, modify or discard drafts. Do not retain or return cached errors from a
prior document: each invocation must evaluate the supplied snapshot. Async or
server-authoritative rules remain consumer/server-owned; no new pending protocol
or network calls are introduced.

## Issue paths and precedence

- `source: 'application'` and `code: 'application:<nonblank identifier>'` distinguish
  consumer issues from local field codes, definition diagnostics and server feedback.
- `path: []` addresses the whole document. A typed property path can address an
  object, field or collection; a typed row segment addresses the current keyed row.
  Unknown/stale paths, malformed results, sparse arrays, exceptions and unsupported
  asynchronous results fail closed as a generic root application issue. No thrown
  exception text or draft values are included in that diagnostic.
- `message` is nonblank plain text. An optional `messageDescriptor` uses the existing
  [semantic message contract](../../internationalization/contracts/internationalization.md); the runtime snapshots it.
  Consumers own their application message catalogs.
- Local definition errors retain precedence and skip application evaluation. Local
  field errors remain present. A nonempty application issue array produces `invalid`,
  retaining all local fields, diagnostics and deferred checks. If no application
  issues exist, the original local result is returned unchanged. `pending` still
  requires the existing authoritative confirmation protocol.
- Feedback uses the existing field, row, collection and root summary paths. Root
  issues have no field focus target. Application issues remain visible regardless of
  the optional local touched/submitted policy. An invalid submission never acquires
  the save lock or creates an attempt. A later evaluation may succeed after correction.

`DocumentValidationResult.issues` is widened to `DocumentValidationIssue` (local
`ValidationIssue` or `ApplicationValidationIssue`). Consumers that need local-specific
codes should narrow `issue.source === 'local'`; do not assume every issue has a field
result. `EditorFeedback.source` and `AurFeedbackMessage.source` now admit
`application`. The old one-argument session constructor and local validation behavior
remain supported. External theme authors should preserve the new source just as other
semantic feedback sources; no theme port or DOM override is required.

## Boundaries and acceptance

The library does not add built-in cardinality, uniqueness, cross-field comparisons,
calculation rules, an expression interpreter or a registry of business validators.
Such rules may be implemented by the evaluator. Independently admitted lookup and
parameterized actions still use their documented parameter-specific validation
contract; a document-wide issue does not implicitly forbid an unrelated action.
Operations intended to persist the document must use `session.submit(plan)`.

Verification must cover application errors at every supported scope, stale keyed
paths, malformed results and exceptions, pending/local invalid precedence, exact
snapshot reevaluation, correction and resubmission, immutable issue evidence,
reentrancy protection, unchanged local-only sessions, and projection through existing
feedback contexts. Full installed-package/browser and release acceptance remain
separate. This page does not itself certify execution evidence.
