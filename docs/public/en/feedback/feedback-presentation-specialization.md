# Specialize passive text, feedback and states

Use the existing presentation-family configuration for passive text. A
`textFace` definition is the common parent of feedback captions, presence
state captions and form help/empty-state text. `feedbackFace` specializes
feedback and presence without changing form help. Native action captions
(including the summary's reveal buttons and presence actions) continue to use
`actionFace`, independently of the passive text slots. The existing typed
presentation ports still replace whole context-bearing presentations.

```ts
presentationFamilies: {
    textFace: { common: CorporateText },
    feedbackFace: {
        common: CorporateFeedback,
        types: { 'list-loading': LoadingCaption },
        instances: { customer_name: CustomerPresenceCaption },
    },
}
```

All entries are optional. These are application-defined standalone components
with one unconditional catch-all projection, no inputs or outputs. Use passive
phrasing content. Keep all projected localized text, never insert a live region,
interactive element or new label association, and do not conceal required text.
When no definition matches, the original text is rendered with no additional
HTML element. The existing `AurActionFace` and the generic `AurPassiveFace` use
the same mounting operation and resolver. There is no new token, service or
provider. A new component can consume this contract directly:

```html
<p role="status">
    <ng-container *aurPassiveFace="[['feedbackFace', 'textFace'], 'future-status']">
        {{ localizedStatus() }}
    </ng-container>
</p>
```

Import `AurPassiveFace` from `@alxarafe/aur`. This directive specializes a
passive region, not the owner of the paragraph, accessible reference, status
announcement, action or draft. Do not use it to wrap retained editors or other
stateful/interactive content. Those have dedicated retained/typed contracts.
The tuple consists of an ordered slot ancestry (or a single slot), an exact
type and an optional exact instance identity. Do not synthesize identities
from message text, translated labels or array positions.

## Identity and precedence

| Region | Type key | Exact instance identity |
| --- | --- | --- |
| Passive feedback message | Existing `FeedbackMessagesScope`: `field`, `row`, `collection`, `list-selection`, `list-loading`, `control-fallback`, `summary-status` | Not supplied by this deliberately path-free context |
| Summary title | `summary-heading` | Not supplied by the existing context |
| Summary group heading | `summary-errors-heading`, `summary-deferred-heading` | None |
| Non-actionable summary message | `summary-errors-message`, `summary-deferred-message` | None |
| Empty summary group text | `summary-errors-empty`, `summary-deferred-empty` | None |
| Visible presence state in the full disclosure | `presence-absent`, `presence-null`, `presence-draft`, `presence-present`, `presence-unknown` | Existing exact `context.access.id` |
| Form help and empty-state text | Existing `FormTextScope`: `field-help`, `empty-form`, `empty-tab`, `empty-section`, `empty-group` | Not supplied by the existing context |
| Application-owned passive region | Explicit type in the tuple | Optional application-owned ID in the tuple |

A summary item's snapshot-local action ID is not a globally unique feedback
identity. The current passive feedback and form text contracts intentionally
contain no document paths. Use a scoped `providePresentationFamilies` for a
local change; do not broaden these contracts simply to guess a global ID.
Presence's compact variant exposes an existing accessible label and an action,
not an additional visible state caption. It remains unchanged by `feedbackFace`.

Resolution uses the same nearest-local/active/Default order, and in each layer
tries `feedbackFace` before `textFace`, with instance/type/common precedence
inside each slot. A nearer general `textFace` can override a more distant
`feedbackFace`; a feedback-only declaration cannot override ordinary form help.
Independent `actionFace` definitions remain effective in the same summary.
No presentation changes severity, message text, localization, request admission,
announcement ownership or the native control's focus. Trusted theme templates
must respect their projection contract. The directive is not a security sandbox.

## Verification

The installed probe covers the common parent alone, feedback specialization,
type and exact presence instance, local override, independent action caption,
unregistered future status, empty messages, message update, the same native
editor and button, accessible references and focus. The existing full feedback,
operational status, external typed ports and classic theme tests remain the
regression gate. Full acceptance also requires the transversal audit and
integral check; see [pending requirements (repository reference)](https://github.com/alxarafe/angular-ui-runtime/blob/c90dbc4d67e66264a1d414664c199f007f9b9895/docs/qa/presentation-family-audit.md).
